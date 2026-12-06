import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGridSkeleton } from "./_components/product-card-skeleton";
import { ProductList } from "./_components/product-list";

export const metadata: Metadata = {
  title: "Produtos",
  description:
    "Veja o que outras pessoas acharam dos produtos e conte como foi a sua experiência.",
};

export default function HomePage() {
  return (
    <>
      <header className="max-w-2xl pb-10 sm:pb-14">
        <h1 className="text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[3.25rem]">
          Descubra e avalie produtos
        </h1>
        <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">
          Veja o que outras pessoas acharam antes de escolher e conte como foi a
          sua experiência com cada produto.
        </p>
      </header>

      {/* The query runs in the browser and TanStack Query reads the clock while
          creating its state, so the list sits behind Suspense: the heading and
          this skeleton prerender into the static shell. */}
      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductList />
      </Suspense>
    </>
  );
}
