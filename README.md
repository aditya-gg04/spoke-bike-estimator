# Spoke · Used bike price estimator

Find out what a dealer in Delhi might **pay you** for a used motorcycle or scooter, and what the dealer might **sell it for**. See how each detail changes the estimate in rupees.

**[Try the live demo](https://spoke-bike-estimator.vercel.app)** — no installation needed.

| Username | Password |
|---|---|
| `reviewer` | `ride-delhi` |

## Try your first estimate

1. Sign in and choose **Guided chat**. Tap an option, select a registration year or enter a number. Press **Continue** when prompted. Prefer to see everything at once? Switch to **Quick form**. Your answers stay with you.
2. Try **Honda → Activa → Base**. Enter the current registration year, **8000** km and **1** owner.
3. Choose **Average** condition and **Partial** service records. Select **Get estimate**.
4. Look for **Dealer buys from you**. This is the estimated offer to the owner. **Dealer sells** is the estimated resale price.

### Finding a model

Search for **Honda**, select it, then choose **Search models** and type `sp-125` to find **SP125**. You can also use the arrow keys and Enter. Escape closes the list. If you can’t find your model, check the make under **Review or edit answers**. Don’t substitute another model.

The guide asks you to confirm a single match. Short lists use buttons. Search appears automatically from six choices. For more than fifteen choices, the first six matches appear with an option to browse all. These are display choices, not popularity rankings.

### Sell now or wait?

After getting an estimate, enter how many **additional kilometres** you expect to ride over the next year and select **Update projection**. The starting value is the model’s assumed 8,000 km per year. Enter zero if you plan to store the bike.

Spoke compares dealer offers, assuming the same condition, owners, service history and new-bike price. It first calculates next year’s offer with no extra riding, then shows how your added distance changes it. Today's quote stays the same. The [projection](specs/pricing.md#sell-now-or-wait) stops if the future age exceeds 15 years or the odometer exceeds the model’s assumed 300,000 km limit.

### What would better condition change?

Use **Edit details** to revise a quote, or select **Pin & compare another estimate** to keep it for comparison. Click **Edit** beside Condition, choose **Good**, then **Compare estimates**. Keep everything else the same.

| Estimate | Average | Good | Difference |
|---|---:|---:|---:|
| Dealer buys | ₹65,569 | ₹68,848 | +₹3,279 |
| Dealer sells | ₹72,855 | ₹76,498 | +₹3,643 |

These example results use the [Honda Activa launch price](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-activa-scooter-bole-toh-activa) of ₹80,950 and the assumptions below. **Start over** clears the answers and comparison. Reloading also clears them.

## How the estimate works

Each step uses the previous subtotal. Spoke rounds each change to whole rupees so you can add up the displayed amounts. All percentages and distance thresholds below are **demo assumptions**, not measured market averages.

| Factor | Rule and reason |
|---|---|
| Make, model and variant | Start with the manufacturer’s Delhi showroom price before registration and insurance. |
| Age | Deduct 10% for being used, plus 4 percentage points per year since registration. |
| Distance | Allow 8,000 km per year, including a full allowance in the registration year. Deduct 1% per extra 2,000 km, capped at 15%, to account for extra wear. |
| Owners | Deduct 4% for two owners or 8% for three or more because the bike’s history may be harder to verify. |
| Condition | Minor marks earn 5% above average. Visible wear costs 10% because the dealer may need to prepare the bike for sale. |
| Service records | Add 2% for consistent records or deduct 3% for unknown history. Partial records leave the price unchanged. |

The final subtotal is the **resale estimate**. The dealer offer is lower by an assumed 10% for selling costs, holding risk and margin. The ±5% range illustrates negotiation room. It is not a guaranteed offer.

For the average-condition example, ₹80,950 − ₹8,095 = ₹72,855. The other factors have zero impact. Subtract the rounded dealer allowance of ₹7,286 to get ₹65,569.

## What to keep in mind

- The [catalogue](data/catalogue.json) covers 29 models and 46 variants across seven makes. Choose only a listed match. Registration year determines age, but the app cannot verify which variants were available that year.
- Sources were checked on 2026-12-28. Honda, Yamaha, the Pulsar 150 and Bullet 350 use historical launch prices. See the [expanded price list](specs/pricing.md#expanded-catalogue) for manufacturer links. The [Platina 110 page](https://legacy.bajajauto.com/bikes/platina/platina-110) lists both ₹72,428 and ₹69,714. Spoke uses the headline ₹72,428 and displays a warning.
- The model covers ages 0–15 under the project brief. Older, seriously damaged or non-running bikes need individual inspection.
- The rules use self-reported details and have not been fitted to completed sales. A new or nearly new bike’s upper negotiation range can exceed the reference price.

## Run on your computer

Install [Node.js 24 with npm](https://nodejs.org/en/download) (the tested version). Download and unzip the source or clone the repository. Open a terminal in the folder containing package.json.

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local`. Keep the demo username and password. If you already have a configured file, keep it.
3. Generate a private signing key with the command below. Paste its output after `SESSION_SECRET=` in `.env.local` and save. The key signs the login cookie. Keep it out of Git.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Run `npm run dev` and open [localhost:3000](http://localhost:3000). Sign in with the demo credentials above.

## Check the project

| Command | What it checks |
|---|---|
| `npm test` | Worked prices, guided answers, input limits, data and login sessions |
| `npm run test:http` | API responses and sign-in. Run in a second terminal with the local server running. |
| `npm run lint` | Code quality |
| `npm run typecheck` | Strict TypeScript checks |
| `npm run build` then `npm start` | Production build and local preview. Stop the development server first. |

## Design notes

Next.js serves the UI and API together. The chat uses predefined questions and the same validation rules as the form. No AI service or database is needed. The server validates each submission and looks up its price from local JSON. The [pricing function](lib/pricing.ts) receives the year and [settings](data/pricing.json) explicitly so tests can reproduce results.

The shared demo uses a signed cookie with an assumed one-hour lifetime. Logout clears the browser cookie but cannot revoke a copied token. Use only demo data. For Vercel, configure the variables from .env.example with a fresh production signing key. The current deployment uses direct uploads, so pushing to GitHub alone does not publish changes.

[Requirements](specs/requirements.md) · [Five worked examples](specs/pricing.md) · [API and design](specs/design.md) · [Tasks](specs/tasks.md)
