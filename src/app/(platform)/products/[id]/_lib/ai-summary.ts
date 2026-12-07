import type { AiSummaryResponse } from "@/lib/validation/ai-summaries";

// Client-side access to /api/v1/products/[id]/ai-summary.

export const aiSummaryQueryKey = (productId: string) =>
  ["ai-summary", productId] as const;

export async function fetchAiSummary(
  productId: string,
  signal?: AbortSignal,
): Promise<AiSummaryResponse> {
  const response = await fetch(
    `/api/v1/products/${encodeURIComponent(productId)}/ai-summary`,
    { signal },
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || typeof body?.status !== "string") {
    throw new Error(
      typeof body?.message === "string"
        ? body.message
        : "Não foi possível carregar o resumo.",
    );
  }
  return body as AiSummaryResponse;
}
