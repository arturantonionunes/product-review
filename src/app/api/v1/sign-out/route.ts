import type { SignOutResponse } from "@/lib/validation/sign-in";
import { rejectUnsafeRequest } from "@/server/http";
import { deleteSession } from "@/server/session";

export async function POST(request: Request) {
  const rejected = rejectUnsafeRequest(request, { requireJson: false });
  if (rejected) {
    return rejected;
  }

  try {
    await deleteSession();
  } catch (error) {
    console.error("sign-out failed", error);
    return Response.json(
      {
        status: "error",
        message: "Não foi possível sair agora. Tente novamente em instantes.",
      } satisfies SignOutResponse,
      { status: 500 },
    );
  }

  return Response.json(
    {
      status: "success",
      message: "Sessão encerrada.",
    } satisfies SignOutResponse,
    { status: 200 },
  );
}
