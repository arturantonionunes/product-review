import { z } from "zod";

// Contract shared by the sign-in form and POST /api/v1/sign-in.
// Login only checks shape: the complexity rules belong to sign-up.
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Informe o e-mail.")
    .max(254, "O e-mail deve ter no máximo 254 caracteres.")
    .pipe(z.email("Informe um e-mail válido.")),
  password: z
    .string()
    .min(1, "Informe a senha.")
    .max(256, "A senha é longa demais."),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const INVALID_CREDENTIALS_MESSAGE = "E-mail ou senha inválidos.";

export type SignInResponse =
  | { status: "success"; message: string }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof SignInInput, string[]>>;
    };

// POST /api/v1/sign-out takes no body.
export type SignOutResponse =
  | { status: "success"; message: string }
  | { status: "error"; message: string };
