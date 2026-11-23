# Deployment and launch checklist

## Current repository facts

- The production build currently emits a Nitro `cloudflare-module` preset.
- No production deployment workflow, Worker configuration, custom domain, or live public app URL was found during the repository review.
- The app depends on Supabase Auth and the Supabase Data API.
- Do not assume a successful GitHub build means the site is deployed.

## Staging first

1. Choose the hosting provider and configure the runtime to match the Cloudflare module build output, or deliberately change the Nitro preset for the chosen host.
2. Add the required public build variables in the host's secret/environment settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_SUPABASE_PROJECT_ID` if required by the application build
3. Keep service-role keys and other server-only secrets out of all `VITE_*` variables and out of Git.
4. Configure the staging Supabase Auth phone provider, SMS delivery, phone confirmation, allowed redirect URLs, and site URL.
5. Apply the numbered `supabase/migrations/` files in order only after a verified backup and staging review.
6. Run every step in `TESTING.md` using test accounts.
7. Verify HTTPS, browser refresh/deep links, login/logout, phone OTP, uploads, exam start/resume/submit, and results.

## Production release

- Take a fresh database backup and confirm restore/PITR availability.
- Confirm migrations have been applied and verify policies, grants, functions, triggers, storage limits, and advisors.
- Create the first administrator only after phone verification using `supabase/bootstrap/20261123123000_first_admin.sql`.
- Set production environment variables in the hosting provider, not in source control.
- Configure the production domain, HTTPS, Supabase Auth redirect allowlist, and allowed origins.
- Deploy a staging build first, then promote the same tested commit to production.
- Run a small supervised dry run with an admin and at least two test students before announcing the portal.
- Keep a rollback/redeploy commit ready. Database rollback scripts are in `supabase/rollback/`; review each one because some security/data migrations are intentionally forward-only.
- Monitor hosting logs, Supabase database/auth/storage usage, failed logins, upload errors, and exam submission errors during launch.

## Launch blockers to close

- Production database migrations are committed but not yet applied.
- Supabase SMS provider/OTP settings and redirect URLs have not been verified through the dashboard.
- No production hosting target/domain was identified.
- No real-device, multi-student, network-drop, or load test has been performed.
