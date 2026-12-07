import { z } from "zod";
import type { AiSummaryResponse } from "@/lib/validation/ai-summaries";
import { getProductAiSummary } from "@/server/ai-summaries";
import { publicProcedure, router } from "../init";

export const aiSummariesRouter = router({
  // Generation is driven by reads: it only calls the model when the product
  // has feedbacks the stored summary does not cover yet, so how often it runs
  // is bounded by how often feedbacks are published (which needs sign-in).
  byProduct: publicProcedure
    .input(
      z.object({
        productId: z.string().trim().min(1),
        generate: z.boolean().default(false),
      }),
    )
    .query(
      ({ input }): Promise<AiSummaryResponse | null> =>
        getProductAiSummary(input.productId, { generate: input.generate }),
    ),
});
