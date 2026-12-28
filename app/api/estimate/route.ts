import type { NextRequest } from "next/server";
import { submit } from "../../../lib/estimate-api";
import { unsupported } from "../../../lib/errors";
export function POST(request: NextRequest) {
  return submit(request, false);
}
export function GET() {
  return unsupported("POST");
}
export { GET as PATCH, GET as PUT, GET as DELETE, GET as OPTIONS, GET as HEAD };
