import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import {
  createFeedbackSchema,
  type Feedback,
  type FeedbacksResponse,
} from "@/lib/validation/feedbacks";
import { getSupabase } from "@/server/supabase";
import { protectedProcedure, publicProcedure, router } from "../init";

const PG_FOREIGN_KEY_VIOLATION = "23503";
const PRODUCT_FKEY = "products_feedbacks_product_id_fkey";

// Embeds the author through the created_by foreign key. Only public fields:
// the author's e-mail is never selected.
const FEEDBACK_COLUMNS =
  "id, score, comment, created_at, author:accounts!products_feedbacks_created_by_fkey(id, first_name, last_name)";

type FeedbackRow = {
  id: string;
  score: number;
  comment: string;
  created_at: string;
  author: { id: string; first_name: string; last_name: string };
};

function toFeedback(row: FeedbackRow): Feedback {
  return {
    id: row.id,
    score: row.score,
    comment: row.comment,
    createdAt: new Date(row.created_at).toISOString(),
    author: {
      id: row.author.id,
      firstName: row.author.first_name,
      lastName: row.author.last_name,
    },
  };
}

const productNotFound = () =>
  new TRPCError({ code: "NOT_FOUND", message: "Produto não encontrado." });

async function productExists(productId: string): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("products")
    .select("id")
    .eq("id", productId)
    .maybeSingle();
  if (error) {
    throw new Error(error.message);
  }
  return data !== null;
}

const productIdSchema = z.string().trim().min(1);

export const feedbacksRouter = router({
  listByProduct: publicProcedure
    .input(z.object({ productId: productIdSchema }))
    .query(async ({ input }): Promise<FeedbacksResponse | null> => {
      const [exists, feedbacks] = await Promise.all([
        productExists(input.productId),
        getSupabase()
          .from("products_feedbacks")
          .select(FEEDBACK_COLUMNS)
          .eq("product_id", input.productId)
          .order("created_at", { ascending: false })
          .overrideTypes<FeedbackRow[], { merge: false }>(),
      ]);
      if (!exists) {
        return null;
      }
      if (feedbacks.error) {
        throw new Error(feedbacks.error.message);
      }

      const items = feedbacks.data.map(toFeedback);
      const count = items.length;
      const total = items.reduce((sum, item) => sum + item.score, 0);
      const average =
        count === 0 ? null : Math.round((total / count) * 10) / 10;

      return { items, summary: { count, average } };
    }),

  create: protectedProcedure
    .input(createFeedbackSchema.extend({ productId: productIdSchema }))
    .mutation(async ({ ctx, input }): Promise<Feedback> => {
      if (!(await productExists(input.productId))) {
        throw productNotFound();
      }

      const { data, error } = await getSupabase()
        .from("products_feedbacks")
        .insert({
          id: nanoid(),
          score: input.score,
          comment: input.comment,
          created_by: ctx.accountId,
          product_id: input.productId,
        })
        .select(FEEDBACK_COLUMNS)
        .single()
        .overrideTypes<FeedbackRow, { merge: false }>();
      if (error) {
        // The product can be deleted between the check above and the insert.
        if (
          error.code === PG_FOREIGN_KEY_VIOLATION &&
          error.message.includes(PRODUCT_FKEY)
        ) {
          throw productNotFound();
        }
        throw new Error(error.message);
      }

      return toFeedback(data);
    }),
});
