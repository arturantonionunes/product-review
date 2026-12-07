import { TRPCError } from "@trpc/server";
import { connection } from "next/server";
import type { AiSummaryResponse } from "@/lib/validation/ai-summaries";
import type { ApiErrorResponse } from "@/lib/validation/feedbacks";
import { createContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

type Params = { params: Promise<{ id: string }> };

// Writing a summary waits on the model (a few seconds, 30s at most).
export const maxDuration = 60;

const PRODUCT_NOT_FOUND: ApiErrorResponse = {
  status: "error",
  message: "Produto não encontrado.",
};

// Returns the product's AI summary, writing it first when the stored one does
// not cover every feedback yet. If the model fails, the response is still 200
// with status "unavailable" and the exact average.
export async function GET(_request: Request, { params }: Params) {
  await connection();
  const { id } = await params;

  try {
    const result = await createCaller(createContext()).aiSummaries.byProduct({
      productId: id,
      generate: true,
    });
    if (!result) {
      return Response.json(PRODUCT_NOT_FOUND, { status: 404 });
    }
    return Response.json(result satisfies AiSummaryResponse, { status: 200 });
  } catch (error) {
    if (error instanceof TRPCError && error.code === "BAD_REQUEST") {
      return Response.json(PRODUCT_NOT_FOUND, { status: 404 });
    }
    console.error("ai summary failed", error);
    return Response.json(
      {
        status: "error",
        message: "Não foi possível carregar o resumo. Tente novamente.",
      } satisfies ApiErrorResponse,
      { status: 500 },
    );
  }
}
