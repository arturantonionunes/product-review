import "server-only";
import type {
  AiSummary,
  AiSummaryResponse,
} from "@/lib/validation/ai-summaries";
import { mastra } from "@/mastra";
import {
  FEEDBACK_SUMMARY_MODEL,
  type FeedbackSummaryOutput,
  feedbackSummarySchema,
} from "@/mastra/agents/feedback-summary-agent";
import { getSupabase } from "@/server/supabase";

// The prompt carries the newest feedbacks only, so a product with many of them
// stays within the free tier's token limits. The average always uses all.
const PROMPT_MAX_FEEDBACKS = 100;
const PROMPT_MAX_CHARS = 40_000;
const GENERATION_TIMEOUT_MS = 30_000;
// After a failure (often the free tier's rate limit), reads within this
// window do not call the model again for the same product.
const RETRY_AFTER_MS = 30_000;

type FeedbackRow = { score: number; comment: string; created_at: string };

type SummaryRow = {
  summary: string;
  positives: string[];
  negatives: string[];
  feedback_count: number;
  last_feedback_at: string;
  generated_at: string;
};

const SUMMARY_COLUMNS =
  "summary, positives, negatives, feedback_count, last_feedback_at, generated_at";

// Per server instance: concurrent reads of the same product share one call to
// the model, and a recent failure is not retried straight away.
const inFlight = new Map<string, Promise<AiSummary | null>>();
const failedAt = new Map<string, number>();

function toSummary(row: SummaryRow): AiSummary {
  return {
    text: row.summary,
    positives: row.positives,
    negatives: row.negatives,
    feedbackCount: row.feedback_count,
    generatedAt: new Date(row.generated_at).toISOString(),
  };
}

function hasApiKey(): boolean {
  return Boolean(
    process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY,
  );
}

function cleanList(items: string[]): string[] {
  return items
    .map((item) => item.trim().replace(/[.;]+$/, ""))
    .filter((item) => item.length > 0)
    .slice(0, 4)
    .map((item) => item.slice(0, 120));
}

function buildPrompt(
  productName: string,
  average: number,
  feedbacks: FeedbackRow[],
): string {
  const lines: string[] = [];
  let chars = 0;
  for (const feedback of feedbacks.slice(0, PROMPT_MAX_FEEDBACKS)) {
    // JSON keeps each comment a quoted string, so text inside it cannot pose
    // as part of the prompt's own structure.
    const line = JSON.stringify({
      nota: feedback.score,
      comentario: feedback.comment,
    });
    if (chars + line.length > PROMPT_MAX_CHARS) break;
    lines.push(line);
    chars += line.length;
  }

  const shown =
    lines.length < feedbacks.length
      ? ` (as ${lines.length} mais recentes de ${feedbacks.length})`
      : "";
  return [
    `Produto: ${JSON.stringify(productName)}`,
    `Média das notas: ${average.toFixed(1).replace(".", ",")} de 5, em ${feedbacks.length} avaliações.`,
    "",
    `Avaliações${shown}, uma por linha em JSON:`,
    ...lines,
  ].join("\n");
}

async function generate(
  productId: string,
  productName: string,
  average: number,
  feedbacks: FeedbackRow[],
  lastFeedbackAt: string,
): Promise<AiSummary> {
  const agent = mastra.getAgentById("feedback-summary-agent");
  const result = await agent.generate(
    buildPrompt(productName, average, feedbacks),
    {
      structuredOutput: { schema: feedbackSummarySchema },
      modelSettings: { temperature: 0.3, maxOutputTokens: 1_024 },
      abortSignal: AbortSignal.timeout(GENERATION_TIMEOUT_MS),
    },
  );
  const output: FeedbackSummaryOutput | undefined = result.object;
  const text = output?.summary.trim();
  if (!output || !text) {
    throw new Error("The model returned no summary.");
  }

  const { data, error } = await getSupabase()
    .from("products_ai_summaries")
    .upsert(
      {
        product_id: productId,
        summary: text.slice(0, 1_200),
        positives: cleanList(output.positives),
        negatives: cleanList(output.negatives),
        feedback_count: feedbacks.length,
        last_feedback_at: lastFeedbackAt,
        model: FEEDBACK_SUMMARY_MODEL,
        generated_at: new Date().toISOString(),
      },
      { onConflict: "product_id" },
    )
    .select(SUMMARY_COLUMNS)
    .single<SummaryRow>();
  if (error) {
    throw new Error(error.message);
  }
  return toSummary(data);
}

// Returns null when the product does not exist. With `generate`, a missing or
// out-of-date summary is written by the agent before returning; without it,
// the stored one is returned as is (status "pending"), which keeps page
// renders from waiting on the model.
export async function getProductAiSummary(
  productId: string,
  { generate: shouldGenerate }: { generate: boolean },
): Promise<AiSummaryResponse | null> {
  const supabase = getSupabase();
  const [product, feedbacks, stored] = await Promise.all([
    supabase
      .from("products")
      .select("name")
      .eq("id", productId)
      .maybeSingle<{ name: string }>(),
    supabase
      .from("products_feedbacks")
      .select("score, comment, created_at")
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
      .overrideTypes<FeedbackRow[], { merge: false }>(),
    supabase
      .from("products_ai_summaries")
      .select(SUMMARY_COLUMNS)
      .eq("product_id", productId)
      .maybeSingle<SummaryRow>(),
  ]);
  for (const { error } of [product, feedbacks, stored]) {
    if (error) throw new Error(error.message);
  }
  if (!product.data) {
    return null;
  }

  const items = feedbacks.data ?? [];
  const count = items.length;
  if (count === 0) {
    return { status: "empty", count, average: null, summary: null };
  }

  // Same rounding as the feedbacks list (one decimal).
  const total = items.reduce((sum, item) => sum + item.score, 0);
  const average = Math.round((total / count) * 10) / 10;
  const lastFeedbackAt = items[0].created_at;
  const current = stored.data ? toSummary(stored.data) : null;

  const isFresh =
    stored.data !== null &&
    stored.data.feedback_count === count &&
    Date.parse(stored.data.last_feedback_at) === Date.parse(lastFeedbackAt);
  if (isFresh) {
    return { status: "ready", count, average, summary: current };
  }
  if (!shouldGenerate) {
    return { status: "pending", count, average, summary: current };
  }

  const lastFailure = failedAt.get(productId);
  if (
    !hasApiKey() ||
    (lastFailure && Date.now() - lastFailure < RETRY_AFTER_MS)
  ) {
    if (!hasApiKey()) {
      console.warn(
        "AI summary skipped: GOOGLE_GENERATIVE_AI_API_KEY is not set.",
      );
    }
    return { status: "unavailable", count, average, summary: current };
  }

  const key = `${productId}:${count}:${lastFeedbackAt}`;
  let pending = inFlight.get(key);
  if (!pending) {
    pending = generate(
      productId,
      product.data.name,
      average,
      items,
      lastFeedbackAt,
    )
      .then((summary) => {
        failedAt.delete(productId);
        return summary;
      })
      .catch((error: unknown) => {
        failedAt.set(productId, Date.now());
        console.error("AI summary generation failed", error);
        return null;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }

  const generated = await pending;
  return generated
    ? { status: "ready", count, average, summary: generated }
    : { status: "unavailable", count, average, summary: current };
}
