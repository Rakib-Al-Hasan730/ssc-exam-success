# Testing guide

## Automated checks

The GitHub Actions workflow runs, in order:

1. `bun install --frozen-lockfile`
2. `bun run build` (also regenerates the TanStack route tree)
3. `bun run typecheck`
4. `bun run lint` (ESLint rules; legacy Prettier formatting is not enforced)
5. `bun run test`

The current unit tests cover Bangladesh phone normalization and app route matching. They do not connect to production Supabase or create real users.

## Local checks

From the project directory:

```bash
bun install --frozen-lockfile
bun run build
bun run typecheck
bun run lint
bun run test
bun run dev
```

## Supabase staging smoke test

Use a separate staging Supabase project with test-only data. Never run these checks against real student accounts.

- Register Student A and Student B with verified test phone numbers.
- Confirm both accounts receive only the `student` role.
- Bootstrap one verified test admin using the reviewed first-admin script.
- Confirm Student A cannot open the admin route or modify role rows.
- Confirm Student A cannot read Student B's profile, attempts, CQ submissions, or private files.
- Confirm neither student can read `mcq_answers` directly.
- Create and publish a small live exam.
- Start it as Student A, answer several questions, wait for autosave, refresh, and confirm answers return.
- Disconnect the network, change an answer, refresh while offline, reconnect, and confirm the saved answer is restored/synced.
- Change the device clock; confirm the displayed deadline is based on server time and the score is decided by Postgres time.
- Try a second submission; it must return the same completed attempt/result rather than create another result.
- Try to edit a published exam's question, answer key, paper, and settings while an attempt is active; each change must be rejected.
- Upload allowed CQ files; verify files over 10 MB and unsupported MIME types are rejected by Storage.
- Force a CQ submission metadata insert failure and verify uploaded files are cleaned up.

## Before a real exam

Test on at least one low-end Android phone and one desktop browser. Use a separate student account per device. Record the exact exam ID, attempt IDs, browser, network conditions, and expected/actual results. Do not use real student data in automated tests.


## UDVASH CQ student workflow regression tests

The unit suite includes focused tests for final-submit content validation: previously saved typed answers, newly typed answers, attachments persisted during an earlier Draft session, newly selected attachments, truly empty submissions, and attachment isolation between different submissions. The student page also labels each ক/খ/গ/ঘ answer textarea for assistive technology. Successfully uploaded files are removed from the pending client-side queue after their metadata is saved, so retrying after a later upload failure does not upload the same successful file again.

These are pure unit tests; they do not replace authenticated browser tests or real Supabase Storage API upload/download/delete verification.


## UDVASH CQ attachment deletion and MCQ Booster

The deletion sequence is mandatory: remove the object through the authenticated Supabase Storage API first; only after success delete the matching routine_cq_submission_files metadata row. If Storage fails, keep metadata unchanged. If metadata cleanup fails, report partial cleanup and retry metadata only.

Branch-only migration 20261126130000_harden_routine_cq_file_deletion.sql consolidates routine DELETE policies. Students may delete an answer object only under their own Draft/returned submission path (including an object whose metadata insert failed); Admins may delete objects only in the two private routine buckets. Both Students and Admins may delete a metadata row only after the matching Storage object is absent from storage.objects, enforcing Storage API removal first. Metadata ownership remains Admin-or-owner-of-Draft/returned. The migration is not applied to Production. Eight pgTAP policy-shape assertions are in supabase/tests/database/udvash_cq_file_delete_policy.test.sql; they still require execution on an isolated database.

Unit tests cover safe deletion ordering/failure handling and MCQ Booster paper order, missing linked questions, empty papers and Stage 2-only timing. Stage 2 receives the configured 45-minute timer.

Phone-focused source changes use 44px minimum touch targets for Student CQ upload/delete, Admin Routine actions, MCQ options and submit controls. The Student CQ sticky action bar is full-width on narrow screens and includes safe-area padding.

## Isolated browser / Storage API test environment

Supabase Local Development is the no-hosting-cost option: it includes local Postgres, Auth and Storage, but requires the Supabase CLI plus a Docker-compatible runtime. Neither Docker nor a working Supabase CLI is available in the current execution environment. The connected Supabase project is Production; no new Supabase project or branch was created.

The current migration folder does not bootstrap all pre-existing application schema dependencies used by the UDVASH migrations (app role/profile/question schema and authorization helpers). A clean local db reset therefore cannot yet reproduce the connected schema. A reviewed, scrubbed baseline schema or separately provisioned isolated database is required before real authenticated browser/Storage API E2E.

The GitHub repository is private. Hosted runners use the account's included Actions compute and may be billable beyond that allowance; remaining quota is not visible through the connected read-only tools. Do not start an extra long-running E2E workflow until a no-charge allowance is confirmed. No paid Vercel Sandbox or Supabase project/branch is used.

## Phone/accessibility release checklist

Test at 320, 360, 375, 390, 412 and 430 CSS px in light and dark themes:
- [ ] Routine filters/cards wrap without horizontal overflow.
- [ ] Bengali CQ prompts and long answers wrap; keyboard/focus does not hide the active field.
- [ ] Android file picker, invalid MIME/10MB rejection and long file names work.
- [ ] Students can remove only own Draft/returned files; submitted/graded and other users' files are denied.
- [ ] Sticky Draft/Final buttons stay above safe area and do not cover answers.
- [ ] Admin filters, schedule edit/publish, import, MCQ linking, file review/delete and grading work by touch.
- [ ] MCQ Booster timer/options/submit/result work; key controls are at least 44px high.
- [ ] All fields and delete/upload controls have accessible names and visible focus.
- [ ] Existing Practice, Live Exams, Results, CQ pages, login and navigation regressions pass.

