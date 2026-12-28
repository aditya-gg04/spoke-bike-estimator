import { NextResponse, type NextRequest } from "next/server";
import { cookieName, sessionScope } from "./session";
import { failure, handle, readJson } from "./errors";
import { transaction } from "./db/pool";
import { structure } from "./validation";
import { evaluate } from "./db/catalogue";
import { save, uuid } from "./db/history";

export function authenticated(
  request: NextRequest,
  action: (scope: string) => Promise<NextResponse>,
) {
  return handle(request, async () => {
    const scope = sessionScope(request.cookies.get(cookieName)?.value);
    if (!scope)
      return failure(
        401,
        "UNAUTHENTICATED",
        "Sign in again to view estimates.",
      );
    return action(scope);
  });
}
export function submit(request: NextRequest, persist: boolean) {
  return authenticated(request, async (scope) => {
    const { error, value } = await readJson(request);
    if (error) return error;
    const year = new Date().getUTCFullYear();
    if (!persist) {
      const shape = structure(value);
      if (!shape.ok)
        return failure(422, "INVALID_INPUT", shape.message, shape.fields);
      const quote = await transaction((client) =>
        evaluate(client, value, year),
      );
      if (!quote.ok)
        return failure(422, "INVALID_INPUT", quote.message, quote.fields);
      return NextResponse.json({
        ...quote.result,
        pricingVersion: quote.pricingVersion,
      });
    }
    const key = request.headers.get("Idempotency-Key");
    if (!key || !uuid.test(key))
      return failure(422, "INVALID_INPUT", "Supply a UUID Idempotency-Key.");
    const outcome = await save(scope, key, value, year);
    if (outcome.status === 409)
      return failure(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This key was used for different details.",
      );
    if (outcome.status === 422)
      return failure(422, "INVALID_INPUT", outcome.message, outcome.fields);
    return NextResponse.json(outcome.saved, { status: outcome.status });
  });
}
