import { createHash, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import type {
  CreateProductResponse,
  ProductsPage,
} from "@/lib/validation/products";
import { rejectUnsafeRequest } from "@/server/http";
import { createContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

type ErrorResponse = {
  status: "error";
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

function json(
  body: ProductsPage | CreateProductResponse | ErrorResponse,
  status: number,
) {
  return Response.json(body, { status });
}

function errorResponse(
  error: unknown,
  invalidMessage: string,
  failureMessage: string,
) {
  if (error instanceof TRPCError && error.cause instanceof z.ZodError) {
    return json(
      {
        status: "error",
        message: invalidMessage,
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

  console.error(failureMessage, error);
  return json({ status: "error", message: failureMessage }, 500);
}

export async function GET(request: NextRequest) {
  // With Cache Components a GET handler may be prerendered; the list must be
  // read from the database on every request.
  await connection();

  const params = request.nextUrl.searchParams;
  const input = {
    cursor: params.get("cursor") || undefined,
    limit: params.get("limit") || undefined,
  };

  try {
    const page = await createCaller(createContext()).products.list(input);
    return json(page, 200);
  } catch (error) {
    return errorResponse(
      error,
      "Parâmetros inválidos.",
      "Não foi possível carregar os produtos. Tente novamente em instantes.",
    );
  }
}

const sha256 = (value: string) => createHash("sha256").update(value).digest();

// Hashing gives both sides the same length, which timingSafeEqual requires,
// so the comparison does not leak the key length either.
function isAuthorized(request: Request): boolean {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected) {
    return false;
  }
  const match = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return false;
  }
  return timingSafeEqual(sha256(match[1]), sha256(expected));
}

export async function POST(request: Request) {
  const rejected = rejectUnsafeRequest(request);
  if (rejected) {
    return rejected;
  }

  if (!isAuthorized(request)) {
    return json({ status: "error", message: "Não autorizado." }, 401);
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
    const product = await createCaller(createContext()).products.create(
      body as never,
    );
    return json(
      { status: "success", message: "Produto criado com sucesso.", product },
      200,
    );
  } catch (error) {
    return errorResponse(
      error,
      "Dados inválidos. Verifique os campos e tente novamente.",
      "Não foi possível criar o produto. Tente novamente em instantes.",
    );
  }
}
