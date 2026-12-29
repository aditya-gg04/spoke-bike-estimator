# Spoke · Used bike price estimator

Find out what a Delhi dealer might **pay you** for a bike or scooter and **sell it for**. See each adjustment in rupees, compare two estimates or explore what another year of riding could cost in resale value.

**[Open the live demo](https://spoke-bike-estimator.vercel.app)** · [Source code](https://github.com/aditya-gg04/spoke-bike-estimator)

| Demo username | Demo password |
|---|---|
| `reviewer` | `ride-delhi` |

## Try a quote

1. Sign in and choose **Guided chat** for one question at a time or **Quick form** for all fields. You can switch without losing answers.
2. Choose **Honda → SP125 → Drum**. Enter **2022** for registration year, **42000** for kilometres and **2** owners including the current owner.
3. Choose **Average** condition and **Partial** service history. Select **Get estimate**.

With a 2026 valuation year, this example gives a **₹55,741 dealer offer** and a **₹61,934 resale estimate**. The live app uses the server’s current year, so the example will change over time.

[<img src="docs/sp125.png" alt="SP125 estimate showing the historical price, each adjustment and the projected change" width="420">](docs/sp125.png)

- Open **Sell now or wait?** below the calculation. Enter the extra kilometres you expect to ride and select **Update projection**. Only the future estimate changes. The projection holds condition, owners, service history and new-bike price fixed.

## Pin and compare

1. On the results page, select **Pin & compare another estimate**. Your first estimate stays in column **A**.
2. Change one answer, such as the condition, or select **Choose another bike** to start fresh.
3. Select **Compare estimates**. Column **B** shows the new estimate. The green strip tells you how much higher or lower B’s offer is.

[![Desktop comparison of a Honda SP125 and Activa showing dealer offers and resale prices](docs/comparison/overview.png)](docs/comparison/desktop.png)

Turn on **Differences only** to hide matching details. Expand **Price breakdown** or **One-year projection** to see how the estimates differ. You can edit, replace or remove either bike.

### Compare saved estimates

Open **History**, select two estimates in the order you want them displayed, then choose **Compare selected estimates**. This uses the original prices and doesn’t save duplicate estimates.

[<img src="docs/comparison/history.png" alt="Two saved estimates selected as A and B in History" width="560">](docs/comparison/history.png)

Refreshing clears the pin but keeps your saved estimates. Signing in again starts an empty history.

[See the mobile layout](docs/comparison/mobile.png) · [See differences only](docs/comparison/guided375.png)

## Where the price comes from

This example starts with [Honda’s Delhi launch price](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-sp125-be-bold-be-advanced). Each adjustment uses the previous subtotal and rounds to whole rupees. The percentages and mileage allowances are **assumptions**. The amounts below are calculated from those rules.

| Step | Change | Running price |
|---|---:|---:|
| New-bike reference | — | ₹91,771 |
| Four years old, 26% deduction | −₹23,860 | ₹67,911 |
| 10,000 km over the allowance, 5% deduction | −₹3,396 | ₹64,515 |
| Second owner, 4% deduction | −₹2,581 | ₹61,934 |
| Average condition and partial records | ₹0 | ₹61,934 |
| **Dealer resale estimate** | | **₹61,934** |
| Dealer costs and margin, 10% | −₹6,193 | **₹55,741** |

Age accounts for normal use. Excess distance adds a wear deduction, while condition reflects preparation costs and service records indicate how well maintenance can be verified. The negotiation range extends 5% either way, with the upper end capped at the new-bike reference. [Read the rules, reasons and five examples](specs/pricing.md).

## Assumptions and Trade-offs

- **Pricing rules** — Using the same rules for every brand makes each adjustment easy to explain. The rules haven’t been tested against actual sales and may miss differences in resale value between brands.
- **Reference prices** — Delhi ex-showroom prices give every estimate a consistent starting point. Prices are updated manually, so they may differ from today’s local prices.
- **Saved estimates** — PostgreSQL preserves the original calculation even when prices change. If the database is down, new estimates have to wait.
- **Demo login** — Reviewers can try Spoke without creating an account. Each sign-in starts a separate history, so you can’t reopen estimates from a previous login.

## Limits

- The [catalogue](data/catalogue.json) covers 29 models and 46 variants across seven makes. Check the source beside your result. Some prices are historical launch prices. The check date records when a source was reviewed. It does not guarantee a current quote.
- Use a listed variant only. Spoke cannot verify its availability in the registration year. The chosen age limit is 15 years. Older, non-running or seriously damaged bikes need inspection.
- Beyond the mileage cap, higher readings have no further effect. A projection compares offers only and excludes running costs and the benefit of keeping the bike.

## Run locally

Use [Node.js 24 and npm](https://nodejs.org/en/download) as tested. Download or clone the repository and open a terminal in the folder containing `package.json`.

1. Run `npm ci` to install dependencies.
2. Copy `.env.example` to `.env.local`. Keep the demo login. If you already have a configured local file, keep it.
3. Run the command below to generate a private signing key. Paste its output after `SESSION_SECRET=` in `.env.local` and save. Keep this file out of Git.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Create an empty development database on [Neon](https://neon.com/) or use local PostgreSQL with support for [NULLS NOT DISTINCT](https://www.postgresql.org/docs/15/indexes-unique.html). In `.env.local`, set `DATABASE_URL_UNPOOLED` to the direct administrator connection string. Keep the connection security parameters provided by Neon.
5. Run `npm run db -- migrate` followed by `npm run db -- seed`. These create the tables and load the original JSON prices and rules. You can repeat both commands.
6. Set `DATABASE_URL` to the [pooled connection](https://neon.com/docs/connect/connection-pooling) for a restricted application role in the same database. See [database setup](docs/postgres.md) for grants and local alternatives.
7. Run `npm run dev` and open [localhost:3000](http://localhost:3000).

| Command | Purpose |
|---|---|
| `npm test` | Check pricing, projections, inputs, catalogue and sessions |
| `npm run test:db` | Use a separate disposable database via `TEST_DATABASE_URL` to check migration, parity, retries and history |
| `npm run test:http` | Test the API in another terminal while the local server runs |
| `npm run lint` and `npm run typecheck` | Check code quality and strict TypeScript |
| `npm run build` then `npm start` | Build and preview production after stopping the development server |

## How it fits together

```mermaid
flowchart TD
  A[Guided chat or quick form] --> B[Next.js API and validation]
  C[PostgreSQL catalogue] --> B
  B --> D[Pure pricing engine]
  E[Active pricing version] --> B
  D --> F[Current estimate]
  D --> G[One-year projection]
  F --> H[Results and comparison]
  G --> H
  H --> I[Saved snapshot on explicit submission]
```

The server loads the bike and pricing version together and supplies the UTC year. The [pricing engine](lib/pricing.ts) only calculates. PostgreSQL keeps the original results so changes to prices or rules cannot rewrite history. If the database is unavailable, keep the same details and retry.

The shared demo login is for sample data only. History is private to the signed session. Expired records remain stored until an administrator runs cleanup. See [operations and rollback](docs/postgres.md).

[Requirements](specs/requirements.md) · [Design and API](specs/design.md) · [Implementation checklist](specs/tasks.md)
