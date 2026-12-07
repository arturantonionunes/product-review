import { cn } from "cn";

const priceFormat = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatPrice(value: number): string {
  return priceFormat.format(value);
}

type ProductPriceProps = {
  price: number;
  originalPrice: number | null;
  size?: "default" | "lg";
  className?: string;
};

// Current price, with the "De:" price struck through and the discount when
// there is one. Renders on the server and in client components alike.
export function ProductPrice({
  price,
  originalPrice,
  size = "default",
  className,
}: ProductPriceProps) {
  const discount =
    originalPrice && originalPrice > price
      ? Math.round((1 - price / originalPrice) * 100)
      : 0;

  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums",
        className,
      )}
    >
      {discount > 0 && originalPrice ? (
        <>
          <span className="sr-only">De {formatPrice(originalPrice)} por</span>
          <span
            className={cn(
              "font-semibold tracking-[-0.01em] text-foreground",
              size === "lg" ? "text-2xl sm:text-[1.75rem]" : "text-lg",
            )}
          >
            {formatPrice(price)}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "text-muted-foreground line-through decoration-muted-foreground/60",
              size === "lg" ? "text-base" : "text-sm",
            )}
          >
            {formatPrice(originalPrice)}
          </span>
          <span className="self-center rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-primary">
            -{discount}%
          </span>
        </>
      ) : (
        <span
          className={cn(
            "font-semibold tracking-[-0.01em] text-foreground",
            size === "lg" ? "text-2xl sm:text-[1.75rem]" : "text-lg",
          )}
        >
          {formatPrice(price)}
        </span>
      )}
    </p>
  );
}
