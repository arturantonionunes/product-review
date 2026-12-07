"use client";

import { ImageOffIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductPrice } from "@/components/product-price";
import type { Product } from "@/lib/validation/products";

export function ProductCard({ product }: { product: Product }) {
  const [imageFailed, setImageFailed] = useState(false);
  const description = product.description?.trim();

  return (
    <article className="group/product relative flex h-full flex-col rounded-3xl bg-card p-2 shadow-[0_1px_2px_rgb(24_33_43/0.05)] ring-1 ring-foreground/6 transition-[box-shadow,translate] duration-300 ease-soft hover:-translate-y-0.5 hover:shadow-surface has-[a:focus-visible]:ring-4 has-[a:focus-visible]:ring-ring/30 motion-reduce:hover:translate-y-0">
      <div className="relative aspect-4/3 overflow-hidden rounded-[calc(var(--radius-3xl)-0.5rem)] bg-secondary">
        {imageFailed ? (
          <div className="flex size-full items-center justify-center text-muted-foreground/70">
            <ImageOffIcon aria-hidden="true" className="size-7" />
            <span className="sr-only">Imagem indisponível</span>
          </div>
        ) : (
          // biome-ignore lint/performance/noImgElement: product images come from arbitrary origins, which next/image would need allow-listed.
          <img
            src={product.imageUrl}
            // Decorative here: the title link right below already names the product.
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="size-full object-cover transition-transform duration-500 ease-soft group-hover/product:scale-[1.03] motion-reduce:group-hover/product:scale-100"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-4 pb-3.5">
        <h2 className="line-clamp-2 text-[1.0625rem] leading-snug font-semibold tracking-[-0.01em] text-foreground transition-colors duration-200 ease-soft group-hover/product:text-primary">
          {/* Stretched link: the pseudo-element covers the card, so the whole
              surface is clickable while there is a single link to announce. */}
          <Link
            href={`/products/${product.id}`}
            className="outline-none after:absolute after:inset-0 after:rounded-3xl after:content-['']"
          >
            {product.name}
          </Link>
        </h2>
        {description ? (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        {product.price !== null ? (
          <ProductPrice
            price={product.price}
            originalPrice={product.originalPrice}
            className="mt-auto pt-2"
          />
        ) : null}
      </div>
    </article>
  );
}
