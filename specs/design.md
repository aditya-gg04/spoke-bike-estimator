# Estimator design

[Requirements](requirements.md) · [Calculation and fixtures](pricing.md) · [Implementation order](tasks.md)

## Boundaries

Next.js App Router with strict TypeScript on Vercel. The protected server page reads active Neon catalogue rows and settings and passes selectable catalogue entries and validation bounds to a client form. The server resolves the selection again on submission. Only the server supplies money, factors and UTC year. No manufacturer requests or client-side pricing. The persistence section below defines the runtime.

| Path | Responsibility |
|---|---|
| app/login/page.tsx | Shared sign-in |
| app/page.tsx | Check session, redirect anonymous visitors, load catalogue |
| app/Estimator.tsx | Shared state, submission and navigation |
| app/GuidedChat.tsx, app/QuickForm.tsx, app/QuestionInput.tsx | Guided history and shared controls |
| app/Result.tsx, app/Projection.tsx, app/Comparison.tsx | Prices, inputs, source, warnings, calculation, then optional scenarios |
| app/api/session/route.ts | Sign in and sign out |
| app/api/estimate/route.ts | Preview without saving |
| app/api/estimates/ and app/History.tsx | Save, list and reopen estimates within a login session |
| data/catalogue.json | Seed array, one entry per selectable variant |
| data/pricing.json | Initial seed document for all [pricing](pricing.md) coefficients, thresholds, caps, category maps, rounding convention and validation bounds |
| lib/pricing.ts | Pure estimate and rounding functions using explicit arguments |
| lib/validation.ts | Narrow untrusted input and check catalogue membership |
| lib/session.ts and lib/errors.ts | Server-only session handling and shared error responses |
| tests/ | Pricing fixtures, validation and route tests |
| README.md and .env.example | Review and local setup instructions with environment variable names |

The engine receives validated details, resolved reference price, valuation year and config. It returns numeric steps and totals. The UI formats INR with Indian grouping and explains steps from response data. Use integer ratios for percentage calculations and round once per impact to avoid floating-point tie errors.

## Data contract

Each catalogue entry requires unique variantId, make, model, variant (nonempty strings), priceInr (positive integer), basis (product, launch or assumed), sourceUrl (manufacturer HTTPS URL, null only for assumed), checkedOn (ISO calendar date), and proxyFor and proxyReason (both null or both nonempty strings). Use separate entries for proxy selections, identify the historical trim in proxyFor and display the replacement name. A Base label denotes a starting price, never a named premium trim. Validate JSON offline and validate stored data on publication and read. Fail on duplicate selections, missing metadata, invalid factors or broken references. No silent defaults. Require disclosure and review before adding assumed prices.

## HTTP contracts

Same-origin JSON requests and responses. No caching of private pages or responses. Status numbers follow [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-15). All limits and category values come from [R31–R35](requirements.md) and the [assumed pricing rules](pricing.md).

| Endpoint | Request | Success |
|---|---|---|
| POST /api/session | Exactly username and password, nonempty strings | 200 with authenticated true and session cookie |
| DELETE /api/session | No body | 204 empty, expire cookie even when absent |
| POST /api/estimate | Read-only preview, exact object below, session required | 200 with estimate below |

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

Configure DEMO_USERNAME, DEMO_PASSWORD and SESSION_SECRET server-side locally and on Vercel. Publish only demo credentials in the submission README. Use a signed expiring HttpOnly, SameSite=Lax cookie, Secure on HTTPS, path /, with an assumed one-hour lifetime. Use platform crypto and verify signature and expiry on every protected page and route. Fail closed if configuration is missing. Clear the cookie on logout. Shared credentials provide reviewer access only. Stateless logout cannot revoke a copied cookie before expiry. No personal data or production accounts.

Use a labelled single-column mobile form, dependent MMV selectors, numeric keyboards, visible units and short condition descriptions. Offer an excluded condition option with an inspection explanation. Preserve blank numeric fields as missing. Disable duplicate submits, announce progress and freeze inputs while pending. Focus the first invalid field, preserve edits on retry, and prompt login on expiry. Show dealer perspectives, range and source date above a stacked breakdown. Keep warnings visible without relying on colour.

