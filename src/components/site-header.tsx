import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/components/user-menu";
import { getCurrentAccount } from "@/server/auth";

// Everything except the session slot is static, so it prerenders into the
// shell; only the slot waits for the request (it reads the session cookie).
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-foreground/[0.06] bg-background/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="-mx-2 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[0.9375rem] font-semibold tracking-[-0.01em] outline-none transition-shadow duration-200 ease-soft focus-visible:ring-4 focus-visible:ring-ring/25"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 shrink-0 fill-primary"
          >
            <rect x="1" y="11" width="4.5" height="8" rx="1.5" />
            <rect x="7.75" y="6" width="4.5" height="13" rx="1.5" />
            <rect x="14.5" y="1" width="4.5" height="18" rx="1.5" />
          </svg>
          Avaliação de Produto
        </Link>

        <Suspense fallback={<SessionSlotSkeleton />}>
          <SessionSlot />
        </Suspense>
      </div>
    </header>
  );
}

async function SessionSlot() {
  // A failed account lookup must not take the whole page down: the header
  // falls back to the signed-out state and the error is logged.
  const account = await getCurrentAccount().catch((error: unknown) => {
    unstable_rethrow(error);
    console.error("header account lookup failed", error);
    return null;
  });

  if (!account) {
    return (
      <nav aria-label="Acesso" className="flex items-center gap-1.5">
        <Link
          href="/auth/sign-up"
          className={buttonVariants({
            variant: "ghost",
            className: "hidden h-9 px-3.5 sm:inline-flex",
          })}
        >
          Criar conta
        </Link>
        <Link
          href="/auth/sign-in"
          className={buttonVariants({ className: "h-9 px-4" })}
        >
          Entrar
        </Link>
      </nav>
    );
  }

  // Hand the client only the fields it renders.
  const { id, firstName, lastName, email } = account;
  return <UserMenu account={{ id, firstName, lastName, email }} />;
}

function SessionSlotSkeleton() {
  return (
    // Decorative: the slot streams in within the same response, so announcing
    // a loading state would only add noise for screen readers.
    <div aria-hidden="true" className="flex items-center gap-3 p-1 sm:pl-3">
      <div className="hidden flex-col items-end gap-1.5 sm:flex">
        <Skeleton className="h-3 w-24 rounded-full bg-foreground/[0.07]" />
        <Skeleton className="h-2.5 w-32 rounded-full bg-foreground/[0.05]" />
      </div>
      <Skeleton className="size-9 rounded-full bg-foreground/[0.07]" />
    </div>
  );
}
