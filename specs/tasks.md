# Implementation checklist

Ordered by dependency. Tasks 1–20 complete. See the README for the demo and catalogue caveats, and the design notes for browser checks. Requirement links point to the relevant section of the [numbered brief](requirements.md). Acceptance checks describe future evidence.

1. **Obtain approval** · [R28](requirements.md#additional-acceptance-criteria-from-the-requester)  
   Done when the user approves the specs. Do not begin implementation before then.
2. **Create the project skeleton** · [R01–R03](requirements.md#assignment-and-goal), [R09, R14](requirements.md#expectations), [R20, R27](requirements.md#additional-acceptance-criteria-from-the-requester)  
   Done when the strict Next.js project builds locally, type checking passes and the README lists only necessary dependencies.
3. **Verify and record catalogue entries** · [R05](requirements.md#system-support), [R29, R35](requirements.md#decisions-and-validation)  
   Done when each [catalogue row](pricing.md#reference-catalogue) has been rechecked, stored per variant with metadata and any stale or assumed value disclosed. Check discontinued equivalents individually. Reject unknown trims. Confirm no runtime price requests.
4. **Define and validate config** · [R06–R07](requirements.md#system-support), [R21](requirements.md#additional-acceptance-criteria-from-the-requester), [R31–R34](requirements.md#decisions-and-validation)  
   Done when all tunable rules live in pricing.json and tests reject duplicate catalogue IDs, missing sources for sourced amounts, malformed bounds and inconsistent proxy metadata.
5. **Capture expected results** · [R08, R10](requirements.md#expectations), [R23–R24](requirements.md#additional-acceptance-criteria-from-the-requester)  
   Done when all [worked examples](pricing.md#five-worked-examples) have independent expected steps, both prices and range endpoints. Freeze the year and reference amounts so catalogue refreshes cannot silently change these fixtures.
6. **Implement the pure calculation** · [R04–R07](requirements.md#system-support), [R21, R23–R24](requirements.md#additional-acceptance-criteria-from-the-requester)  
   Done when fixtures pass, repeated inputs give identical results without mutation, and every signed sum reconciles. Test both sides of expected km and the cap, ownership tiers, all category values and rounding ties. Verify extra distance never raises price at fixed age. Check positive buy below sale and sale inside range.
7. **Implement server validation** · [R11](requirements.md#expectations), [R31–R35](requirements.md#decisions-and-validation)  
   Done when tests cover each inclusive endpoint and immediately outside it, UTC year rollover, null, arrays, omitted and extra fields, decimal and string numbers, mismatched MMV, unsupported condition, unknown history and odometer warnings.
8. **Build demo access** · [R16](requirements.md#deliverables-for-the-eventual-submission), [R30](requirements.md#decisions-and-validation)  
   Done when correct credentials open the page, anonymous visitors redirect and tests reject bad credentials, expired or altered cookies and missing secrets. Verify logout and cookie flags.
9. **Expose the estimate endpoint** · [R13](requirements.md#expectations), [R22](requirements.md#additional-acceptance-criteria-from-the-requester), [R30](requirements.md#decisions-and-validation)  
   Done when direct HTTP tests exercise every applicable [status and envelope](design.md#failures), including unauthenticated estimates, forged price fields and unexpected server errors. Compare a successful response with a fixture.
10. **Build the form** · [R01–R03](requirements.md#assignment-and-goal), [R09](requirements.md#expectations), [R25](requirements.md#additional-acceptance-criteria-from-the-requester), [R33–R34](requirements.md#decisions-and-validation)  
    Done when keyboard and mobile checks confirm selector resets, loading feedback, duplicate prevention, inline errors, network retry, session expiry handling and stale-result clearing.
11. **Render and audit the breakdown** · [R02–R03](requirements.md#assignment-and-goal), [R10](requirements.md#expectations), [R23, R25](requirements.md#additional-acceptance-criteria-from-the-requester)  
    Done when a narrow phone viewport shows source, warnings, both dealer prices, range, zero and signed impacts and running totals without horizontal scrolling. Compare the rendered values with the fixtures.
12. **Document and verify locally** · [R08–R14](requirements.md#expectations), [R15, R17–R19](requirements.md#deliverables-for-the-eventual-submission), [R26–R27](requirements.md#additional-acceptance-criteria-from-the-requester)  
    Done when a clean checkout follows the README through setup, environment configuration, run, tests, lint, type check and production build. Record actual outcomes. Include pricing rationale, a worked calculation, sources, assumptions, trade-offs and limitations.
13. **Deploy and verify the submission** · [R15–R19](requirements.md#deliverables-for-the-eventual-submission), [R20, R26–R27](requirements.md#additional-acceptance-criteria-from-the-requester)  
    Done when Vercel has the server settings, the README contains the real URL and demo credentials, and a fresh browser session verifies login, estimate, invalid input, logout and protected API denial on the live deployment. Ensure the submitted source contains no signing secret.

14. **Guided entry** · [R36, R38](requirements.md#guided-estimator-extension)
    Done when edits, zero km, excluded condition, switching modes and dependent selection resets pass checks.
15. **Compare estimates** · [R37–R38](requirements.md#guided-estimator-extension)
    Done when changing an answer shows both price differences, reset clears the comparison and the README walkthrough reproduces it.

16. **Catalogue growth** · [R39–R40](requirements.md#guided-estimator-extension)
    Done when threshold, search, no-match, keyboard, mobile layout and editing checks pass on the real catalogue and a larger test set.

17. **Expand the catalogue** · [R42](requirements.md#guided-estimator-extension)
    Done when the new variants have linked prices, mismatched sources fail validation and the guided flow produces quotes across all seven makes.

18. **Projection arithmetic** · [R43–R45](requirements.md#sell-now-or-wait)
    Done when existing examples pass unchanged and tests verify boundary handling, zero use, defaults, extra mileage and signed changes.
19. **Server and results** · [R43–R45](requirements.md#sell-now-or-wait)
    Done when the API validates annualKm, the results disclose assumptions, edits refresh the projection only and unsupported projections show no future offer.

20. **Submission review** · [R46–R48](requirements.md#submission-refinements)
    Done when the cap and factor properties pass, warnings and calculations precede scenarios, both entry modes preserve answers, and the README example matches the tested release.

## Neon persistence

Tasks 1–20 describe the pre-migration release. Tasks 21–28 were implemented and checked locally. Task 29 still requires isolated Neon verification. Use the [storage and API design](design.md#neon-persistence) and [parity plan](pricing.md#pricing-parity-during-migration).

21. **Approve scope** · [R49–R55](requirements.md#neon-persistence)
    Done when the user approves session visibility, cleanup, save triggers and migration design.

22. **Freeze baseline** · [R51](requirements.md#neon-persistence)
    Done when deterministic fixtures from f39c3df cover the parity matrix and pass against that release before any loader changes.

23. **Migrate disposable PostgreSQL** · [R49–R50](requirements.md#neon-persistence)
    Done when fresh and repeat migrations pass, checksum drift fails and an injected failure rolls back both schema and ledger entry.

24. **Seed and publish** · [R49–R51](requirements.md#neon-persistence)
    Done when every source field and rule matches JSON, bad seeds leave no partial data, activation and rollback are atomic and rerunning seed preserves newer settings.

25. **Connect and inject rules** · [R50–R51, R54](requirements.md#neon-persistence)
    Done when pooled reads supply catalogue and bounds, the pure engine passes all frozen cases, alternate rules affect both scenarios and timeouts release clients. Run parity tests before changing submission flows.

26. **Save safely** · [R52–R54](requirements.md#neon-persistence)
    Done when parallel identical submissions produce a single row, changed payloads conflict, invalid input writes nothing and a lost response can be replayed after a rule change or variant retirement.

27. **Protect and page history** · [R53–R55](requirements.md#neon-persistence)
    Done when tests cover tied timestamps, concurrent inserts, empty and final pages, bad cursors, cross-session IDs, expiry, cleanup and unchanged snapshots after price edits. Inspect query plans with representative data.

28. **Integrate both entry modes** · [R52–R54](requirements.md#neon-persistence)
    Done when mobile checks show explicit saves, unsaved projection edits, private history after refresh and safe retries during simulated outages without lost answers or duplicates.

29. **Verify rollout** · [R49–R55](requirements.md#neon-persistence)
    Done when the README covers local setup, pooled and direct secrets, migration, seed, retention, rollback and infrastructure trade-offs. Record test, type, lint, build and isolated Neon smoke results, including recovery after disconnection. Flag any unrun checks.

### Local verification record

- Before API and UI changes, 57 saved baseline cases spanning all 46 variants matched against seeded PostgreSQL, including complete reference data, warnings and projections.
- Final runs passed 28 unit tests, 5 PostgreSQL integration tests, 2 HTTP suites, lint, strict TypeScript and the production build. PostgreSQL 19 ran locally. The HTTP and browser checks used the restricted role documented in [database setup](../docs/postgres.md).
- Browser checks at 375 and 1098 CSS pixels covered guided and quick entry, comparisons, opening and closing history, and a dropped response after commit followed by retry. Stopping PostgreSQL produced 503 responses on save and history plus a catalogue reload prompt. Restarting allowed creation and replay.
- Still pending for task 29: isolated Neon connection, pooled runtime and recovery checks. No hosted environment was migrated or deployed.

## Side-by-side comparison

30. **Compare pinned estimates** · [R56–R57](requirements.md#side-by-side-comparison)
    Done when both prices align, differences have the correct sign and identical inputs, changed factors and unavailable projections are covered.
31. **Manage both sides** · [R58](requirements.md#side-by-side-comparison)
    Done when either estimate can be edited, replaced or removed, and comparing saved results makes no new writes.
32. **Review screens** · [R59](requirements.md#side-by-side-comparison)
    Check mobile and desktop layouts and keyboard controls. Show screenshots for approval before merging or deploying.

### Comparison review checks

- In Quick form, pin the README example. Compare it to a 2026 Honda Activa Base with 8,000 km, one owner, average condition and partial records. With the baseline rules and 2026 valuation year, B's offer is ₹9,828 higher. Select the saved results in reverse order and verify that B's offer is ₹9,828 lower, with no new saves.
- In Guided chat, pin the Activa and change only the condition to good. The offer rises by ₹3,279. Toggle Differences only with Space and expand the calculation with Enter.
- Edit A to reach the age limit, replace B with matching details and check the tie. Remove either side and check that the other result remains.
- [Desktop comparison](../docs/comparison/desktop.png) · [Mobile comparison](../docs/comparison/mobile.png) · [Differences only](../docs/comparison/guided375.png) · [History](../docs/comparison/history.png)
