import { nanoid } from "nanoid";
import { z } from "zod";
import {
  createProductSchema,
  listProductsSchema,
  type Product,
  type ProductsPage,
} from "@/lib/validation/products";
import { getSupabase } from "@/server/supabase";
import { publicProcedure, router } from "../init";

// `score` and `asin` are never selected: they are not part of the public
// Product shape.
const PRODUCT_COLUMNS =
  "id, name, description, image_url, external_link, price, original_price, price_updated_at, created_at";

type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  image_url: string;
  external_link: string;
  // numeric columns: PostgREST may send them as numbers or as strings.
  price: number | string | null;
  original_price: number | string | null;
  price_updated_at: string | null;
  created_at: string;
};

function toPrice(value: number | string | null): number | null {
  if (value === null) return null;
  const price = Number(value);
  return Number.isFinite(price) ? price : null;
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
    externalLink: row.external_link,
    price: toPrice(row.price),
    originalPrice: toPrice(row.original_price),
    priceUpdatedAt: row.price_updated_at,
    createdAt: row.created_at,
  };
}

// createdAt keeps the raw timestamptz string from PostgREST: going through
// Date would drop the microseconds and make the keyset comparison skip or
// repeat rows created within the same millisecond.
const cursorSchema = z.object({
  createdAt: z.iso.datetime({ offset: true }),
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
});

type Cursor = z.infer<typeof cursorSchema>;

function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

function decodeCursor(raw: string): Cursor | null {
  try {
    const decoded = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    const result = cursorSchema.safeParse(decoded);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

// Validating the cursor here turns a bad one into a ZodError on `cursor`, so
// callers get the same fieldErrors shape as for `limit`.
const listInputSchema = listProductsSchema.superRefine((input, ctx) => {
  // Skip values the base schema already rejected, so the issue isn't doubled.
  const { cursor } = input;
  if (cursor && cursor.length <= 512 && !decodeCursor(cursor)) {
    ctx.addIssue({
      code: "custom",
      path: ["cursor"],
      message: "Cursor inválido.",
    });
  }
});

// Values are double-quoted so PostgREST does not split on the `:`, `+` or `.`
// they contain. The cursor schema already rules out `"` and `\`.
function quote(value: string): string {
  return `"${value}"`;
}

export const productsRouter = router({
  list: publicProcedure
    .input(listInputSchema)
    .query(async ({ input }): Promise<ProductsPage> => {
      let query = getSupabase()
        .from("products")
        .select(PRODUCT_COLUMNS)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        // One extra row tells whether there is a next page.
        .limit(input.limit + 1);

      const cursor = input.cursor ? decodeCursor(input.cursor) : null;
      if (cursor) {
        const createdAt = quote(cursor.createdAt);
        const id = quote(cursor.id);
        query = query.or(
          `created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`,
        );
      }

      const { data, error } = await query.overrideTypes<ProductRow[]>();
      if (error) {
        throw new Error(error.message);
      }

      const rows = data.slice(0, input.limit);
      const last = rows.at(-1);
      const nextCursor =
        data.length > input.limit && last
          ? encodeCursor({ createdAt: last.created_at, id: last.id })
          : null;

      return { items: rows.map(toProduct), nextCursor };
    }),

  byId: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(async ({ input }): Promise<Product | null> => {
      const { data, error } = await getSupabase()
        .from("products")
        .select(PRODUCT_COLUMNS)
        .eq("id", input.id)
        .maybeSingle<ProductRow>();
      if (error) {
        throw new Error(error.message);
      }
      return data ? toProduct(data) : null;
    }),

  // The admin key is checked by POST /api/v1/products: tRPC is server-side
  // only, so that route is the sole way to reach this procedure.
  create: publicProcedure
    .input(createProductSchema)
    .mutation(async ({ input }): Promise<Product> => {
      const { data, error } = await getSupabase()
        .from("products")
        .insert({
          id: nanoid(),
          name: input.name,
          description: input.description ?? null,
          image_url: input.imageUrl,
          external_link: input.externalLink,
        })
        .select(PRODUCT_COLUMNS)
        .single<ProductRow>();
      if (error) {
        throw new Error(error.message);
      }
      return toProduct(data);
    }),
});
