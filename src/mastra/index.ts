import { Mastra } from "@mastra/core";
import { InMemoryStore } from "@mastra/core/storage";
import { feedbackSummaryAgent } from "./agents/feedback-summary-agent";

export const mastra = new Mastra({
  agents: { feedbackSummaryAgent },
  // The agent keeps no memory between calls: each summary is written from the
  // feedbacks alone and saved in Supabase (products_ai_summaries).
  storage: new InMemoryStore(),
});
