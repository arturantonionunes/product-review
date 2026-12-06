import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { createContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

// Memoized per request, so generateMetadata and the page share one lookup.
export const getProduct = cache(async (id: string) =>
  createCaller(createContext()).products.byId({ id }),
);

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
