import { cn } from "cn";
import { PackageSearchIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SURFACE } from "./_components/skeletons";

export default function ProductNotFound() {
  return (
    <div className="flex flex-1 items-start justify-center sm:items-center">
      <div
        className={cn(
          SURFACE,
          "flex w-full max-w-md animate-surface-in flex-col items-center px-6 py-10 text-center sm:px-10",
        )}
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-accent text-primary">
          <PackageSearchIcon aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-6 text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">
          Produto não encontrado
        </h1>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          O link pode estar incorreto ou o produto foi removido.
        </p>
        <Link
          href="/"
          className={buttonVariants({ size: "lg", className: "mt-7" })}
        >
          Ver todos os produtos
        </Link>
      </div>
    </div>
  );
}
