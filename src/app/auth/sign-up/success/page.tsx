import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Conta criada",
};

export default function SignUpSuccessPage() {
  return (
    <>
      <div className="flex size-14 animate-pop-in items-center justify-center rounded-full bg-accent text-primary">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            pathLength="1"
            strokeDasharray="1"
            className="animate-check-draw"
          />
        </svg>
      </div>
      <h1 className="mt-6 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
        Conta criada
      </h1>
      <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
        Seu cadastro foi concluído. Use o e-mail e a senha que você definiu para
        entrar na plataforma.
      </p>
      <Link
        href="/auth/sign-in"
        className={buttonVariants({ size: "lg", className: "mt-7 w-full" })}
      >
        Entrar
      </Link>
    </>
  );
}