Catalogue snapshots are reproducible but can age. Recheck manually on updates. Calendar age loses month precision. Self-reports, varying local demand, repair costs and model-specific resale patterns limit accuracy. A shared schedule keeps comparisons auditable. No market accuracy claim.

## Guided estimator

Use a deterministic question list derived from catalogue options and bounds. Each choice advances to the next missing answer. Numeric replies require confirmation. Allow editing from the transcript, switching to a full form and starting over. Never submit an incomplete draft. Major damage stops the guided flow for inspection. Submit the same JSON in both modes. A comparison holds one prior response and its answers in component state. Show the signed difference between the two server totals and identify changed answers. No AI service, transcript storage.

## Catalogue selection

Guided make, model and variant choices follow R39. Use the catalogue order for ties and prefer exact matches over prefix and substring matches. Filter display labels locally and submit only the selected catalogue value. Keep optional model search for short lists. Use an expandable summary until review and reset it when the active question changes. The quick form retains native dropdowns.

## Projection contract

POST /api/estimate also accepts optional annualKm, a nonnegative integer up to maxKm. Omission uses the configured default. Invalid values receive the usual 422 INVALID_INPUT field error. Add projection to the existing success response. Return status "age" when next year exceeds maxAge, "distance" when the future odometer exceeds maxKm, otherwise "available" with futureKm, buyingInr, differenceInr, ageImpactInr and ridingImpactInr. Include annualKm for each status. Limit states contain no future prices.

Show the comparison on the results screen. Hide stale projections on edits and submit the original details with annualKm to update only the projection. Keep the original quote intact on failure. Require a fresh estimate if the server year, pricing version or reference amount changed. Preserve manual pinning as an independent action.

## Review and deployment

For a manual browser regression, follow the README example in both modes. Check the reference and breakdown precede the projection. Edit annual distance to zero and confirm the current offer stays fixed. Compare a condition change, reset, then try a bike aged 15 and check that no future offer appears. Test a failed request and retry with the same details. Sign out and check that the estimator requires login again.

The Vercel project uses direct source uploads. Set DATABASE_URL, DEMO_USERNAME, DEMO_PASSWORD and a fresh SESSION_SECRET on the server. Do not upload .env.local or reuse its signing key. A GitHub push alone does not update this deployment.

## Neon persistence

### Storage and rollout

Keep one Next.js app. Add server-only connection and query modules under `lib/db/`, numbered SQL in `db/migrations/` and explicit migrate and seed commands under `scripts/`. Use parameterized SQL. Keep shared types and validators independent of the database driver. Remove runtime JSON imports from data loading, validation and question generation.

- Runtime uses a bounded module-level pg.Pool per warm Node instance with Neon's [pooled URL](https://neon.com/docs/connect/connection-pooling) in DATABASE_URL. Set finite acquisition, statement and idle timeouts. Size the cap against actual connection limits and expected concurrent instances. Avoid session state. Use [one checked-out client per transaction](https://node-postgres.com/features/transactions), roll back on failure, release in finally and discard broken clients.
- Use a direct DATABASE_URL_UNPOOLED with elevated permissions only for administration. Separate test, preview and production databases. Keep credentials server-side and out of logs. Never migrate or seed during build or requests. Run migrations before deployment, validate seed and parity in staging, then smoke-test production. Keep additive tables if reverting the app.
- Serialize migration runners with a database lock. Track filename and checksum in schema_migrations. Apply each pending migration and its ledger entry in one transaction. Reject modified applied files. Seed both validated JSON files in one transaction with a unique seed ledger entry and content digest. Identical reruns skip writes, changed seed contents or conflicting initial records fail explicitly. Use separate reviewed updates for later changes.

