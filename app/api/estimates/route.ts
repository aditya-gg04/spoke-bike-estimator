import { NextResponse, type NextRequest } from "next/server";
import { authenticated, submit } from "../../../lib/estimate-api";
import { failure, unsupported } from "../../../lib/errors";
import { transaction } from "../../../lib/db/pool";
import { history, pagination } from "../../../lib/db/history";
export function POST(request: NextRequest) {
  return submit(request, true);
}
export function GET(request: NextRequest) {
  return authenticated(request, async (scope) => {
    const page = pagination(request.nextUrl.searchParams);
    if (!page)
      return failure(
        422,
        "INVALID_INPUT",
        "Use a valid cursor and a limit from 1 to 50.",
      );
    return NextResponse.json(
      await transaction((client) => history(client, scope, page)),
    );
  });
}
export function PUT() {
  return unsupported("GET, POST");
}
export { PUT as DELETE, PUT as PATCH, PUT as OPTIONS, PUT as HEAD };
