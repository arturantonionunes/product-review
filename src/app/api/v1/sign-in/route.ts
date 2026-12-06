import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import { z } from "zod";
import type { SignInResponse } from "@/lib/validation/sign-in";
import { rejectUnsafeRequest } from "@/server/http";
import { createContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

function json(body: SignInResponse, status: number) {
  return Response.json(body, { status });
}

// The session cookie set by `createSession` inside the procedure is added to
// this handler's response by Next.js, so the 200 carries `Set-Cookie`.
export async function POST(request: Request) {
  const rejected = rejectUnsafeRequest(request);
  if (rejected) {
    return rejected;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(
      { status: "error", message: "O corpo da requisição deve ser um JSON." },
      400,
    );
  }

  try {
    const result = await createCaller(createContext()).auth.signIn(
      body as never,
    );
    return json({ status: "success", message: result.message }, 200);
  } catch (error) {
    if (error instanceof TRPCError && error.cause instanceof z.ZodError) {
      return json(
        {
          status: "error",
          message: "Dados inválidos. Verifique os campos e tente novamente.",
          fieldErrors: z.flattenError(error.cause).fieldErrors,
        },
        400,
      );
    }

    if (error instanceof TRPCError && error.code !== "INTERNAL_SERVER_ERROR") {
      return json(
        { status: "error", message: error.message },
        getHTTPStatusCodeFromError(error),
      );
    }

    console.error("sign-in failed", error);
    return json(
      {
        status: "error",
        message: "Não foi possível entrar agora. Tente novamente em instantes.",
      },
      500,
    );
  }
}
