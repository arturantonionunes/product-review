import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import { connection } from "next/server";
import { z } from "zod";
import type {
  ApiErrorResponse,
  CreateFeedbackResponse,
  FeedbacksResponse,
} from "@/lib/validation/feedbacks";
import { rejectUnsafeRequest } from "@/server/http";
import { createContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

type Params = { params: Promise<{ id: string }> };

const PRODUCT_NOT_FOUND: ApiErrorResponse = {
  status: "error",
  message: "Produto não encontrado.",
};

export async function GET(_request: Request, { params }: Params) {
  // The list must be fresh on every request: opt out of prerendering.
  await connection();
  const { id } = await params;

  try {
    const result = await createCaller(createContext()).feedbacks.listByProduct({
      productId: id,
    });
    if (!result) {
      return Response.json(PRODUCT_NOT_FOUND, { status: 404 });
    }
    return Response.json(result satisfies FeedbacksResponse, { status: 200 });
  } catch (error) {
    // Only a blank id fails validation; no product can have it.
    if (error instanceof TRPCError && error.code === "BAD_REQUEST") {
      return Response.json(PRODUCT_NOT_FOUND, { status: 404 });
    }
    console.error("list feedbacks failed", error);
    return Response.json(
      {
        status: "error",
        message:
          "Não foi possível carregar as avaliações. Tente novamente em instantes.",
      } satisfies ApiErrorResponse,
      { status: 500 },
    );
  }
}

function json(body: CreateFeedbackResponse, status: number) {
  return Response.json(body, { status });
}

export async function POST(request: Request, { params }: Params) {
  const rejected = rejectUnsafeRequest(request);
  if (rejected) {
    return rejected;
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(
      { status: "error", message: "O corpo da requisição deve ser um JSON." },
      400,
    );
  }

  // Only score and comment come from the body: productId comes from the URL
  // and the author from the session, whatever the client sends.
  const { score, comment } =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};

  try {
    const feedback = await createCaller(createContext()).feedbacks.create({
      score,
      comment,
      productId: id,
    } as never);
    return json(
      { status: "success", message: "Avaliação publicada.", feedback },
      200,
    );
  } catch (error) {
    if (error instanceof TRPCError && error.cause instanceof z.ZodError) {
      const fieldErrors: Partial<
        Record<"score" | "comment" | "productId", string[]>
      > = z.flattenError(error.cause).fieldErrors;
      if (fieldErrors.productId) {
        return json(PRODUCT_NOT_FOUND, 404);
      }
      return json(
        {
          status: "error",
          message: "Dados inválidos. Verifique os campos e tente novamente.",
          fieldErrors: {
            score: fieldErrors.score,
            comment: fieldErrors.comment,
          },
        },
        400,
      );
    }

    if (error instanceof TRPCError && error.code !== "INTERNAL_SERVER_ERROR") {
      return json(
        { status: "error", message: error.message },
        getHTTPStatusCodeFromError(error),
      );
    }

    console.error("create feedback failed", error);
    return json(
      {
        status: "error",
        message:
          "Não foi possível publicar a avaliação. Tente novamente em instantes.",
      },
      500,
    );
  }
}
