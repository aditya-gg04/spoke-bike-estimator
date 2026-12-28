# Estimator design

[Requirements](requirements.md) · [Calculation and fixtures](pricing.md) · [Implementation order](tasks.md)

## Boundaries

Next.js App Router with strict TypeScript on Vercel. The protected server page reads local JSON and passes selectable catalogue entries and validation bounds to a client form. The server resolves the selection again on submission. Only the server supplies money, factors and UTC year. No database, external requests, saved estimates or client-side pricing.

| Path | Responsibility |
|---|---|
| app/login/page.tsx | Shared sign-in |
| app/page.tsx | Check session, redirect anonymous visitors, load catalogue |
| app/Estimator.tsx | Shared state, submission and navigation |
| app/GuidedChat.tsx, app/QuickForm.tsx, app/QuestionInput.tsx | Guided history and shared controls |
| app/Result.tsx, app/Projection.tsx, app/Comparison.tsx | Prices, inputs, source, warnings, calculation, then optional scenarios |
| app/api/session/route.ts | Sign in and sign out |
| app/api/estimate/route.ts | Authenticate, parse, validate, invoke engine, serialize |
| data/catalogue.json | Flat array, one entry per selectable variant |
| data/pricing.json | Sole rule config for all [pricing](pricing.md) coefficients, thresholds, caps, category maps, rounding convention and validation bounds |
| lib/pricing.ts | Pure estimate and rounding functions using explicit arguments |
| lib/validation.ts | Narrow untrusted input and check catalogue membership |
| lib/session.ts and lib/errors.ts | Server-only session handling and shared error responses |
| tests/ | Pricing fixtures, validation and route tests |
| README.md and .env.example | Review and local setup instructions with environment variable names |

The engine receives validated details, resolved reference price, valuation year and config. It returns numeric steps and totals. The UI formats INR with Indian grouping and explains steps from response data. Use integer ratios for percentage calculations and round once per impact to avoid floating-point tie errors.

## Data contract

Each catalogue entry requires unique variantId, make, model, variant (nonempty strings), priceInr (positive integer), basis (product, launch or assumed), sourceUrl (manufacturer HTTPS URL, null only for assumed), checkedOn (ISO calendar date), and proxyFor and proxyReason (both null or both nonempty strings). Use separate entries for proxy selections, identify the historical trim in proxyFor and display the replacement name. A Base label denotes a starting price, never a named premium trim. Validate data at build time. Fail on duplicate selections, missing metadata, invalid factors or broken references. No silent defaults. Require disclosure and review before adding assumed prices.

## HTTP contracts

Same-origin JSON requests and responses. No caching of private pages or responses. Status numbers follow [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-15). All limits and category values come from [R31–R35](requirements.md) and the [assumed pricing rules](pricing.md).

| Endpoint | Request | Success |
|---|---|---|
| POST /api/session | Exactly username and password, nonempty strings | 200 with authenticated true and session cookie |
| DELETE /api/session | No body | 204 empty, expire cookie even when absent |
| POST /api/estimate | Exact object below, session required | 200 with estimate below |

| Required field | JSON value |
|---|---|
| make, model, variantId | Strings matching the same catalogue row exactly |
| registrationYear | Integer in the inclusive server year window |
| kmDriven, owners | Integers within R32 |
| condition | good, average or worn. Reject the explicit value excluded (major damage or non-running) with an inspection message |
| serviceHistory | documented, partial or unknown |

Return valuationYear and age (integers), currency (INR), reference (complete catalogue entry), expectedKm (integer), steps (ordered array), sellingInr, dealerAdjustmentInr (signed), dealerDiscountPercent, buyingInr, range (lowInr, highInr capped at the reference), rangeCapped (boolean), and warnings (array of strings, empty when none). All money is integer INR. Each step has factor (age, distance, owners, condition, serviceHistory in order), signed ratePercent (number), signed impactInr, subtotalInr and reason (plain string explaining the applied rule). Start the display with reference.priceInr. End with the dealer deduction on its own line. Include historical, assumed, proxy and odometer warnings when applicable.

### Failures

Every application error body has one error object containing code (stable string), message (safe user-facing string) and fields (object mapping invalid input keys to messages, empty for general failures). Report unexpected keys in the general message. Aggregate field errors. Never echo secrets or stack traces.

