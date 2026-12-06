import "server-only";

type Options = { requireJson?: boolean };

// Guards cookie-authenticated POSTs against cross-site requests (CSRF):
// - a browser always sends Origin on cross-site POSTs, so a foreign Origin is
//   refused; same-origin fetches and non-browser clients (curl) pass;
// - requiring `Content-Type: application/json` blocks HTML form posts, which
//   can only send urlencoded, multipart or text/plain bodies.
// Returns a Response to send back when the request is rejected, else null.
export function rejectUnsafeRequest(
  request: Request,
  { requireJson = true }: Options = {},
): Response | null {
  const origin = request.headers.get("origin");
  if (origin && !isSameOrigin(origin, request)) {
    return Response.json(
      { status: "error", message: "Origem da requisição não permitida." },
      { status: 403 },
    );
  }

  if (requireJson) {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("application/json")) {
      return Response.json(
        { status: "error", message: "O corpo da requisição deve ser um JSON." },
        { status: 400 },
      );
    }
  }

  return null;
}

function isSameOrigin(origin: string, request: Request): boolean {
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  // Behind a proxy (e.g. Vercel) the public host arrives in x-forwarded-host.
  const hosts = [
    new URL(request.url).host,
    request.headers.get("x-forwarded-host"),
    request.headers.get("host"),
  ];
  return hosts.some((host) => host === originHost);
}
