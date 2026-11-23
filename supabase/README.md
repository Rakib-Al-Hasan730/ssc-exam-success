# Supabase production migrations and first admin

The live project was inspected on 2026-11-23. Its database currently has one recorded migration version (`20261122203941`) while the application schema already contains the later tables/functions. This is migration-history drift: do not replay the old `drizzle/migrations` files against production.

## Security migrations added for review

1. `20261123120000_critical_exam_security.sql` — prevents first-signup admin escalation, narrows grants, restricts role checks, protects live-exam answer feedback, enforces server-side late-submission handling, and secures profile updates.
2. `20261123121000_freeze_published_exam_content.sql` — locks live-exam papers, answer keys, and core exam settings while a published exam is active or an attempt remains unfinished.
3. `20261123122000_restore_admin_cq_grading_policy.sql` — restores the missing admin UPDATE policy required for CQ grading.
4. `20261123124000_restrict_cq_storage_uploads.sql` — enforces the same 10 MB and JPG/PNG/WEBP/PDF limits at the Storage service.
5. `20261123130000_live_exam_answer_autosave.sql` — stores live answers on the server, restores them on resume, returns authoritative server time/deadline, validates submitted question IDs/options, and makes submission retries idempotent.
6. `20261123131000_student_query_indexes.sql` — adds indexes for student history, CQ submissions, and exam lookups.
7. `20261123132000_optimize_rls_policies.sql` — wraps auth lookups for query planning and separates admin write policies from authenticated read policies.

Each has a matching SQL rollback under `supabase/rollback/`. The critical security migration is intentionally forward-only; its rollback file explains why restoring the previous insecure behavior is unsafe. The autosave rollback drops the new draft-answer column and therefore discards any in-progress drafts saved after that migration; do not run it while exams are active.

## Apply safely

- Take and verify a production backup first.
- Review the current schema and confirm the target project is `oavycugzgvlojpxikubz`.
- Apply all seven migrations in timestamp order using your normal Supabase migration workflow.
- Do not apply the old `drizzle/migrations/0000_...` through `0007_...` files to this already-populated database.
- After applying, re-check RLS, policies, function privileges and Supabase Security/Performance Advisors.

These files have been committed to GitHub but have **not** been applied to the live database. The live exam UI now expects migration 20261123130000 to be applied before autosave/resume is available. Do not deploy the UI to production ahead of the matching database migration.

## First administrator

The live project currently has zero Auth users and zero role rows. New registrations will receive only the student role. There is intentionally no automatic first-user administrator promotion.

1. Configure a real SMS provider and require phone confirmation in Supabase Auth.
2. Register the intended administrator using the app and complete SMS verification.
3. Open `supabase/bootstrap/20261123123000_first_admin.sql`, replace the placeholder with that verified account's normalized `+8801XXXXXXXXX` number, and run it once in the Supabase SQL Editor.
4. Confirm that the account has both `student` and `admin` roles, and that a newly registered student receives only `student`.

The matching rollback script removes only the admin role from that verified phone account. Never use an unverified phone number for administrator bootstrap.