| Status | Code and trigger |
|---|---|
| 405 | METHOD_NOT_ALLOWED for unsupported methods, include Allow |
| 403 | ORIGIN_REJECTED for cross-origin mutations |
| 401 | UNAUTHENTICATED for missing, expired or invalid session or bad credentials. Send a matching WWW-Authenticate challenge for the demo session scheme |
| 415 | UNSUPPORTED_MEDIA_TYPE for body routes without application/json |
| 400 | MALFORMED_JSON for empty or unparsable JSON |
| 422 | INVALID_INPUT for valid JSON violating the schema, including unsupported bikes |
| 500 | INTERNAL_ERROR for unexpected exceptions or unavailable config |

Check method and origin first, then session on estimates, then media type, syntax and values. Invalid credentials get a generic login error after schema validation. Browser HEAD responses omit the body as required by HTTP.

## Demo flow and trade-offs

Configure DEMO_USERNAME, DEMO_PASSWORD and SESSION_SECRET server-side locally and on Vercel. Publish only demo credentials in the submission README. Use a signed expiring HttpOnly, SameSite=Lax cookie, Secure on HTTPS, path /, with an assumed one-hour lifetime. Use platform crypto and verify signature and expiry at both entry points. Fail closed if configuration is missing. Clear the cookie on logout. Shared credentials provide reviewer access only. Stateless logout cannot revoke a copied cookie before expiry. No personal data or production accounts.

Use a labelled single-column mobile form, dependent MMV selectors, numeric keyboards, visible units and short condition descriptions. Offer an excluded condition option with an inspection explanation. Preserve blank numeric fields as missing. Disable duplicate submits, announce progress and freeze inputs while pending. Focus the first invalid field, preserve edits on retry, and prompt login on expiry. Show dealer perspectives, range and source date above a stacked breakdown. Keep warnings visible without relying on colour.

Local snapshots are reproducible but can age. Recheck manually on updates. Calendar age loses month precision. Self-reports, varying local demand, repair costs and model-specific resale patterns limit accuracy. A shared schedule keeps comparisons auditable. No market accuracy claim.

## Guided estimator

Use a deterministic question list derived from catalogue options and bounds. Each choice advances to the next missing answer. Numeric replies require confirmation. Allow editing from the transcript, switching to a full form and starting over. Never submit an incomplete draft. Major damage stops the guided flow for inspection. Submit the same JSON in both modes. A comparison holds one prior response and its answers in component state. Show the signed difference between the two server totals and identify changed answers. No AI service, transcript storage or new endpoints.

## Catalogue selection

Guided make, model and variant choices follow R39. Use the catalogue order for ties and prefer exact matches over prefix and substring matches. Filter display labels locally and submit only the selected catalogue value. Keep optional model search for short lists. Use an expandable summary until review and reset it when the active question changes. The quick form retains native dropdowns.

## Projection contract

POST /api/estimate also accepts optional annualKm, a nonnegative integer up to maxKm. Omission uses the configured default. Invalid values receive the usual 422 INVALID_INPUT field error. Add projection to the existing success response. Return status "age" when next year exceeds maxAge, "distance" when the future odometer exceeds maxKm, otherwise "available" with futureKm, buyingInr, differenceInr, ageImpactInr and ridingImpactInr. Include annualKm for each status. Limit states contain no future prices.

Show the comparison on the results screen. Hide stale projections on edits and submit the original details with annualKm to update only the projection. Keep the original quote intact on failure. Require a fresh estimate if the server year or reference amount changed. Preserve manual pinning as an independent action.

## Review and deployment

For a manual browser regression, follow the README example in both modes. Check the reference and breakdown precede the projection. Edit annual distance to zero and confirm the current offer stays fixed. Compare a condition change, reset, then try a bike aged 15 and check that no future offer appears. Test a failed request and retry with the same details. Sign out and check that the estimator requires login again.

The Vercel project uses direct source uploads. Set DEMO_USERNAME, DEMO_PASSWORD and a fresh SESSION_SECRET on the server. Do not upload .env.local or reuse its signing key. A GitHub push alone does not update this deployment.
