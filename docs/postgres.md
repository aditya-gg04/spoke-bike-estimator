# PostgreSQL setup and release checks

Use separate development, test, preview and production databases. Keep passwords and full connection strings out of Git, screenshots and logs.

## Connections

After migration, grant the application role only the permissions below. Replace `spoke_app` with an existing non-owner login without inherited administrative privileges. Run the SQL as the table owner in the application database.

```sql
GRANT USAGE ON SCHEMA public TO spoke_app;
GRANT SELECT ON catalogue, pricing_configs, pricing_state, estimates TO spoke_app;
GRANT INSERT ON estimates TO spoke_app;
```

- `DATABASE_URL` is the only database credential needed by the running app. Use Neon's pooled host and the application role. On local PostgreSQL use a normal local URL such as `postgresql://spoke_app@localhost/spoke_dev` with your local authentication settings.
- `DATABASE_URL_UNPOOLED` is the owner's direct URL for the admin commands. Use the same database and branch. Keep this credential off the deployed app.
- `TEST_DATABASE_URL` is a direct connection to a disposable database with permission to create schemas. The integration suite creates and removes a randomly named schema. It runs migration and failure scenarios. Never point this at production.

The assumed starting limits per warm instance are four connections, five seconds for acquisition and each SQL statement, and ten seconds idle. Check aggregate usage and cold starts before adjusting them. The app uses transaction-local settings compatible with [Neon pooling](https://neon.com/docs/connect/connection-pooling).

## Change pricing safely

Keep the original JSON files unchanged. Seeding records their digest and never reactivates old settings. Add a new numbered SQL migration for reviewed catalogue corrections, keeping variant IDs stable. Preserve source and proxy information. Retire a variant by setting its active flag to false.

1. Copy `data/pricing.json` to a separate file and review the proposed changes. Test them on an isolated branch.
2. Run `npm run db -- publish trial ./trial.json` to insert and activate a validated version atomically. Choose a unique version label for each release. Publish a new version when changing the calculation code as well.
3. Run `npm run db -- activate f39c3df` to select the original rules again. This changes future calculations only. To roll back code, redeploy the matching previous build. Leave the additive tables in place.

## History and recovery

The demo session lasts one hour by assumption. Signing out clears the cookie. A copied signed cookie remains usable until expiry. Run `npm run db -- cleanup` before each demo cycle to remove snapshots older than one hour. Cleanup is manual. Use sample data only.

A retry after a timeout reuses the same request key while the unchanged form is mounted. If you reload after an uncertain save, check History before submitting again. Editing the form or starting a new submission creates a new key. A saved snapshot includes the original projection. Later distance previews are temporary.

## Before release

Run lint, typecheck, unit tests, database tests and the production build. Migrate and seed an isolated Neon branch before starting the preview. Run `npm run test:http` against that preview with `TEST_URL` set to its origin and the matching demo credentials. The HTTP fixtures assume the baseline catalogue and rules. Check both entry modes, history after refresh, and retry after a temporary disconnect. Apply migrations and initial seed to production before deploying. Set the runtime URL and demo settings in Vercel, then smoke-test the deployment.

For query plans, inspect the scoped history query with EXPLAIN on representative data. The integration test checks the history index on synthetic rows. For the conditions that would justify Redis, a queue or separate services, see [infrastructure trade-offs](../specs/design.md#when-to-revisit-infrastructure).
