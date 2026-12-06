import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import {
  INVALID_CREDENTIALS_MESSAGE,
  signInSchema,
} from "@/lib/validation/sign-in";
import { signUpSchema } from "@/lib/validation/sign-up";
import { createSession } from "@/server/session";
import { getSupabase } from "@/server/supabase";
import { publicProcedure, router } from "../init";

const BCRYPT_ROUNDS = 12;
const PG_UNIQUE_VIOLATION = "23505";

// Cost-12 hash of a random throwaway string. Comparing against it when the
// e-mail is unknown keeps the response time close to a real password check,
// so timing does not reveal which e-mails have an account.
const DUMMY_PASSWORD_HASH =
  "$2b$12$aenwKlf3dGd7UOOMp.4UWOI4tuoQjTgD48kEtzESpbmX383fPVj02";

type AccountCredentials = {
  id: string;
  password_hash: string;
  active: boolean;
};

const emailInUse = () =>
  new TRPCError({
    code: "CONFLICT",
    message: "Este e-mail já está em uso.",
  });

const invalidCredentials = () =>
  new TRPCError({
    code: "UNAUTHORIZED",
    message: INVALID_CREDENTIALS_MESSAGE,
  });

export const authRouter = router({
  signUp: publicProcedure.input(signUpSchema).mutation(async ({ input }) => {
    const supabase = getSupabase();

    const existing = await supabase
      .from("accounts")
      .select("id")
      .eq("email", input.email)
      .maybeSingle();
    if (existing.error) {
      throw new Error(existing.error.message);
    }
    if (existing.data) {
      throw emailInUse();
    }

    const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
    const passwordHash = await bcrypt.hash(input.password, salt);

    const { error } = await supabase.from("accounts").insert({
      id: nanoid(),
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      password_hash: passwordHash,
      salt,
    });
    if (error) {
      // Two requests with the same e-mail can both pass the check above.
      if (error.code === PG_UNIQUE_VIOLATION) {
        throw emailInUse();
      }
      throw new Error(error.message);
    }

    return { message: "Conta criada com sucesso." };
  }),

  signIn: publicProcedure.input(signInSchema).mutation(async ({ input }) => {
    const { data, error } = await getSupabase()
      .from("accounts")
      .select("id, password_hash, active")
      .eq("email", input.email)
      .maybeSingle<AccountCredentials>();
    if (error) {
      throw new Error(error.message);
    }

    const passwordMatches = await bcrypt.compare(
      input.password,
      data?.password_hash ?? DUMMY_PASSWORD_HASH,
    );
    // Unknown e-mail, wrong password and inactive account share one error so
    // the response never tells which part was wrong.
    if (!data || !passwordMatches || data.active === false) {
      throw invalidCredentials();
    }

    await createSession(data.id);

    return { message: "Login realizado com sucesso." };
  }),
});
