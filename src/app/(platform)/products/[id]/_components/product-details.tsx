import { cn } from "cn";
import { ExternalLinkIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Product } from "@/lib/validation/products";
import { ProductImage } from "./product-image";
import { SURFACE } from "./skeletons";

// Only http(s) links are rendered, so a stored "javascript:" URL can never
// become a clickable link.
function parseExternalLink(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

export function ProductDetails({ product }: { product: Product }) {
  const description = product.description?.trim();
  const link = parseExternalLink(product.externalLink);

  return (
    <article className={cn(SURFACE, "animate-surface-in p-2")}>
      <ProductImage src={product.imageUrl} alt={product.name} />

      <div className="px-4 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
        <h1 className="text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.025em] text-balance sm:text-[2.125rem]">
          {product.name}
        </h1>
        {description ? (
          <p className="mt-3 max-w-[65ch] text-[0.9375rem] leading-relaxed whitespace-pre-line text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}

        {link ? (
          <div className="mt-6 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "lg" })}
            >
              Visitar site
              <ExternalLinkIcon aria-hidden="true" data-icon="inline-end" />
              <span className="sr-only">(abre em uma nova aba)</span>
            </a>
            <span className="min-w-0 truncate text-sm text-muted-foreground">
              {link.hostname.replace(/^www\./, "")}
            </span>
          </div>
        ) : null}
      </div>
    </article>
  );
}
