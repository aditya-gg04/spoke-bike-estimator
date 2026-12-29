# How Spoke estimates a used bike’s price

Spoke is a Next.js app written in TypeScript and hosted on Vercel. Neon PostgreSQL stores the bike catalogue, pricing rules and saved estimates.

## From bike details to a dealer offer

1. **Enter the bike details.** Guided chat and Quick form share the same answers. You can switch between them without starting over. The chat follows a fixed list of questions and lets you search the catalogue.
2. **Check the inputs.** The server looks up the selected variant and active pricing rules together. It uses the current UTC year and rejects invalid details. A non-running or badly damaged bike needs an inspection.
3. **Calculate the price.** The [pricing engine](../lib/pricing.ts) starts with the Delhi ex-showroom price. It adjusts for age, distance, owners, condition and service history, rounding each change to whole rupees. The final subtotal is the dealer’s resale price. Subtracting the dealer allowance gives the offer to the owner.
4. **Save the result.** The app saves the inputs, price source, rule version and full calculation. Opening an old estimate shows the original figures even if prices have changed.

The engine takes the bike details, reference price, year and rules as arguments. It never reads the database or clock. That makes each calculation easy to reproduce in a test.

## What gets saved?

| Action | What happens |
|---|---|
| Get estimate or Compare estimates | Saves a new estimate in this login’s history. |
| Pin a result | Keeps it on the page for comparison. Refreshing clears the pin. |
| Edit yearly kilometres | Updates the projection without changing today’s offer or adding a history entry. |
| Sign out and sign back in | Starts an empty history. Refreshing during the same login keeps the history. |

**Sell now or wait?** runs the same calculation one year later with the extra kilometres you enter. It holds condition, owners, service history and new-bike price fixed. If the bike would exceed the age or distance limit, you still see today’s offer. See the [pricing rules and worked examples](pricing.md).

## API

Both forms send JSON to the same server. The estimate and history routes require a signed session cookie.

| Route | Purpose |
|---|---|
| `POST /api/session` | Sign in with `username` and `password`. |
| `DELETE /api/session` | Sign out and clear the cookie. |
| `POST /api/estimate` | Preview a calculation without saving it. |
| `POST /api/estimates` | Calculate and save an estimate. Requires an `Idempotency-Key` UUID. |
| `GET /api/estimates` | List this session’s estimates, newest first. |
| `GET /api/estimates/{id}` | Open a saved calculation. |

### Example request

Both calculation routes accept the same fields. These sample inputs come from the [README walkthrough](../README.md#try-a-quote).

```json
{
  "make": "Honda",
  "model": "SP125",
  "variantId": "sp125-drum",
  "registrationYear": 2022,
  "kmDriven": 42000,
  "owners": 2,
  "condition": "average",
  "serviceHistory": "partial"
}
```

Only `annualKm` is optional. Omitting it uses the active rules’ default. Zero means no extra riding. See [input limits and allowed values](requirements.md).

The preview returns the reference price, each adjustment in rupees, running subtotals, dealer prices, resale range, warnings, projection and pricing version. A saved response includes `id`, `createdAt`, `pricingVersion`, `input` and `result`.

### Retries and history

If a save times out, the form keeps your answers and retries with the same key. A unique key per session prevents duplicate saves, even if both requests arrive together. The first save returns `201`. A matching retry returns the original result with `200`. Different details under the same key return `409`.

History returns `items` and `nextCursor`. Pass that value as `cursor` to load the next page. A null cursor means you’ve reached the end. The [page size](../lib/db/history.ts) defaults to 10 and accepts a `limit` from 1 to 50. Sorting by timestamp and ID keeps estimates with identical timestamps in a consistent order.

### Failures

Errors have the same shape across routes. For example, an invalid odometer reading returns `422`.

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Check the highlighted fields.",
    "fields": { "kmDriven": "Enter a whole number from 0 to 300000." }
  }
}
```

- **400, 405, 415** — Check the JSON, HTTP method or content type.
- **401, 403, 404** — The login is invalid, the request came from another site or the estimate is unavailable to this session.
- **500, 503** — The server encountered an unexpected error or the database is temporarily unavailable. The app never substitutes seed prices or claims an unconfirmed save succeeded.

## Neon persistence

| Table | What it stores |
|---|---|
| `catalogue` | Each variant’s price, manufacturer source, check date and any replacement model used. |
| `pricing_configs` | Each published set of rules. Existing versions cannot be edited. |
| `pricing_state` | Which version to use for new estimates. Switching this value also allows rollback. |
| `estimates` | Saved calculations, indexed by session, time and ID for history. |

The app uses a pooled connection with permission to read these tables and insert estimates. Admin commands use a separate direct connection. Migrations create the tables. The seed command loads the original JSON files once. See [database setup and rollback](../docs/postgres.md).

## Assumptions and trade-offs

- **Pricing accuracy.** Shared rules make every adjustment visible. They cannot capture differences in local demand or brand resale value. Catalogue prices also need manual updates.
- **Demo access.** Reviewers share a login, so each sign-in gets a separate history. The [session](../lib/session.ts) lasts one hour. Signing out clears the browser cookie, but a copied cookie remains valid until expiry. An administrator removes old records manually.
- **Availability.** Storing prices and rules together keeps calculations consistent. If Neon is unavailable, new estimates must wait.

### When to revisit infrastructure

Keep one app and one database for now. Consider Redis if repeated catalogue reads remain slow after query tuning, a queue if large imports need background retries, and separate services if parts of the app need to scale or deploy independently.

## Pin and compare

Pinning a result keeps it as A and opens a copy of its answers for B. Edit the copy or choose a different bike. When both are ready, show the comparison first. Editing one side keeps the other fixed. Removing a side opens the remaining estimate.

History lets you select two saved estimates in order. The comparison uses the original results, including the saved projections. Previewing a different yearly distance on an individual result changes only that screen.

Show B minus A for both prices. A positive amount means B costs more, without implying either bike is better. Keep the price summary visible when filtering identical rows. On small screens, put each row label above its two values. Show the reason when a projection is outside the supported limits.
