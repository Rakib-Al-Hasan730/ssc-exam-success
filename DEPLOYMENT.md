# Deployment and launch checklist

## Current deployment target

- The production build already uses Nitro's `cloudflare-module` preset.
- Nitro generates the Cloudflare Worker configuration as part of `bun run build`; a separate Cloudflare Vite adapter or hand-written `wrangler.jsonc` is not required for this project.
- The app uses a custom Worker-compatible SSR entry at `src/server.ts`.
- The Cloudflare setup below creates a separate Worker named `rakibs-education-staging`. It does not change the existing Vercel production domain or DNS.

## Cloudflare staging

Run these commands from the repository root on a computer with Bun installed:

```bash
bun install --frozen-lockfile
bunx wrangler@4 login
bun run dry-run:cloudflare
bun run preview:cloudflare
bun run deploy:cloudflare:staging
```

- `dry-run:cloudflare` builds the app and asks Wrangler to validate the deployment without publishing it.
- `preview:cloudflare` runs the built Worker locally in the Workers runtime.
- `deploy:cloudflare:staging` publishes only the staging Worker to its `workers.dev` address. It does not attach the production domain.
- Confirm the actual Worker URL and test it before considering any production cutover.

## Required environment configuration

Set the public build-time variables in the Cloudflare build environment before building:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID` if required by the app build

Set these as Worker runtime variables/secrets in Cloudflare:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (secret; server-only)
- `GEMINI_API_KEY` (secret; server-only, for admin AI evaluation)
- `LOVABLE_CRON_SECRET` (secret, if scheduled/cron endpoints are used)
- `LOVABLE_CRON_SECRET_PREVIOUS` (optional previous cron secret during rotation)

Never put service-role keys, Gemini keys, or cron secrets in a `VITE_*` variable or commit real values to Git. Do not add `LOVABLE_DB_MIGRATION_URL` to the Worker; it is for controlled database migration tooling, not app runtime.

The frontend publishable key is public by design, but it must still match the Supabase project. The server-only service-role key must remain private.

## Supabase staging checks

After the staging Worker URL exists:

1. Add the staging URL to Supabase Auth's allowed redirect URLs.
2. Verify the phone OTP provider, SMS delivery, phone confirmation, and site URL settings.
3. Use dedicated test accounts; do not run real student exams during staging.
4. Verify HTTPS, direct route refreshes, login/logout, phone OTP, uploads, exam start/resume/submit, results, and admin-only AI evaluation.
5. Check Worker logs for missing environment variables or runtime compatibility errors.

Do not run production database migrations merely to test the hosting provider. Apply numbered `supabase/migrations/` files only after a verified backup and a separate database review.

## Production release

- Keep `rakibeducation.vercel.app` unchanged until the staging Worker passes the full test checklist.
- Take a fresh database backup and confirm restore/PITR availability.
- Confirm migrations have been applied and verify policies, grants, functions, triggers, storage limits, and advisors.
- Create the first administrator only after phone verification using `supabase/bootstrap/20261123123000_first_admin.sql`.
- Configure production environment variables, custom domain, HTTPS, Supabase Auth redirect allowlist, and allowed origins only after staging approval.
- Promote the same tested commit; do not rebuild from a different commit for production.
- Run a supervised dry run with an admin and at least two test students before announcing the portal.
- Keep a rollback/redeploy commit ready. Database rollback scripts are in `supabase/rollback/`; review each one because some security/data migrations are intentionally forward-only.
- Monitor hosting logs, Supabase database/auth/storage usage, failed logins, upload errors, and exam submission errors during launch.

## Known launch blockers

- Production database migrations are committed but have not been confirmed as applied.
- Supabase SMS provider/OTP settings and redirect URLs still need dashboard verification.
- No Cloudflare account has been authenticated from this deployment environment, so no Worker has been published yet.
- No real-device, multi-student, network-drop, or load test has been performed.
