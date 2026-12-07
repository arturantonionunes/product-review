import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { AiSummaryCard } from "./_components/ai-summary-card";
import { FeedbackComposer } from "./_components/feedback-composer";
import { FeedbackList } from "./_components/feedback-list";
import { ProductDetails } from "./_components/product-details";
import {
  FeedbackComposerSkeleton,
  PAGE_GRID,
  ProductPageSkeleton,
} from "./_components/skeletons";
import { COMPOSER_ID } from "./_lib/feedbacks";
import {
  getInitialAiSummary,
  getInitialFeedbacks,
  getProduct,
} from "./_lib/get-product";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  let product: Awaited<ReturnType<typeof getProduct>>;
  try {
    product = await getProduct(id);
  } catch (error) {
    // The page itself surfaces the failure through error.tsx.
    unstable_rethrow(error);
    return { title: "Produto" };
  }
  if (!product) {
    return { title: "Produto não encontrado" };
  }
  return {
    title: product.name,
    description: product.description?.trim() || undefined,
  };
}

// The id is only known at request time (no generateStaticParams), so the page
// itself stays synchronous: the back link and the skeleton prerender into the
// static shell, and everything that awaits params streams in behind Suspense.
export default function ProductPage({ params }: ProductPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/"
        className="-ml-2 inline-flex w-fit items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-medium text-muted-foreground outline-none transition-[color,box-shadow] duration-200 ease-soft hover:text-foreground focus-visible:text-foreground focus-visible:ring-4 focus-visible:ring-ring/25"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Voltar para produtos
      </Link>

      <Suspense fallback={<ProductPageSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: ProductPageProps) {
  const { id } = await params;
  const [product, feedbacks, aiSummary] = await Promise.all([
    getProduct(id),
    getInitialFeedbacks(id),
    getInitialAiSummary(id),
  ]);
  if (!product) {
    notFound();
  }

  return (
    <div className={PAGE_GRID}>
      <ProductDetails product={product} />

      <div className="flex flex-col gap-6">
        {/* Between the product and the feedbacks: first in this column, and
            right after the product on narrow screens. */}
        <AiSummaryCard
          productId={product.id}
          initialData={aiSummary ?? undefined}
        />
        <FeedbackList
          productId={product.id}
          initialData={feedbacks ?? undefined}
        />
        <section
          id={COMPOSER_ID}
          tabIndex={-1}
          aria-label="Avaliar este produto"
          className="scroll-mt-24 rounded-3xl outline-none"
        >
          {/* The session is read per request; the list above does not wait
              for it. */}
          <Suspense fallback={<FeedbackComposerSkeleton />}>
            <FeedbackComposer productId={product.id} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