These are pending release checks, not claims of completed browser/device QA.


## Latest phone-first and storage-policy review (2026-11-26)

- The CQ Draft/Final Submit sticky bar now sits above the fixed mobile bottom navigation using its height plus the safe-area inset. Desktop retains the previous compact sticky position.
- CQ answer textarea accessible names include question number and part letter. Long CQ/MCQ prompts, Admin student IDs and typed answers have safe wrapping.
- If object upload succeeds but metadata insertion fails, the client attempts Storage API cleanup and surfaces cleanup failure rather than silently hiding a possible orphan.
- Student Storage DELETE checks the first path segment against auth.uid() and the second against an owned Draft/returned submission. It does not require metadata, so it can clean an untracked partial upload.
- Metadata DELETE requires the matching Storage object to be absent from storage.objects before either Admin or Student can remove the metadata row. Student metadata deletion remains restricted to their own Draft/returned submission.
- The latest branch CI run 45808334131 passed install, build/route generation, TypeScript, lint and unit tests. The pgTAP test file was not executed because no isolated Supabase database was available.
- Supabase Local Development remains the preferred no-hosting-cost candidate but needs Docker and a complete, scrubbed baseline schema. The connected Supabase organization is Free; a hosted Supabase development branch was quoted at $0.01344/hour and was not created. GitHub Actions remaining included minutes could not be verified. No Vercel Sandbox was used and no Preview deployment was found for the latest branch commit.


## Isolated UDVASH integration verification

The feature branch adds a dedicated GitHub Actions workflow that assembles a synthetic local Supabase project. It does not link to or contact Production and uses only synthetic test users/questions.

The workflow runs pgTAP policy assertions, authenticated Storage API binary upload/download/delete checks for Student A, Student B and Admin, and Playwright Student/Admin browser workflows covering CQ Draft-to-Final Submit, Admin file review/deletion/grading/publication, and the 50-question/45-minute MCQ Booster result. Responsive overflow is checked at 320, 360, 375, 390, 412 and 430 CSS px in light and dark modes.

The runner uses temporary local Docker containers, not a hosted Supabase branch or Vercel Sandbox. GitHub-hosted private-repository Actions minutes are subject to the account's included monthly allowance; the remaining balance is not exposed by the connected integration. The workflow has a 25-minute hard timeout and contains no Production credentials. Its local MCQ scoring RPC is a test-only fixture, not an application migration.


## Follow-up release verification review (2026-11-26)

- The Student browser flow covers Admin-route denial, Draft upload, reload, Student-side attachment deletion, re-upload, and final submission of a persisted file.
- The Admin browser flow covers answer review, file deletion, grading, publication and Student feedback visibility. MCQ Booster checks the 50-question paper, 45-minute timer, answer-option touch target, manual submit and timer expiry.
- Browser viewport emulation checks 320, 360, 375, 390, 412 and 430 CSS px in light and dark themes. It is not a substitute for physical Android Chrome keyboard, safe-area, touch and file-picker checks.
- Attachment cleanup now requests the deleted metadata row ID and treats a zero-row DELETE as a partial-cleanup failure. This prevents RLS-filtered deletes from being reported as successful. Storage objects must still be removed through the Storage API first; never delete Storage rows with SQL.
- pgTAP checks that no additional DELETE policy targets either routine bucket and that metadata has exactly one DELETE policy. These policy-shape tests and the real Storage API/browser tests remain pending execution on the isolated local stack.
- The only identified no-hosting-cost environment is Supabase Local Development with a Docker-compatible runtime. The private GitHub repository's Actions runner may consume included monthly minutes; additional usage can be billed, and the remaining allowance is not visible here. Do not dispatch the manual workflow until the account owner verifies that included minutes remain and paid overage is disabled.


## Latest CI checkpoint (2026-11-26)

- Run [45849023546](https://github.com/Rakib-Al-Hasan730/ssc-exam-success/actions/runs/45849023546) passed dependency install, E2E harness syntax, build/route generation, TypeScript, ESLint and unit tests for commit `7b8c6d56d1ba6286d452b113be7b999658ab6f01`.
- This CI run does not execute the manual Local Supabase pgTAP, Storage API or authenticated Playwright workflow.
- The primary `rakibeducation` Vercel Preview is READY. The secondary linked `ssc-exam-success-da8j` Preview failed with a Nitro preset-resolution error; it is not the primary Production project.
- Do not run the 25-minute integration workflow until the account owner verifies included GitHub Actions minutes remain and paid overage is disabled.


## CQ bulk source media (2026-11-26)

- Admin CQ question media uploader now accepts up to 10 files per selected CQ in one batch: JPG, PNG, WEBP and PDF, each up to 10 MB. Uploads are sequential so successful files remain saved if a later file fails; the UI reports partial completion and keeps only failed/pending files queued for retry.
- The Student CQ page renders source/stimulus images responsively and exposes attached PDFs through a separate open-in-new-tab link for mobile-friendly viewing.
- Migration `20261126150000_allow_routine_question_pdf_media.sql` adds `application/pdf` to the private `routine-question-media` bucket allow-list without changing bucket privacy, existing RLS, or the 10 MB limit. This migration is branch-only and must be applied only to an explicitly approved non-Production environment before PDF upload can work.
- Existing Student answer-sheet upload remains multi-file (up to 10 files, each up to 10 MB) for JPG, PNG, WEBP and PDF. Real Storage upload/download/delete verification and authenticated E2E remain pending; these changes are not yet verified in a running browser.
