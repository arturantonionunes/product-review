import { createCallerFactory, router } from "./init";
import { aiSummariesRouter } from "./routers/ai-summaries";
import { authRouter } from "./routers/auth";
import { feedbacksRouter } from "./routers/feedbacks";
import { productsRouter } from "./routers/products";

export const appRouter = router({
  auth: authRouter,
  products: productsRouter,
  feedbacks: feedbacksRouter,
  aiSummaries: aiSummariesRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
