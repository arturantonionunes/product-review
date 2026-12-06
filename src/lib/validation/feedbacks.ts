import { z } from "zod";

// Contract shared by the feedback form and /api/v1/products/[id]/feedbacks.
export const FEEDBACK_COMMENT_MAX = 1000;

export const createFeedbackSchema = z.object({
  score: z
    .number({ error: "Escolha uma nota de 1 a 5." })
    .int("Escolha uma nota de 1 a 5.")
    .min(1, "Escolha uma nota de 1 a 5.")
    .max(5, "Escolha uma nota de 1 a 5."),
  comment: z
    .string({ error: "Escreva um comentário." })
    .trim()
    .min(1, "Escreva um comentário.")
    .max(
      FEEDBACK_COMMENT_MAX,
      `O comentário deve ter no máximo ${FEEDBACK_COMMENT_MAX} caracteres.`,
    ),
});

export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;

export type Feedback = {
  id: string;
  score: number;
  comment: string;
  createdAt: string; // ISO 8601
  author: { id: string; firstName: string; lastName: string };
};

export type FeedbacksSummary = {
  count: number;
  average: number | null; // null when there are no feedbacks
};

// GET /api/v1/products/[id]/feedbacks -> 200
export type FeedbacksResponse = {
  items: Feedback[]; // newest first
  summary: FeedbacksSummary;
};

// POST /api/v1/products/[id]/feedbacks
export type CreateFeedbackResponse =
  | { status: "success"; message: string; feedback: Feedback }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof CreateFeedbackInput, string[]>>;
    };

// Any error body from the feedbacks endpoints (400/401/404/500).
export type ApiErrorResponse = { status: "error"; message: string };
