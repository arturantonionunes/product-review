// Contract of GET /api/v1/products/[id]/ai-summary, shared by the API and the
// product page.

export type AiSummary = {
  text: string;
  positives: string[];
  negatives: string[];
  // How many feedbacks the summary was written from.
  feedbackCount: number;
  generatedAt: string; // ISO 8601
};

export type AiSummaryStatus =
  // No feedbacks yet: nothing to summarize.
  | "empty"
  // `summary` covers every current feedback.
  | "ready"
  // Missing or out of date, and not generated yet: the client requests it.
  | "pending"
  // Missing or out of date, and generating it failed just now (rate limit,
  // model error). `summary` may still hold the previous version.
  | "unavailable";

export type AiSummaryResponse = {
  status: AiSummaryStatus;
  // Exact values from the scores, never from the model.
  count: number;
  average: number | null; // one decimal; null when there are no feedbacks
  summary: AiSummary | null;
};
