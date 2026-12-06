import { z } from "zod";

const NAME_PATTERN = /^\p{L}+(?: \p{L}+)*$/u;
// bcrypt ignores everything past 72 bytes, so longer passwords are rejected.
const PASSWORD_MAX_BYTES = 72;

const nameSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Informe o ${label}.`)
    .max(50, `O ${label} deve ter no máximo 50 caracteres.`)
    .regex(
      NAME_PATTERN,
      `O ${label} não pode conter números ou caracteres especiais.`,
    );

export const signUpSchema = z
  .object({
    firstName: nameSchema("nome"),
    lastName: nameSchema("sobrenome"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Informe o e-mail.")
      .max(254, "O e-mail deve ter no máximo 254 caracteres.")
      .pipe(z.email("Informe um e-mail válido.")),
    password: z
      .string()
      .min(8, "A senha deve ter no mínimo 8 caracteres.")
      .regex(/[a-z]/, "A senha deve ter pelo menos uma letra minúscula.")
      .regex(/[A-Z]/, "A senha deve ter pelo menos uma letra maiúscula.")
      .regex(/[0-9]/, "A senha deve ter pelo menos um número.")
      .regex(
        /[^A-Za-z0-9]/,
        "A senha deve ter pelo menos um caractere especial.",
      )
      .refine(
        (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
        "A senha é longa demais.",
      ),
    confirmPassword: z.string().min(1, "Confirme a senha."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não coincidem.",
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export type SignUpResponse =
  | { status: "success"; message: string }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof SignUpInput, string[]>>;
    };
