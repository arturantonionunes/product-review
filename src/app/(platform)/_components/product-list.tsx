"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { CircleAlertIcon, PackageOpenIcon, RotateCwIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  PRODUCTS_PAGE_SIZE,
  type ProductsPage,
} from "@/lib/validation/products";
import { ProductCard } from "./product-card";
import {
  GRID_CLASSES,
  ProductCardSkeleton,
  ProductGridSkeleton,
} from "./product-card-skeleton";

async function fetchProductsPage(
  cursor: string | null,
  signal: AbortSignal,
): Promise<ProductsPage> {
  const params = new URLSearchParams({ limit: String(PRODUCTS_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);

  const response = await fetch(`/api/v1/products?${params}`, {
    signal,
    headers: { accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Falha ao carregar produtos (${response.status})`);
  }
  return response.json();
}

// Start loading the next page well before the sentinel reaches the viewport.
const PREFETCH_MARGIN = "0px 0px 640px 0px";

export function ProductList() {
  const {
    data,
    status,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
    isRefetching,
    isFetching,
    isRefetchError,
  } = useInfiniteQuery({
    queryKey: ["products"],
    queryFn: ({ pageParam, signal }) => fetchProductsPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 60_000,
    retry: 1,
  });

  const sentinelRef = useRef<HTMLDivElement>(null);
  // Wait for any in-flight fetch (including a background refetch of the loaded
  // pages): fetchNextPage would join it instead of loading a page, and the
  // observer would never be re-attached. When it settles, isFetching flips
  // and the effect below runs again.
  const canLoadMore =
    Boolean(data) &&
    hasNextPage &&
    !isFetching &&
    !isFetchNextPageError &&
    !isRefetchError;

  // The observer is recreated whenever a page finishes loading. If the sentinel
  // is still visible (tall screens), its first callback fires straight away and
  // keeps filling the viewport. A failed page stops the loop until the retry
  // button is used.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!canLoadMore || !sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void fetchNextPage({ cancelRefetch: false });
        }
      },
      { rootMargin: PREFETCH_MARGIN },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canLoadMore, fetchNextPage]);

  // A failed next page is retried as such; a failed background refetch of the
  // loaded pages is retried with refetch().
  function retryFailedFetch() {
    void (isFetchNextPageError ? fetchNextPage() : refetch());
  }

  const products = data?.pages.flatMap((page) => page.items) ?? [];
  const count = products.length;

  let announcement = "";
  if (status === "pending") {
    announcement = "Carregando produtos…";
  } else if (status === "error" && !data) {
    announcement = "Não foi possível carregar os produtos.";
  } else if (isFetchingNextPage) {
    announcement = "Carregando mais produtos…";
  } else if (isFetchNextPageError) {
    announcement = "Não foi possível carregar mais produtos.";
  } else if (count === 0) {
    announcement = "Nenhum produto cadastrado.";
  } else {
    announcement = `${count} ${count === 1 ? "produto carregado" : "produtos carregados"}.${hasNextPage ? "" : " Fim da lista."}`;
  }

  return (
    <section aria-label="Lista de produtos">
      <output aria-live="polite" className="sr-only">
        {announcement}
      </output>

      {status === "pending" ? (
        <div aria-busy="true">
          <ProductGridSkeleton />
        </div>
      ) : !data ? (
        <StatePanel
          tone="error"
          icon={<CircleAlertIcon />}
          title="Não foi possível carregar os produtos"
          description="Verifique sua conexão e tente de novo. Se o problema continuar, volte em alguns minutos."
          action={
            <Button
              size="lg"
              onClick={() => void refetch()}
              disabled={isRefetching}
            >
              <RotateCwIcon
                data-icon="inline-start"
                className={cn(isRefetching && "animate-spin")}
              />
              Tentar novamente
            </Button>
          }
        />
      ) : count === 0 ? (
        <StatePanel
          icon={<PackageOpenIcon />}
          title="Nenhum produto por aqui ainda"
          description="Assim que novos produtos forem cadastrados, eles aparecem nesta página para você conhecer e avaliar."
        />
      ) : (
        <>
          <ul aria-busy={isFetchingNextPage} className={GRID_CLASSES}>
            {data.pages.map((page, pageIndex) =>
              page.items.map((product, index) => (
                <li
                  key={product.id}
                  // Each page settles in with a short stagger: one entrance per
                  // batch rather than motion on every card.
                  style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                  className={cn(
                    "animate-surface-in motion-reduce:animate-none",
                    pageIndex > 0 && "[animation-duration:420ms]",
                  )}
                >
                  <ProductCard product={product} />
                </li>
              )),
            )}
            {isFetchingNextPage &&
              [0, 1, 2].map((index) => (
                <li
                  key={`loading-${index}`}
                  aria-hidden="true"
                  className={cn(
                    index === 1 && "hidden sm:block",
                    index === 2 && "hidden lg:block",
                  )}
                >
                  <ProductCardSkeleton />
                </li>
              ))}
          </ul>

          <div ref={sentinelRef} aria-hidden="true" className="h-px" />

          {isFetchingNextPage ? null : isFetchNextPageError ||
            isRefetchError ? (
            <div className="mt-10 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center sm:gap-4">
              <p className="text-sm text-muted-foreground">
                Não foi possível carregar mais produtos.
              </p>
              <Button
                variant="outline"
                onClick={retryFailedFetch}
                className="bg-card"
              >
                <RotateCwIcon data-icon="inline-start" />
                Tentar novamente
              </Button>
            </div>
          ) : !hasNextPage ? (
            <p className="mt-12 flex items-center justify-center gap-3 text-sm text-muted-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-border" />
              {count === 1
                ? "Este é o único produto por enquanto."
                : `Você viu todos os ${count} produtos.`}
              <span aria-hidden="true" className="h-px w-8 bg-border" />
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

function StatePanel({
  icon,
  title,
  description,
  action,
  tone = "neutral",
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <div className="flex animate-surface-in flex-col items-center rounded-3xl bg-card px-6 py-14 text-center shadow-surface ring-1 ring-foreground/5 motion-reduce:animate-none sm:py-20">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-12 items-center justify-center rounded-full [&_svg]:size-5.5",
          tone === "error"
            ? "bg-destructive/8 text-destructive"
            : "bg-accent text-primary",
        )}
      >
        {icon}
      </span>
      <h2 className="mt-5 text-lg leading-snug font-semibold tracking-[-0.01em] text-balance">
        {title}
      </h2>
      <p className="mt-1.5 max-w-sm text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}
