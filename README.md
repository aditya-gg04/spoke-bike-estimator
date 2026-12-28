# Spoke · Used bike price estimator

Estimate a dealer's purchase and resale prices in Delhi. The breakdown shows every rupee adjustment, including the dealer allowance. Designed for a shared internship demo.

**Live URL** — [spoke-bike-estimator.vercel.app](https://spoke-bike-estimator.vercel.app)  
**Demo login** — `reviewer` / `ride-delhi`  
**Local demo** — [Open the estimator](http://localhost:3000) after starting the server.

## Run locally

Use Node 24 (tested runtime, see [Node releases](https://nodejs.org/en/about/previous-releases)) and npm. From the directory containing package.json, on a fresh checkout with a POSIX shell and OpenSSL, run

```sh
npm ci
sed "s/^SESSION_SECRET=.*/SESSION_SECRET=$(openssl rand -hex 32)/" .env.example > .env.local
npm run dev
```

The generated secret length is an implementation choice. Keep the secret private. Reuse an existing .env.local instead of overwriting it. For another shell copy .env.example and set SESSION_SECRET to a fresh random value. DEMO_USERNAME and DEMO_PASSWORD must match the credentials above for the review demo.

## Verify

Run `npm test` for fixed examples, model boundaries, validation, config and session checks. Run `npm run test:http` in another terminal while the server is running. This suite sends the demo credentials to localhost by default. Use TEST_URL only for a trusted test instance. Run `npm run lint` and `npm run typecheck`. Stop the development server before running `npm run build` and `npm start` for production.

Manual check — sign in, choose Honda Activa Base, the current year, zero km, one owner, average condition and partial records. Compare to [fixture A](specs/pricing.md#five-worked-examples). Choose major damage to see the inspection message. Change make to clear the model, variant and estimate. Sign out and revisit the home page.

## Why this price?

[Catalogue](data/catalogue.json) records Delhi ex-showroom manufacturer snapshots, checked 2026-12-28. The ten entries across eight models are a curated sample. The five Honda models and Pulsar 150 use historical launch prices. The [Platina 110 legacy page](https://legacy.bajajauto.com/bikes/platina/platina-110) shows both ₹72,428 and ₹69,714. We use the headline ₹72,428 and display a warning. Activa 125 DLX and Shine 125 Drum refine the original Base labels using the manufacturer tables. No assumed reference prices. No live fetching.

All percentages and usage thresholds are assumptions from [the approved rule table](specs/pricing.md#rules), stored in [one config](data/pricing.json). The pure [engine](lib/pricing.ts) receives the year, validated inputs, reference price and config. It never reads a file or clock. Age captures initial depreciation and subsequent years. Only excess distance is penalized to avoid charging twice for normal use. Transfers, visible wear and gaps in service records add separate, bounded adjustments. Each adjustment uses the previous subtotal and rounds the magnitude half up to whole rupees.

Example A uses the [Activa launch price](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-activa-scooter-bole-toh-activa). ₹80,950 less the assumed initial 10% (₹8,095) gives ₹72,855. All other adjustments are zero. The dealer deducts an assumed 10% (₹7,286 rounded) to offer ₹65,569. The assumed ±5% resale band is ₹69,212–₹76,498. This is a negotiation aid, not a confidence interval.

## Design and limitations

Next.js App Router and React handle pages and HTTP routes. Strict TypeScript and ESLint check the code. Node supplies tests and crypto. No database or persisted estimates. [API contract](specs/design.md) · [requirements](specs/requirements.md) · [task plan](specs/tasks.md).

The server checks every field, resolves prices from JSON and derives the UTC year. The approved age window is 0–15 years. Older bikes and serious damage need inspection. Age ignores registration month. Trim availability by year, actual repairs, regional demand and odometer accuracy are unverified. The catalogue has no verified discontinued mappings. Decline unsupported trims until a current equivalent and rationale are recorded. Recheck sources manually when refreshing data. The schedule has not been fitted against completed sales.

The one-hour signed session is a demo assumption. Public credentials grant shared access. Logout expires the browser cookie but cannot revoke a copied token. Do not use this login for private information.

## Deployment

Use this directory as the Vercel project root. Set the three variables in .env.example in the project environment with a new production secret. Keep .env.local out of source control. After deployment verify anonymous rejection, login, the example above, invalid input and logout on the live URL before publishing it here.

## Local verification record

On 2026-12-28 a clean copy installed with npm ci using the local npm cache. All ten Node tests, lint, strict type checking, production build and the HTTP suite passed. A separate missing-secret run returned a sanitized HTTP 500. Headless Chromium exercised login, inspection rejection, failed request and retry, all five worked buying prices, dependent resets and logout at 375 and 1280 CSS pixels. Viewport sizes are chosen test cases. HTTP status definitions follow [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-15). Browser checks were run separately from the project dependencies. No physical handset test was performed.

## Live verification

The production Vercel deployment passed the HTTP contract suite and both Chromium viewport runs on 2026-12-28. The final run started interacting immediately, after an earlier check revealed a selection could be lost during hydration. Both forms now disable input until React is ready. Production was deployed from local source files, without a Git repository link. Changes require redeployment.
