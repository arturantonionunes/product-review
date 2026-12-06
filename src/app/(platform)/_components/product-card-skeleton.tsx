import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-3xl bg-card p-2 ring-1 ring-foreground/6",
        className,
      )}
    >
      <Skeleton className="aspect-4/3 w-full rounded-[calc(var(--radius-3xl)-0.5rem)] bg-secondary" />
      <div className="flex flex-col gap-2.5 px-3 pt-4 pb-4">
        <Skeleton className="h-5 w-3/5 rounded-full bg-secondary" />
        <Skeleton className="h-3.5 w-full rounded-full bg-secondary/70" />
        <Skeleton className="h-3.5 w-4/5 rounded-full bg-secondary/70" />
      </div>
    </div>
  );
}

// Matches the real grid so swapping the skeleton for products does not shift
// the layout. Also used as the Suspense fallback in the static shell.
export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-hidden="true" className={GRID_CLASSES}>
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
          key={index}
          className={index >= 3 ? "hidden sm:flex" : undefined}
        />
      ))}
    </div>
  );
}

export const GRID_CLASSES =
  "grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3";
