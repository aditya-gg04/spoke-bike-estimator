import { NextResponse, type NextRequest } from "next/server";
import { cookieName, issue, lifetime, settings } from "../../../lib/session";
import { objectBody } from "../../../lib/validation";
import { failure, handle, readJson, unsupported } from "../../../lib/errors";

function cookie(request: NextRequest, maxAge: number) {
  return {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
export function POST(request: NextRequest) {
  return handle(request, async () => {
    const { error, value } = await readJson(request);
    if (error) return error;
    if (
      !objectBody(value) ||
      Object.keys(value).length !== 2 ||
      typeof value.username !== "string" ||
      !value.username.trim() ||
      typeof value.password !== "string" ||
      !value.password
    )
      return failure(422, "INVALID_INPUT", "Enter a username and password.");
    const { username, password, secret } = settings();
    if (value.username !== username || value.password !== password)
      return failure(401, "UNAUTHENTICATED", "Incorrect username or password.");
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(cookieName, issue(secret), cookie(request, lifetime));
    return response;
  });
}
export function DELETE(request: NextRequest) {
  return handle(request, async () => {
    const response = new NextResponse(null, { status: 204 });
    response.cookies.set(cookieName, "", cookie(request, 0));
    return response;
  });
}
export function GET() {
  return unsupported("POST, DELETE");
}
export { GET as PATCH, GET as PUT, GET as OPTIONS, GET as HEAD };
