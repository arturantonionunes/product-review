import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";
import { AiSummarySkeleton } from "./ai-summary-card";

// Placeholders shaped like the real sections, so streaming the content in
// does not shift the layout. No hooks: usable from server and client.

export const SURFACE =
  "rounded-3xl bg-card shadow-surface ring-1 ring-foreground/5";

export const PAGE_GRID =
  "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10";

function Line({ className }: { className?: string }) {
  return (
    <Skeleton className={cn("h-3.5 rounded-full bg-secondary", className)} />
  );
}

export function ProductDetailsSkeleton() {
  return (
    <div className={cn(SURFACE, "p-2")}>
      <Skeleton className="aspect-4/3 w-full rounded-[calc(var(--radius-3xl)-0.5rem)] bg-secondary" />
      <div className="flex flex-col gap-3 px-4 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
        <Line className="h-8 w-3/4" />
        <Line className="mt-2 w-full bg-secondary/70" />
        <Line className="w-11/12 bg-secondary/70" />
        <Line className="w-2/3 bg-secondary/70" />
        <Skeleton className="mt-4 h-11 w-36 rounded-xl bg-secondary" />
      </div>
    </div>
  );
}

export function FeedbackItemsSkeleton() {
  return (
    <>
      <div className="grid gap-6 px-6 pb-7 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 sm:px-8">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-14 w-24 rounded-2xl bg-secondary" />
          <Line className="w-28" />
          <Line className="h-3 w-20 bg-secondary/70" />
        </div>
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2, 3, 4].map((row) => (
            <Line key={row} className="h-2 w-full bg-secondary/70" />
          ))}
        </div>
      </div>
      <ul className="divide-y divide-border/70 border-t border-border/70">
        {[0, 1, 2].map((item) => (
          <li key={item} className="flex gap-4 px-6 py-5 sm:px-8">
            <Skeleton className="size-10 shrink-0 rounded-full bg-secondary" />
            <div className="flex flex-1 flex-col gap-2.5 pt-1">
              <Line className="w-40" />
              <Line className="h-3 w-20 bg-secondary/70" />
              <Line className="mt-1 w-full bg-secondary/70" />
              <Line className="w-4/5 bg-secondary/70" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function FeedbackListSkeleton() {
  return (
    <div className={SURFACE}>
      <div className="flex items-center justify-between px-6 pt-6 pb-6 sm:px-8 sm:pt-8">
        <Line className="h-6 w-32" />
        <Skeleton className="h-9 w-36 rounded-xl bg-secondary" />
      </div>
      <FeedbackItemsSkeleton />
    </div>
  );
}

export function FeedbackComposerSkeleton() {
  return (
    <div className={cn(SURFACE, "p-6 sm:p-8")}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full bg-secondary" />
        <div className="flex flex-col gap-2">
          <Line className="h-5 w-44" />
          <Line className="h-3 w-32 bg-secondary/70" />
        </div>
      </div>
      <div className="mt-7 flex gap-2">
        {[0, 1, 2, 3, 4].map((star) => (
          <Skeleton key={star} className="size-9 rounded-xl bg-secondary" />
        ))}
      </div>
      <Skeleton className="mt-6 h-32 w-full rounded-xl bg-secondary" />
      <Skeleton className="mt-6 h-11 w-44 rounded-xl bg-secondary" />
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <>
      <output className="sr-only">Carregando produto…</output>
      <div aria-hidden="true" className={PAGE_GRID}>
        <ProductDetailsSkeleton />
        <div className="flex flex-col gap-6">
          <AiSummarySkeleton />
          <FeedbackListSkeleton />
          <FeedbackComposerSkeleton />
        </div>
      </div>
    </>
  );
}
