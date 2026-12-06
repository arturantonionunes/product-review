import type {
  CreateFeedbackInput,
  CreateFeedbackResponse,
  Feedback,
  FeedbacksResponse,
  FeedbacksSummary,
} from "@/lib/validation/feedbacks";

// Client-side access to /api/v1/products/[id]/feedbacks, shared by the list
// and the form so both read and write the same React Query entry.

// Anchor of the form / sign-in block, targeted by "Escrever avaliação".
export const COMPOSER_ID = "avaliar";

export const feedbacksQueryKey = (productId: string) =>
  ["feedbacks", productId] as const;

const OFFLINE_ERROR =
  "Sem conexão com o servidor. Verifique sua internet e tente novamente.";

export class FeedbackRequestError extends Error {
  constructor(
    readonly httpStatus: number,
    message: string,
    readonly fieldErrors?: Partial<Record<keyof CreateFeedbackInput, string[]>>,
  ) {
    super(message);
  }
}

function endpoint(productId: string) {
  return `/api/v1/products/${encodeURIComponent(productId)}/feedbacks`;
}

export async function fetchFeedbacks(
  productId: string,
  signal?: AbortSignal,
): Promise<FeedbacksResponse> {
  let response: Response;
  try {
    response = await fetch(endpoint(productId), { signal });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    throw new FeedbackRequestError(0, OFFLINE_ERROR);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || !body || !Array.isArray(body.items)) {
    throw new FeedbackRequestError(
      response.status,
      typeof body?.message === "string"
        ? body.message
        : "Não foi possível carregar as avaliações.",
    );
  }
  return body as FeedbacksResponse;
}

export async function postFeedback(
  productId: string,
  input: CreateFeedbackInput,
): Promise<{ message: string; feedback: Feedback }> {
  let response: Response;
  try {
    response = await fetch(endpoint(productId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new FeedbackRequestError(0, OFFLINE_ERROR);
  }

  const body: CreateFeedbackResponse | null = await response
    .json()
    .catch(() => null);
  if (!response.ok || body?.status !== "success") {
    throw new FeedbackRequestError(
      response.status,
      body?.message ??
        "Não foi possível publicar a avaliação. Tente novamente em instantes.",
      body?.status === "error" ? body.fieldErrors : undefined,
    );
  }
  return { message: body.message, feedback: body.feedback };
}

// Same rounding as the API (one decimal), so the summary does not jump when
// the list is refetched.
export function summarize(items: Feedback[]): FeedbacksSummary {
  const count = items.length;
  if (count === 0) {
    return { count, average: null };
  }
  const total = items.reduce((sum, item) => sum + item.score, 0);
  return { count, average: Math.round((total / count) * 10) / 10 };
}

export function withNewFeedback(
  current: FeedbacksResponse,
  feedback: Feedback,
): FeedbacksResponse {
  const items = [
    feedback,
    ...current.items.filter((item) => item.id !== feedback.id),
  ];
  return { items, summary: summarize(items) };
}
