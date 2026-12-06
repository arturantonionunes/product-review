"use client";

import { cn } from "cn";
import { RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { SURFACE } from "./_components/skeletons";

// Keeps the header and navigation on screen when the product can't be loaded,
// instead of the framework's full-page error.
export default function ProductError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 items-start justify-center sm:items-center">
      <div
        role="alert"
        className={cn(
          SURFACE,
          "flex w-full max-w-md animate-surface-in flex-col items-center px-6 py-10 text-center sm:px-10",
        )}
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <TriangleAlertIcon aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-6 text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">
          Não foi possível carregar o produto
        </h1>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          Algo deu errado do nosso lado. Tente novamente em instantes.
        </p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <Button size="lg" onClick={() => retry()}>
            <RotateCwIcon data-icon="inline-start" />
            Tentar novamente
          </Button>
          <Link
            href="/"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            Ver todos os produtos
          </Link>
        </div>
      </div>
    </div>
  );
}
