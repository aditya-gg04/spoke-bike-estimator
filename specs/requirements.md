# Used Bike Price Estimator

## Assignment traceability

Source: Software Engineering Internship Assessment, “Used Bike Price Estimator”. Each numbered item follows the source in order. Wrapped lines are joined and headings group the clauses they introduce. IDs are references, not quantities.

### Assignment and goal

1. **R01** Build a simple used-bike price estimator web app.
2. **R02** Accept bike details and return an estimated price with a clear breakdown.
3. **R03** Show how used two-wheeler factors become an explainable model in a usable UI.

### System support

4. **R04** Provide a pricing engine producing buying and selling prices.
5. **R05** Make, model, variant, registration year, kilometres driven, owner count and any additional pricing fields must affect the calculation.
6. **R06** Derive bike age and account for it, total distance and ownership in the model.
7. **R07** Additional factors are optional. Justify each inclusion.

### Expectations

8. **R08** Explain what drives used-bike prices.
9. **R09** Keep code readable and the frontend usable.
10. **R10** Show how the model reaches its result.
11. **R11** Validate inputs and handle edge cases.
12. **R12** Document assumptions and trade-offs.
13. **R13** Define a clear API contract.
14. **R14** Prioritize reasoning and execution quality over feature count.

### Deliverables for the eventual submission

15. **R15** Supply the source code.
16. **R16** Provide the deployment URL and test credentials.
17. **R17** Explain setup and execution.
18. **R18** Summarize the starter factors, additions and pricing logic.
19. **R19** Include assumptions and trade-offs with the submission.

## Additional acceptance criteria from the requester

20. **R20** Use Next.js, strict TypeScript, Neon PostgreSQL and Vercel. Retain JSON as seed data. R49 supersedes the original JSON-only storage constraint.
21. **R21** Keep pricing pure and independent of the UI and API. Put all factor settings in a single configuration document per version.
22. **R22** Validate on the server. Use consistent errors and appropriate HTTP statuses.
23. **R23** Show signed INR effects and reconciling totals for each price, plus a range.
24. **R24** Test the five worked examples, boundaries and invalid inputs.
25. **R25** Support mobile use, loading and recoverable errors.
26. **R26** Put R16–R19 and limitations in the README.
27. **R27** Prefer simple code and minimal dependencies. Link sources or label assumptions. Report only checks actually run.
28. **R28** Stop at these specifications until approved.

## Decisions and validation

29. **R29** R42 expands the original sample to seven makes. The current catalogue contains 29 models with 1–3 variants each. Use Delhi manufacturer ex-showroom snapshots. Store amount, URL, check date and provenance per variant. Explicitly flag assumptions and discontinued-model proxies. No runtime manufacturer requests.
30. **R30** Use dealer buy and resale perspectives, condition and service history. Require shared demo login for the estimator and estimate API.
31. **R31** Per user decision accept ages 0–15 inclusive. The server supplies the UTC calendar year. Explain that older bikes need individual inspection because the depreciation schedule ends there. This is a modelling limit, not a legal rule.
32. **R32** Assumed demo limits are 0–300,000 whole km and 1–10 owners including the present owner. These broad limits catch likely entry errors. Never silently clamp. Accept zero km, even for an old bike, with a reminder to confirm the odometer. Confirm unusually high use via a nonblocking warning when the mileage penalty reaches its cap.
33. **R33** Require exactly the fields in [design](design.md). Reject nulls, missing keys, extra keys, non-integers, numeric strings, unknown categories and mismatched MMV. Reject future years. Clear dependent selections when a parent changes. Never substitute an unknown variant.
34. **R34** Distinguish missing service input from an explicit unknown history. Exclude non-running or major-damage bikes with an inspection message. Keep field values on recoverable failures and clear stale results on edit.
35. **R35** Treat MMV as a replacement equivalent. Clearly disclose that year determines age only and historical trim availability is not validated. For a known discontinued trim require a reviewed current equivalent with an explanation or decline the estimate.

## Guided estimator extension

