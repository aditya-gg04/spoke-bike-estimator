import { NextResponse, type NextRequest } from "next/server";

export function failure(
  status: number,
  code: string,
  message: string,
  fields: Record<string, string> = {},
) {
  const response = NextResponse.json(
    { error: { code, message, fields } },
    { status },
  );
  if (status === 401)
    response.headers.set("WWW-Authenticate", 'Demo realm="Spoke"');
  return response;
}
export function unsupported(allow: string) {
  const response = failure(405, "METHOD_NOT_ALLOWED", "Unsupported method.");
  response.headers.set("Allow", allow);
  return response;
}
export async function handle(
  request: NextRequest,
  action: () => Promise<NextResponse>,
) {
  try {
    const origin = request.headers.get("origin");
    if (
      origin &&
      origin !== request.nextUrl.protocol + "//" + request.headers.get("host")
    )
      return failure(403, "ORIGIN_REJECTED", "Use the estimator on this site.");
    return await action();
  } catch (error) {
    if (
      error instanceof Error &&
      (("code" in error &&
        /^(08|57P0|53300|57014|E(CONN|TIMEDOUT|AI_AGAIN|NOTFOUND|PIPE))/.test(
          String(error.code),
        )) ||
        /connection terminated|timeout exceeded|connection timeout/i.test(
          error.message,
        ))
    )
      return failure(
        503,
        "DATABASE_UNAVAILABLE",
        "Database temporarily unavailable. Retry with the same details.",
      );
    return failure(
      500,
      "INTERNAL_ERROR",
      "Service unavailable. Try again later.",
    );
  }
}
export async function readJson(request: NextRequest) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return {
      error: failure(415, "UNSUPPORTED_MEDIA_TYPE", "Send application/json."),
    };
  try {
    return { value: (await request.json()) as unknown };
  } catch {
    return { error: failure(400, "MALFORMED_JSON", "Send valid JSON.") };
  }
}
