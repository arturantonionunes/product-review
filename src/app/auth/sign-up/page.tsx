import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Criar conta",
};

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
        Criar conta
      </h1>
      <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
        Preencha seus dados para começar.
      </p>
      <div className="mt-7">
        <SignUpForm />
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link
          href="/auth/sign-in"
          className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-4 focus-visible:ring-ring/25"
        >
          Entrar
        </Link>
      </p>
    </>
  );
}
