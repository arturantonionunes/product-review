import { cn } from "cn";
import { LockKeyholeIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SURFACE } from "./skeletons";

export function SignInRequired() {
  return (
    <div className={cn(SURFACE, "p-6 sm:p-8")}>
      <div className="flex flex-col items-start gap-5 sm:flex-row">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
          <LockKeyholeIcon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg leading-snug font-semibold tracking-[-0.01em]">
            Entre para avaliar este produto
          </h2>
          <p className="mt-1.5 max-w-[48ch] text-[0.9375rem] leading-relaxed text-muted-foreground">
            Qualquer pessoa pode ler as avaliações. Para publicar a sua, com
            nota e comentário, entre na sua conta.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              href="/auth/sign-in"
              className={buttonVariants({ size: "lg" })}
            >
              Entrar
            </Link>
            <Link
              href="/auth/sign-up"
              className={buttonVariants({ variant: "ghost", size: "lg" })}
            >
              Criar conta
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
