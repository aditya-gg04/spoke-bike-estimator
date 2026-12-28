import { NextResponse, type NextRequest } from "next/server";
import { authenticated } from "../../../../lib/estimate-api";
import { failure, unsupported } from "../../../../lib/errors";
import { transaction } from "../../../../lib/db/pool";
import { detail, uuid } from "../../../../lib/db/history";
export function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return authenticated(request, async (scope) => {
    const { id } = await context.params;
    if (!uuid.test(id))
      return failure(422, "INVALID_INPUT", "Invalid estimate ID.");
    const saved = await transaction((client) => detail(client, scope, id));
    return saved
      ? NextResponse.json(saved)
      : failure(
          404,
          "ESTIMATE_NOT_FOUND",
          "Estimate unavailable in this session.",
        );
  });
}
export function PUT() {
  return unsupported("GET");
}
export {
  PUT as DELETE,
  PUT as POST,
  PUT as PATCH,
  PUT as OPTIONS,
  PUT as HEAD,
};