| Relation | Constraints and access paths |
| --- | --- |
| catalogue | Stable variantId text primary key, all data-contract fields above, active flag. Unique make, model, variant and proxyFor treating nulls as equal. Enforce positive integer INR and paired proxy fields. Retire referenced rows without deleting them. |
| pricing_configs | Version text primary key, validated JSONB rules, publication timestamp. Insert only. |
| pricing_state | Singleton constrained key and non-null foreign key to pricing_configs. Seed the initial pointer. Publish validated rules and switch the pointer atomically. Roll back by selecting a prior compatible version. |
| estimates | UUID primary key, session scope, UUID request key, UTC creation timestamp, variant and config foreign keys, submitted JSONB and complete result JSONB, all required. Unique (scope, request_key). Index (scope, created_at DESC, id DESC) for history. Index created_at for expiry cleanup. |

Runtime may read these application tables and insert estimates only. Enforce foreign keys without cascades. The snapshot includes resolved defaults, valuation year, full reference metadata, warnings, steps, range and projection. Never join to mutable prices to render history.

### Save and retry

Both entry modes call POST /api/estimates on explicit submission. Use the existing estimate body including optional annualKm and require an Idempotency-Key UUID header. Generate it once per action and preserve it with the unchanged draft on retry. A deliberate new submission gets a new key. Keep POST /api/estimate available for unsaved previews. Include pricingVersion in both calculation responses. Reject stale projection updates in the UI using the version, year and reference checks above.

1. Apply existing authentication, origin and JSON checks. Validate key and structural types. Compare parsed JSON objects independent of key order, preserving omitted annualKm as distinct from an explicit value.
2. Within a read committed transaction look up the scope and key before applying current catalogue, year or rule checks. For an existing row return its original response for equal input or a conflict for different input.
3. On a miss resolve active variant and rules in one query, validate bounds, then compute and insert the snapshot. Use [ON CONFLICT DO NOTHING RETURNING](https://www.postgresql.org/docs/current/sql-insert.html) targeting the scope and key. A concurrent loser reads the winner in a subsequent statement and applies the same comparison. Never overwrite a result.
4. Return only after commit. Creation returns 201 and replay 200 with the same object containing id, createdAt (UTC ISO string), pricingVersion, input and result. A lost response or uncertain commit requires retry with the same key. The guarantee lasts within the signed session. Clear pending keys on logout.

### History and failures

Shared credentials cannot identify a person. Sign a fresh random history scope into each login cookie and derive ownership exclusively from that cookie. Reject legacy cookies without scope. Explain that history survives refresh but a new login starts empty. As a retention assumption, purge expired-session rows via an administrative cleanup command before each demo cycle, using the existing session lifetime from creation as a minimum retention period. Logout and expiry remove UI access immediately under the existing cookie limitations.

- GET /api/estimates accepts optional limit (assumed default 10, allowed 1–50) and opaque cursor. Return 200 with items containing id, createdAt, make, model, variant, buyingInr and sellingInr, plus nextCursor or null. Encode the last returned timestamp at full database precision and UUID. Filter by session and strictly older (created_at, id) tuples, order both descending and fetch one extra row. Always apply scope independently of cursor data.
- GET /api/estimates/{id} returns the saved creation object with 200. Show a mobile history list with loading, empty, retry and Load more states. Open read-only details with the original source and version. Keep the active draft and comparison separate.
- Extend the existing error envelope. Use 422 INVALID_INPUT for invalid keys, IDs or pagination, 409 IDEMPOTENCY_CONFLICT for changed input, 404 ESTIMATE_NOT_FOUND for missing or inaccessible records and 503 DATABASE_UNAVAILABLE for temporary connection or timeout failures. Keep 500 INTERNAL_ERROR for corrupt or missing rules. Never expose SQL or credentials.
- On catalogue failure offer reload. On save failure preserve answers and show “We couldn't confirm your saved estimate. Retry with the same details.” Keep history errors separate from calculation errors. Never substitute seed JSON or report an unconfirmed save as successful.

### When to revisit infrastructure

Keep PostgreSQL as the only additional service. Consider Redis if measured repeated catalogue reads still dominate latency after query tuning and version invalidation is defined. Consider a durable queue when work such as bulk imports needs retries beyond a request lifetime. Split services only when independent release ownership or measured scaling needs justify network calls and distributed failure handling.
