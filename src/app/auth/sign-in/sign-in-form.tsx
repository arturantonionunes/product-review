"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  WifiOffIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  INVALID_CREDENTIALS_MESSAGE,
  type SignInInput,
  type SignInResponse,
  signInSchema,
} from "@/lib/validation/sign-in";

const GENERIC_ERROR = "Não foi possível entrar. Tente novamente em instantes.";
const NETWORK_ERROR = 0;

class SignInError extends Error {
  constructor(
    readonly httpStatus: number,
    message: string,
    readonly fieldErrors?: Partial<Record<keyof SignInInput, string[]>>,
  ) {
    super(message);
  }
}

async function requestSignIn(input: SignInInput): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/v1/sign-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new SignInError(
      NETWORK_ERROR,
      "Verifique sua internet e tente novamente.",
    );
  }

  const body: SignInResponse | null = await response.json().catch(() => null);
  if (!response.ok || body?.status !== "success") {
    throw new SignInError(
      response.status,
      body?.message ?? GENERIC_ERROR,
      body?.status === "error" ? body.fieldErrors : undefined,
    );
  }
  return body.message;
}

// What the alert says for each failure. A 401 always gets the same generic
// copy, whatever the server sent, so it never hints at which field is wrong.
function describeError(error: SignInError) {
  if (error.httpStatus === 401) {
    return {
      icon: CircleAlertIcon,
      title: INVALID_CREDENTIALS_MESSAGE,
      description: "Confira os dados e tente novamente.",
    };
  }
  if (error.httpStatus === NETWORK_ERROR) {
    return {
      icon: WifiOffIcon,
      title: "Sem conexão com o servidor",
      description: error.message,
    };
  }
  return {
    icon: CircleAlertIcon,
    title: "Não foi possível entrar",
    description: error.message,
  };
}

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className="pr-11"
      />
      <button
        type="button"
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted-foreground outline-none transition-colors duration-200 ease-soft hover:text-foreground focus-visible:text-primary"
      >
        {visible ? (
          <EyeOffIcon className="size-4" />
        ) : (
          <EyeIcon className="size-4" />
        )}
      </button>
    </div>
  );
}

export function SignInForm() {
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const signIn = useMutation<string, SignInError, SignInInput>({
    mutationFn: requestSignIn,
    onSuccess: () => {
      // refresh() re-renders the Server Components so the header picks up the
      // new session cookie.
      startTransition(() => {
        router.push("/");
        router.refresh();
      });
    },
    onError: (error) => {
      const fields = Object.entries(error.fieldErrors ?? {}) as [
        keyof SignInInput,
        string[] | undefined,
      ][];
      const invalid = fields.filter(([, messages]) => messages?.[0]);
      for (const [name, messages] of invalid) {
        form.setError(name, { message: messages?.[0] });
      }

      if (invalid[0]) {
        form.setFocus(invalid[0][0]);
      } else if (error.httpStatus === 401) {
        form.setFocus("password", { shouldSelect: true });
      }
    },
  });

  const busy = signIn.isPending || isNavigating;
  const { errors } = form.formState;
  const alert = signIn.error ? describeError(signIn.error) : null;

  function control(name: keyof SignInInput) {
    const invalid = Boolean(errors[name]);
    return {
      id: name,
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `${name}-error` : undefined,
      ...form.register(name, {
        // The alert describes the last attempt; editing starts a new one.
        onChange: () => {
          if (signIn.isError) {
            signIn.reset();
          }
        },
      }),
    };
  }

  function errorFor(name: keyof SignInInput) {
    return (
      <FieldError
        id={`${name}-error`}
        errors={[errors[name]]}
        className="animate-reveal text-[0.8125rem]"
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => {
        if (!busy) {
          signIn.mutate(values);
        }
      })}
    >
      <FieldGroup>
        {alert && (
          <Alert
            variant="destructive"
            className="animate-reveal rounded-xl border-destructive/25 bg-destructive/5 px-3.5 py-3"
          >
            <alert.icon />
            <AlertTitle>{alert.title}</AlertTitle>
            <AlertDescription>{alert.description}</AlertDescription>
          </Alert>
        )}

        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            {...control("email")}
          />
          {errorFor("email")}
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <PasswordInput
            autoComplete="current-password"
            {...control("password")}
          />
          {errorFor("password")}
        </Field>

        <Button type="submit" size="lg" disabled={busy} className="mt-1">
          {busy && <Loader2Icon className="animate-spin" />}
          {busy ? "Entrando…" : "Entrar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
