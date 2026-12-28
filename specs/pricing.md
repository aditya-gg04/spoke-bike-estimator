# How the dealer estimate is calculated

## Reference catalogue

Sourced Delhi ex-showroom INR amounts, checked 2026-12-28 (session date). Each link applies to all amounts on its row in variant order. Base means the manufacturer's advertised starting price only. Launch releases are historical snapshots, not verified current quotes. No price below is assumed. Product pages may change. The selection illustrates commuter use, without a sales ranking.

| Make and model | Variant | INR | Manufacturer |
|---|---|---:|---|
| Honda Activa | Base | 80,950 | [2025 launch](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-activa-scooter-bole-toh-activa) |
| Honda Activa 125 | DLX | 94,422 | [2025 launch](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-activa-125-scooter-bole-toh-activa) |
| Honda SP125 | Drum | 91,771 | [2025 launch](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-sp125-be-bold-be-advanced) |
| Honda Shine 125 | Drum | 84,493 | [2025 launch](https://www.honda2wheelersindia.com/news/honda-motorcycle-scooter-india-launches-new-2025-shine-125-naye-india-ki-amazing-shine) |
| Honda Unicorn | Disc | 1,19,481 | [2025 launch](https://www.honda2wheelersindia.com/news/honda-motorcycle-and-scooter-india-launches-new-2025-unicorn-be-a-wing-rider) |
| Bajaj CT 110X | Base | 74,930 | [Product page](https://www.bajajauto.com/bikes/ct/ct-110x) |
| Bajaj Platina 110 | Drum | 72,428 | [Product page](https://legacy.bajajauto.com/bikes/platina/platina-110) |
| Bajaj Pulsar 150 | SD / SD UG / TD UG | 1,08,772 / 1,11,669 / 1,15,481 | [Launch](https://www.bajajauto.com/news-media/press-releases/bajaj-pulsar-150-updated-with-led-lights-new-colors-and-graphics) |

Before release recheck each amount against the current manufacturer listing. Keep the snapshot date distinct from the publication date. If a current amount cannot be verified, disclose the historical basis to the reviewer and user. Do not relabel a launch amount as current. For discontinued trims verify the nearest current model by engine class and equipment, store its source and explain the difference. Never infer discontinuation from age alone.

## Rules

All numerical rules below are **assumed** demo parameters, not fitted market data. Age limits come from [R31](requirements.md). Use only the selected reference B, validated inputs, explicit valuation year and injected config. No clock, files or network inside the engine.

Age A = valuation year − registration year. Start at B. Apply each row to the **previous subtotal**. Round the magnitude of each adjustment to whole rupees, halves upward, then apply its sign and carry the displayed subtotal forward. Include zero rows. The order fixes the rounding and makes discounts on older bikes smaller in rupees.

| Step | Assumed adjustment | Reason |
|---|---|---|
| MMV | Start at the selected price | Equipment and model differences enter once through replacement cost. Exclude registration fees, tax additions and insurance. |
| Age | −(10 + 4 × A)% | Initial resale discount even in the registration year, followed by simple annual depreciation. At age 15 the bike retains 30% before other factors. |
| Distance | Expected E = 8,000 × max(1, A) km. Deduct min(15, max(0, km − E) / 2,000)% without truncating fractional points. | Only excess use reduces value. The first year gets a full allowance because months are unknown. Cap wear and avoid rewarding suspect low readings. |
| Owners | 1 → 0%, 2 → −4%, 3 or more → −8% | More transfers can complicate provenance. Cap the effect because count alone says little about maintenance. |
| Condition | good → +5%, average → 0%, worn → −10% | Visible wear changes preparation costs. Good means minor marks only, average means ordinary scuffs, worn means visible cosmetic or consumable wear on a running bike. Major damage is outside scope. |
| Service history | documented → +2%, partial → 0%, unknown → −3% | Consistent records reduce uncertainty. Partial means some gaps. Unknown includes no records. Keep this smaller than wear to limit overlap. |

The last subtotal S is the **dealer selling price**. Dealer buying price = S − round(10% × S). Show this deduction separately as an allowance for overhead, holding risk and margin. It is not guaranteed profit. Let W = round(5% × S). The resale range runs from S − W to min(B, S + W). Only the upper endpoint is capped. Buying price branches from S, never from the range. The largest positive multipliers still leave a same-year bike below B. No floor is needed within the supported ages.

## Why these assumptions?

These are design targets for the demo. They describe how the calculator behaves. The reference prices come from manufacturers, but no completed used-bike sales were supplied to estimate depreciation or uncertainty.

- **Age.** Start at 90% for a newly registered vehicle and retain 30% after the chosen 15-year window. The 60-point difference over 15 years gives 4 percentage points per year. Retention at ages 1, 3, 5 and 10 is therefore 86%, 78%, 70% and 50%. A declining-balance curve would front-load depreciation. Without transaction evidence for a curve or brand-specific rates, the linear schedule is easier to audit. Annual changes happen at the calendar boundary, even for December registrations.
- **Use.** The assumed 8,000 km allowance represents about 667 km per month. At 1 point per 2,000 km, another full allowance of excess riding costs 4% of the age-adjusted value. This keeps ordinary use inside age depreciation. Allowing a full first year means ages zero and one have the same allowance. Thereafter, the growing allowance can offset much of the annual loss. For a one-year-old Activa Base with 38,000 km, one owner, average condition and partial records, another year without riding changes the offer from ₹53,257 to ₹53,169. The ₹88 drop includes a smaller excess-distance penalty.
- **Extreme use.** Cap the odometer deduction at 15% so a self-reported reading alone cannot dominate the quote. At age five, 70,000 and 300,000 km both reach the cap. The engine cannot distinguish further wear. Flag this for inspection instead of implying extra precision.
- **Transfers, wear and records.** Each of the first two transfers carries the same 4-point weight as one annual age step, then the effect stops because transfers are a weak proxy for care. Worn condition costs twice the good-condition bonus because repairs can cost money while a clean appearance does not prove mechanical health. Records move the price by less than a transfer to limit overlap. Unknown records add uncertainty, not proof of neglect.
- **Dealer spread.** Assume the dealer keeps one tenth of resale for general selling costs, time in inventory and margin. Specific preparation costs belong to condition only. The fixed rate is transparent but ignores fixed costs on cheaper bikes.
- **Negotiation.** The 5% half-width is half the assumed dealer spread. It illustrates bargaining room, not a measured probability. The upper endpoint stops at the showroom reference because accessories, scarce inventory and other premiums are outside this model. On an ₹80,950 Activa at age zero, 8,000 km, one owner, good condition and documented service, the ₹78,028 resale estimate would otherwise yield ₹81,929 at the high end. The ceiling changes only that endpoint. Historical references may make the ceiling stale.
- **Calibration.** With dated Delhi transactions, separate dealer purchases from retail sales. Compare linear and declining-balance schedules on later held-out sales using median absolute rupee error by model and age. Check interval coverage before attaching any confidence interpretation.

## Five worked examples

Inputs and valuation year 2026 are assumed fixtures. All arithmetic outputs derive from the sourced B and assumed rules. Amounts are INR. Each cell shows signed impact → new subtotal. A dash in a range separates inclusive endpoints.

| Case | MMV | Year | km / E | Owners | Condition | Records |
|---|---|---:|---:|---:|---|---|
| A | Activa Base | 2026 | 0 / 8,000 | 1 | average | partial |
| B | SP125 Drum | 2022 | 42,000 / 32,000 | 2 | average | partial |
| C | CT 110X Base | 2021 | 40,000 / 40,000 | 1 | good | documented |
| D | Platina 110 Drum | 2011 | 300,000 / 120,000 | 10 | worn | unknown |
| E | Pulsar 150 SD | 2024 | 17,000 / 16,000 | 1 | average | partial |

| Case | B | Age | Distance | Owners | Condition | Records → S |
|---|---:|---:|---:|---:|---:|---:|
| A | 80,950 | −8,095 → 72,855 | 0 → 72,855 | 0 → 72,855 | 0 → 72,855 | 0 → 72,855 |
| B | 91,771 | −23,860 → 67,911 | −3,396 → 64,515 | −2,581 → 61,934 | 0 → 61,934 | 0 → 61,934 |
| C | 74,930 | −22,479 → 52,451 | 0 → 52,451 | 0 → 52,451 | +2,623 → 55,074 | +1,101 → 56,175 |
| D | 72,428 | −50,700 → 21,728 | −3,259 → 18,469 | −1,478 → 16,991 | −1,699 → 15,292 | −459 → 14,833 |
| E | 1,08,772 | −19,579 → 89,193 | −446 → 88,747 | 0 → 88,747 | 0 → 88,747 | 0 → 88,747 |

| Case | Dealer sells | Allowance → dealer buys | Half-width | Resale range |
|---|---:|---:|---:|---:|
| A | 72,855 | −7,286 → 65,569 | 3,643 | 69,212–76,498 |
| B | 61,934 | −6,193 → 55,741 | 3,097 | 58,837–65,031 |
| C | 56,175 | −5,618 → 50,557 | 2,809 | 53,366–58,984 |
| D | 14,833 | −1,483 → 13,350 | 742 | 14,091–15,575 |
| E | 88,747 | −8,875 → 79,872 | 4,437 | 84,310–93,184 |

A exercises half-up rounding. B's excess 10,000 km costs 5% of the age-adjusted amount. C shows both positive adjustments at exactly expected use. D hits both caps. E demonstrates a fractional 0.5% mileage deduction. Cases are synthetic and make no claim about historical trim availability.

## Expanded catalogue

These manufacturer links and Delhi ex-showroom INR amounts were checked on 2026-12-28. Product pages are snapshots. Launch announcements are historical. The original eight-model sample remains unchanged. Hero Plus names correspond to the manufacturer’s + symbol. TVS prices use the variant table. The Hunter and Classic rows use the Delhi starting figure in the page text, excluding the colour table labelled Chennai. The same illustrative depreciation rules apply across all makes, including premium motorcycles. This is not a sales ranking or a model-specific market calibration.

| Manufacturer source | Variants and reference prices | Basis |
|---|---|---|
| [Hero Splendor Plus](https://www.heromotocorp.com/en-in/motorcycles/splendor-plus-price-in-delhi-in-del.html) | Drum Brake OBD2B ₹78912 · i3S OBD2B ₹80045 | product |
| [Hero HF Deluxe](https://heromotocorp.com/en-in/motorcycles/hf-deluxe-price-in-delhi-in-del.html) | All Black OBD2B ₹59477 · Self Cast OBD2B ₹68792 | product |
| [Hero Glamour](https://heromotocorp.com/en-in/motorcycles/glamour-price-in-delhi-in-del.html) | Drum Brake OBD2B ₹85463 · Disc Brake OBD2B ₹89151 | product |
| [Hero Xtreme 125R](https://heromotocorp.com/en-in/motorcycles/xtreme-125r-price-in-delhi-in-del.html) | IBS OBD2B ₹91500 · ABS OBD2B ₹96700 | product |
| [Hero Destini 125](https://www.heromotocorp.com/en-in/scooters/new-destini-125-price-in-delhi-in-del.html) | VX ₹80138 · ZX ₹89497 · ZX+ ₹90019 | product |
| [Hero Passion Plus](https://heromotocorp.com/en-in/motorcycles/passion-plus-price-in-delhi-in-del.html) | Drum Brake OBD2B ₹81413 · Disc ₹85213 | product |
| [Hero Super Splendor XTEC 2.0](https://www.heromotocorp.com/en-in/motorcycles/super-splendor-xtec-2-0-price-in-delhi-in-del.html) | Drum ₹87500 · Disc ₹91000 | product |
| [TVS Jupiter 110](https://www.tvsmotor.com/tvs-jupiter/price-in-new-delhi) | Drum SXC ₹84925 · Disc SXC ₹87525 | product |
| [TVS Raider 125](https://www.tvsmotor.com/tvs-raider/price-in-new-delhi) | iGO ₹95350 · Split Seat ₹95350 | product |
| [TVS NTORQ 125](https://www.tvsmotor.com/tvs-ntorq/price-in-new-delhi) | Disc ₹84850 · Race Edition ₹90300 | product |
| [Suzuki Access 125](https://www.suzukimotorcycle.co.in/product-details/all-new-access-125-bluetooth-enabled/price-in-delhi) | Standard Drum ₹83086 · Special Edition Disc ₹89929 | product |
| [Suzuki Burgman Street](https://www.suzukimotorcycle.co.in/product-details/burgman-street-ex/price-in-delhi) | EX ₹114703 | product |
| [Suzuki Gixxer](https://www.suzukimotorcycle.co.in/product-details/gixxer-sf/price-in-delhi) | OBD-2B ₹137221 | product |
| [Suzuki Gixxer SF](https://www.suzukimotorcycle.co.in/product-details/gixxer-sf/price-in-delhi) | Special Edition OBD-2B ₹141190 | product |
| [Yamaha Fascino 125](https://www.yamaha-motor-india.com/news-yamaha_hybrid_scooter_range_launched_with_smarter_tech_and_striking_new_colours.html) | Fi Hybrid ₹80750 · S Fi Hybrid ₹95850 | launch |
| [Yamaha RayZR 125](https://www.yamaha-motor-india.com/news-yamaha_hybrid_scooter_range_launched_with_smarter_tech_and_striking_new_colours.html) | Fi Hybrid ₹79340 · Street Rally Fi Hybrid ₹92970 | launch |
| [Yamaha FZ-X](https://www.yamaha-motor-india.com/news-yamaha_launches_fz-x_hybrid_motorcycle_with_color_tft_meter_and_turn_by_turn_navigation.html) | Standard ₹129990 · Hybrid ₹149990 | launch |
| [Yamaha FZ-S](https://www.yamaha-motor-india.com/news-yamaha_launches_Indias_first_hybrid_motorcycle_in_the_150cc_category_2025_fz-s_fi_hybrid.html) | Fi Hybrid ₹144800 | launch |
| [Royal Enfield Hunter 350](https://www.royalenfield.com/in/en/motorcycles/hunter-350/prices-in-delhi/) | Base ₹137640 | product |
| [Royal Enfield Classic 350](https://www.royalenfield.com/in/en/motorcycles/classic-350/prices-in-delhi/) | Base ₹188934 | product |
| [Royal Enfield Bullet 350](https://www.royalenfield.com/content/dam/royal-enfield/india/our-world/news-and-media/news/product-launches/bullet-350-battalion-black-edition/press-release-battlion-black.pdf#page=1) | Battalion Black ₹174730 | launch |

## Sell now or wait

The requested horizon is one year. Default added distance comes from kmPerYear (assumed 8,000 km). It is independent of the model's standard wear allowance. Zero additional use is valid. Keep registration year, owners, condition, service history and new-bike reference price fixed.

Use today's existing quote. Call the same engine for next year first with the current odometer, then with the added kilometres. Attribute the change from today to the first future buying offer to age, including the updated mileage allowance. Attribute the remaining change to extra riding. The two signed differences add exactly to future offer minus today after engine rounding. Never reimplement depreciation or dealer margins. Skip both future evaluations outside the supported age or distance bounds.

## Pricing parity during migration

Freeze the JSON and expected results from Git revision `f39c3df` before replacing the data loader. Keep the existing source dates, proxy labels, bounds, default annual distance and rounding. Treat catalogue refreshes and rule changes as separate releases. None of the coefficients change in this migration.

For each new calculation the server captures the UTC year once and resolves the selected reference and active rule document together. Pass these values explicitly to the engine for today and every projection scenario. The version identifies the whole rule document, including validation bounds. Reject incompatible documents before activation. A change to calculation code requires a new rules version and regression review even when coefficients stay fixed.

Compare the entire legacy result against fixed expectations, excluding only new persistence metadata. Cover all seeded variants, the five examples above, age and odometer limits, distance penalty transitions, owner bands, condition and service choices, rounding ties, capped ranges and unavailable projections. Never generate expected values using the migrated implementation. Historical results come from saved snapshots and never get repriced on read.
