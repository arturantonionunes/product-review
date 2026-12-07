import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { createContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

// Memoized per request, so generateMetadata and the page share one lookup.
export const getProduct = cache(async (id: string) =>
  createCaller(createContext()).products.byId({ id }),
);

// Seeds the AI summary card with the stored summary, without waiting on the
// model: a missing or outdated one is requested by the browser afterwards.
export async function getInitialAiSummary(productId: string) {
  try {
    return await createCaller(createContext()).aiSummaries.byProduct({
      productId,
      generate: false,
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error("ai summary lookup failed", error);
    return null;
  }
}

// Seeds the client list so the first paint already has the feedbacks. A
// failure here is not fatal: the list fetches again in the browser.
export async function getInitialFeedbacks(productId: string) {
  try {
    return await createCaller(createContext()).feedbacks.listByProduct({
      productId,
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
