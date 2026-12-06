"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  CheckIcon,
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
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
  type SignUpInput,
  type SignUpResponse,
  signUpSchema,
} from "@/lib/validation/sign-up";

const GENERIC_ERROR =
  "Não foi possível criar a conta. Tente novamente em instantes.";

// Mirrors the password rules in signUpSchema, one line per rule, so the user
// sees each one being met while typing.
const PASSWORD_RULES = [
  { label: "8 caracteres ou mais", test: (v: string) => v.length >= 8 },
  { label: "Letra maiúscula", test: (v: string) => /[A-Z]/.test(v) },
  { label: "Letra minúscula", test: (v: string) => /[a-z]/.test(v) },
  { label: "Número", test: (v: string) => /[0-9]/.test(v) },
  {
    label: "Caractere especial",
    test: (v: string) => /[^A-Za-z0-9]/.test(v),
  },
];

class SignUpError extends Error {
  constructor(
    readonly httpStatus: number,
    message: string,
    readonly fieldErrors?: Partial<Record<keyof SignUpInput, string[]>>,
  ) {
    super(message);
  }
}

async function requestSignUp(input: SignUpInput): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/v1/sign-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new SignUpError(
      0,
      "Sem conexão com o servidor. Verifique sua internet e tente novamente.",
    );
  }

  const body: SignUpResponse | null = await response.json().catch(() => null);
  if (!response.ok || body?.status !== "success") {
    throw new SignUpError(
      response.status,
      body?.message ?? GENERIC_ERROR,
      body?.status === "error" ? body.fieldErrors : undefined,
    );
  }
  return body.message;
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

export function SignUpForm() {
  const router = useRouter();
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const signUp = useMutation<string, SignUpError, SignUpInput>({
    mutationFn: requestSignUp,
    onSuccess: (message) => {
      toast.success(message);
      router.push("/auth/sign-up/success");
    },
    onError: (error) => {
      toast.error(error.message);
      for (const [name, messages] of Object.entries(error.fieldErrors ?? {})) {
        if (messages?.[0]) {
          form.setError(name as keyof SignUpInput, { message: messages[0] });
        }
      }
      if (error.httpStatus === 409) {
        form.setFocus("email");
      }
    },
  });

  const emailInUse = signUp.error?.httpStatus === 409;
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });
  const rules = PASSWORD_RULES.map((rule) => ({
    label: rule.label,
    met: rule.test(password),
  }));
  // The checklist already explains a failed rule; the message below it is only
  // for errors the checklist does not cover.
  const passwordErrorBeyondRules =
    errors.password && rules.every((rule) => rule.met);

  function control(name: keyof SignUpInput, describedBy?: string) {
    const invalid = Boolean(errors[name]);
    return {
      id: name,
      "aria-invalid": invalid,
      "aria-describedby":
        [invalid && `${name}-error`, describedBy].filter(Boolean).join(" ") ||
        undefined,
      ...form.register(name, {
        onChange: () => {
          if (name === "email" && emailInUse) {
            signUp.reset();
          }
        },
      }),
    };
  }

  function errorFor(name: keyof SignUpInput) {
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
      onSubmit={form.handleSubmit((values) => signUp.mutate(values))}
    >
      <FieldGroup>
        {emailInUse && (
          <Alert
            variant="destructive"
            className="animate-reveal rounded-xl border-destructive/25 bg-destructive/5 px-3.5 py-3"
          >
            <CircleAlertIcon />
            <AlertTitle>Este e-mail já está em uso</AlertTitle>
            <AlertDescription>
              Tente outro e-mail ou, se a conta já for sua, recupere a senha
              para voltar a acessá-la.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <Field>
            <FieldLabel htmlFor="firstName">Nome</FieldLabel>
            <Input
              type="text"
              autoComplete="given-name"
              {...control("firstName")}
            />
            {errorFor("firstName")}
          </Field>
          <Field>
            <FieldLabel htmlFor="lastName">Sobrenome</FieldLabel>
            <Input
              type="text"
              autoComplete="family-name"
              {...control("lastName")}
            />
            {errorFor("lastName")}
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            {...control("email")}
          />
          {errorFor("email")}
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <PasswordInput
            autoComplete="new-password"
            {...control("password", "password-rules")}
          />
          <ul
            id="password-rules"
            className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-1 text-[0.8125rem]"
          >
            {rules.map((rule) => (
              <li
                key={rule.label}
                data-met={rule.met}
                data-missed={Boolean(errors.password) && !rule.met}
                className="group/rule flex items-center gap-2 text-muted-foreground transition-colors duration-200 ease-soft data-[met=true]:text-foreground data-[missed=true]:text-destructive"
              >
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full border border-input text-primary-foreground transition-[background-color,border-color] duration-200 ease-soft group-data-[met=true]/rule:border-primary group-data-[met=true]/rule:bg-primary group-data-[missed=true]/rule:border-destructive/60">
                  <CheckIcon
                    strokeWidth={3}
                    className="size-2.5 scale-50 opacity-0 transition-[opacity,scale] duration-200 ease-soft group-data-[met=true]/rule:scale-100 group-data-[met=true]/rule:opacity-100"
                  />
                </span>
                <span className="sr-only">
                  {rule.met ? "Atendido:" : "Pendente:"}
                </span>
                {rule.label}
              </li>
            ))}
          </ul>
          {passwordErrorBeyondRules && errorFor("password")}
        </Field>

        <Field>
          <FieldLabel htmlFor="confirmPassword">Confirmar senha</FieldLabel>
          <PasswordInput
            autoComplete="new-password"
            {...control("confirmPassword")}
          />
          {errorFor("confirmPassword")}
        </Field>

        <Button
          type="submit"
          size="lg"
          disabled={signUp.isPending}
          className="mt-1"
        >
          {signUp.isPending && <Loader2Icon className="animate-spin" />}
          {signUp.isPending ? "Criando conta…" : "Criar conta"}
        </Button>
      </FieldGroup>
    </form>
  );
}
