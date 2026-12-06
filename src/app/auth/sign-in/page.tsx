import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function SignInPage() {
  return (
    <>
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
        Entrar
      </h1>
      <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
        Use o e-mail e a senha da sua conta.
      </p>
      <div className="mt-7">
        <SignInForm />
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Ainda não tem conta?{" "}
        <Link
          href="/auth/sign-up"
          className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-4 focus-visible:ring-ring/25"
        >
          Criar conta
        </Link>
      </p>
    </>
  );
}