36. **R36** Offer a guided conversation and a quick form sharing the same answers. Ask one question at a time, allow corrections, preserve zero km and clear invalid dependent answers.
37. **R37** Let a reviewer pin a quote and compare both dealer prices and changed inputs with another server estimate. Keep the pin in page memory only.
38. **R38** Preserve the pricing formula, sign-in, validation and recovery behaviour. Explain how to try the comparison in the README.

39. **R39** Adapt guided choices to catalogue size. Confirm a single option, show buttons for 2–5 and search automatically from 6 onward. For 16 or more, limit visible suggestions and let users browse all. These thresholds are UI assumptions. Ignore spaces, punctuation and case. Support keyboard navigation and never accept unlisted input.
40. **R40** Collapse earlier answers during entry, keep edits accessible and show the complete review before submission.

41. **R41** Present entry and results in a single centered column. Group both dealer prices above the calculation, keep edits and comparison available, and avoid uneven side-by-side panels.

42. **R42** Extend the original sample with Hero, TVS, Yamaha, Suzuki and Royal Enfield. Require manufacturer Delhi ex-showroom sources, label launch prices and test automatic search at both make and model level.

## Sell now or wait

43. **R43** Compare today's dealer buying offer with a one-year projection. Use the same engine and the configured annual kilometres as an editable default. Show both offers, the signed change and why it changed.
44. **R44** Label the projection as assuming unchanged condition, owners, service history and new-bike prices. Do not project beyond age 15 or the existing odometer limit. Keep today's estimate available.
45. **R45** Preserve all existing estimate amounts, steps, warnings and pinned comparisons. Test unchanged quotes, projected limits, editable distance and exact reconciliation.

## Submission refinements

46. **R46** Limit the upper negotiation endpoint to the reference price. Preserve the central estimates, lower bound and projection. Test factor ordering, age and mileage interactions, extreme usage and configuration errors.
47. **R47** Put the source, limitations and calculation ahead of optional tools. Summarize the submitted inputs and explain the projection in everyday language.
48. **R48** Separate guided and quick entry from state management. Align the documentation, show a reproducible example and verify the final package.

## Neon persistence

Approved scope. Existing requirements continue except for the storage changes to R20 and R21.

49. **R49** Migrate an empty PostgreSQL database and seed the complete catalogue and initial pricing rules from the existing JSON. Repeat runs must preserve existing data and active settings.
50. **R50** Use pooled Neon connections for runtime reads and writes. Validate catalogue and config before use. Make rule versions immutable and allow atomic activation and rollback.
51. **R51** Inject rules into validation, pricing and projection. Preserve baseline results exactly for identical inputs, reference, rules and UTC year. No database, clock or file access inside the engine.
52. **R52** Save each explicit estimate or comparison once per submission, including its inputs, source, pricing version and full result. Retried and concurrent requests must be safe. Projection edits and pins do not save.
53. **R53** Provide authenticated, indexed, newest-first paginated history and read-only details. Isolate demo sessions. Retain the original calculation across catalogue and rule changes.
54. **R54** Handle database failures without fabricated results, leaked internals or lost drafts. Make retries safe even if the write outcome is unknown.
55. **R55** Test migrations, parity, concurrency, history isolation, pagination, failures and recovery against disposable PostgreSQL. Document deployment and operational limits. Exclude Redis, queues and microservices.

## Side-by-side comparison

56. **R56** Keep the first estimate pinned while the user edits a copy or starts another bike. Show both results in equal columns, with signed offer and resale differences (B minus A).
57. **R57** Align vehicle details, prices, assumptions, sources, adjustments and one-year projections. Highlight changed values and offer a differences-only view. Handle ties and unavailable projections explicitly.
58. **R58** Let users edit, replace or remove either side. Allow two saved estimates from the same session to be compared without saving duplicates. Keep the original saved estimates unchanged.
59. **R59** Keep both offers visible together on mobile. Support keyboard controls and expandable details. Keep comparison state in memory and leave pricing, API and database behaviour unchanged.
