import { z } from "zod";

// Product types are a contract used by Home and Feedback. Do not change these
// shapes.
export type Product = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string;
  externalLink: string;
  // Set only for products imported from the Amazon deals page
  // (scripts/sync-amazon-deals.ts); null for products created through the API.
  price: number | null;
  // The "De:" price, only when higher than `price`.
  originalPrice: number | null;
  priceUpdatedAt: string | null; // ISO 8601
  createdAt: string; // ISO 8601
};

// GET /api/v1/products -> 200
export type ProductsPage = {
  items: Product[];
  nextCursor: string | null;
};

export const PRODUCTS_PAGE_SIZE = 12;
export const PRODUCTS_MAX_PAGE_SIZE = 50;

const URL_MAX_LENGTH = 2048;

// Only http(s) so stored links can never be `javascript:` or `data:` URLs.
const httpUrlSchema = (label: string) =>
  z
    .string(`Informe ${label}.`)
    .trim()
    .min(1, `Informe ${label}.`)
    .max(
      URL_MAX_LENGTH,
      `A URL deve ter no máximo ${URL_MAX_LENGTH} caracteres.`,
    )
    .pipe(
      z.url({
        protocol: z.regexes.httpProtocol,
        error: "Informe uma URL válida começando com http:// ou https://.",
      }),
    );

export const createProductSchema = z.object({
  name: z
    .string("Informe o nome do produto.")
    .trim()
    .min(1, "Informe o nome do produto.")
    .max(120, "O nome deve ter no máximo 120 caracteres."),
  description: z
    .string("A descrição deve ser um texto.")
    .trim()
    .max(1000, "A descrição deve ter no máximo 1000 caracteres.")
    .nullish()
    .transform((value) => value || undefined),
  externalLink: httpUrlSchema("o link do produto"),
  imageUrl: httpUrlSchema("a URL da imagem"),
});

export type CreateProductInput = z.input<typeof createProductSchema>;

// POST /api/v1/products
export type CreateProductResponse =
  | { status: "success"; message: string; product: Product }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof CreateProductInput, string[]>>;
    };

// Values come from the query string, so `limit` is coerced from text.
export const listProductsSchema = z.object({
  cursor: z
    .string("Cursor inválido.")
    .min(1, "Cursor inválido.")
    .max(512, "Cursor inválido.")
    .optional(),
  limit: z.coerce
    .number("O limite deve ser um número.")
    .int("O limite deve ser um número inteiro.")
    .min(1, "O limite deve ser no mínimo 1.")
    .max(
      PRODUCTS_MAX_PAGE_SIZE,
      `O limite deve ser no máximo ${PRODUCTS_MAX_PAGE_SIZE}.`,
    )
    .default(PRODUCTS_PAGE_SIZE),
});

export type ListProductsInput = z.input<typeof listProductsSchema>;
