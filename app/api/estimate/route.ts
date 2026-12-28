import { NextResponse, type NextRequest } from "next/server";
import { cookieName, valid } from "../../../lib/session";
import { validate } from "../../../lib/validation";
import { failure, handle, readJson, unsupported } from "../../../lib/errors";
import { rules, type Reference } from "../../../lib/data";
import { estimateWithProjection } from "../../../lib/projection";

export function POST(request: NextRequest) {
  return handle(request, async () => {
    if (!valid(request.cookies.get(cookieName)?.value))
      return failure(401, "UNAUTHENTICATED", "Sign in again to estimate.");
    const { error, value } = await readJson(request);
    if (error) return error;
    const year = new Date().getUTCFullYear();
    const result = validate(value, year);
    if (!result.ok)
      return failure(422, "INVALID_INPUT", result.message, result.fields);
    const reference: Reference = result.reference;
    const { input } = result;
    const quote = estimateWithProjection(
      input,
      reference.priceInr,
      year,
      rules,
      input.annualKm,
    );
    const warnings: string[] = [];
    if (reference.basis === "launch")
      warnings.push(
        "Historical launch price. Current showroom prices may differ.",
      );
    if (reference.basis === "assumed")
      warnings.push("Assumed reference price.");
    if (reference.proxyFor)
      warnings.push(
        "Replacement for " + reference.proxyFor + ". " + reference.proxyReason,
      );
    if (reference.note) warnings.push(reference.note);
    if (!input.kmDriven) warnings.push("Please confirm the odometer reading.");
    if (
      input.kmDriven >=
      quote.expectedKm + rules.maxDistanceDiscount * rules.kmPerPoint
    )
      warnings.push(
        "The mileage deduction has reached its limit. Confirm the odometer reading and have the bike inspected.",
      );
    return NextResponse.json({
      ...quote,
      currency: "INR",
      reference,
      warnings,
    });
  });
}
export function GET() {
  return unsupported("POST");
}
export { GET as PATCH, GET as PUT, GET as DELETE, GET as OPTIONS, GET as HEAD };
