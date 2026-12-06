import { unstable_rethrow } from "next/navigation";
import { getCurrentAccount } from "@/server/auth";
import { FeedbackForm } from "./feedback-form";
import { SignInRequired } from "./sign-in-required";

// Reads the session cookie, so it must render inside a <Suspense> boundary.
export async function FeedbackComposer({ productId }: { productId: string }) {
  // Same fallback as the header: a failed lookup shows the signed-out state
  // rather than taking down a page whose product and reviews loaded fine.
  const account = await getCurrentAccount().catch((error: unknown) => {
    unstable_rethrow(error);
    console.error("feedback composer account lookup failed", error);
    return null;
  });
  if (!account) {
    return <SignInRequired />;
  }

  // Hand the client only what it renders: never the e-mail.
  const { id, firstName, lastName } = account;
  return (
    <FeedbackForm productId={productId} author={{ id, firstName, lastName }} />
  );
}
