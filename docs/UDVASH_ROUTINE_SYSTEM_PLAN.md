# UDVASH Routine-Based Exam System — Implementation Plan

## Product decision

Build a separate, self-contained **Model Test 2027** area for the UDVASH SSC/Dakhil 2027 routine. Preserve the existing RAKIB EDUCATION site shell, home page, subject explorer, MCQ practice, scheduled Live Exams, results, authentication, and current CQ pages. Do not redesign or replace existing flows.

The new area is additive and should reuse existing visual tokens/components and existing exam engines where safe.

## Student experience

- A dedicated entry point labelled **Model Test 2027** (not a replacement for the current Exams/Practice/Live Exams navigation).
- Program overview with three routine stages:
  1. Chapter-wise Tests (CQ + printed-sheet workflow, as listed on page 1 of the supplied routine).
  2. MCQ Booster Tests (10 tests, page 2).
  3. Final Model Tests (12 tests, page 2).
- Filter and browse by stage, date, subject, chapter/topic and availability.
- Each routine card shows the scheduled date, subject, syllabus/coverage, exam format, duration/marks when configured, and status.
- CQ reader supports formatted text and attached stimulus/diagram images.
- CQ response supports both typed answers (separate ক/খ/গ/ঘ fields) and handwritten answer-sheet image/PDF attachments. Students can use either or both.
- Submission confirmation and status; students can later see marks and teacher feedback when released.
- MCQ/model-test events reuse the existing MCQ/live exam engines and result flow wherever possible; do not duplicate scoring or expose correct answers before permitted.

## Admin experience

A separate **Routine & Question Manager** area inside Admin, without replacing current MCQ, Chapters, Live Exams, CQ, Students, or CQ Submissions tabs.

- Create/edit/publish a program and its dated routine events.
- Routine event fields: program, stage, date/time, subject, chapter/topic or syllabus coverage, event format, duration, total marks, availability/status, instructions.
- Attach existing MCQs and CQ questions to a routine event.
- CQ bulk import from validated structured text/CSV-like input with preview, row-level errors, duplicate checks, edit/remove, and confirm import.
- CQ question assets: optional original question image plus separate stimulus/diagram images; use private storage and signed URLs with strict owner/admin access.
- Admin can inspect typed answers and uploaded answer sheets, grade parts/overall marks, add feedback, and publish results.

## Data architecture proposal (additive)

Use new program/routine tables and junctions rather than changing existing question or exam semantics:
- `exam_programs`: program metadata (e.g. SSC Model Test 2027).
- `routine_events`: dated stage/subject/topic entries.
- `routine_event_mcqs`: event-to-existing-MCQ links.
- `routine_event_cqs`: event-to-existing-CQ links.
- `cq_question_media`: private media metadata for existing/new CQ questions.
- `routine_cq_submissions` and `routine_cq_submission_files`: typed answers, attachments, grading and publication state.

Existing `mcq_questions`, `mcq_answers`, `cq_questions`, `cq_submissions`, `live_exams`, attempts, auth and RLS behavior remain intact. Reuse existing question records where possible. Any new migration must be additive, include explicit RLS policies and storage policies, and be reviewed before any database deployment. Never run production migrations or write production data without explicit approval.

## Content ingestion workflow

- Treat the uploaded two-page PDF as the schedule source. Do not silently infer unreadable dates or syllabus cells.
- Convert the routine into a reviewable import template; mark uncertain OCR fields for manual confirmation.
- Use Gemini/OCR only to transcribe question images. Keep original images, and require human preview against the source before publishing.
- Separate the schedule import from question import. Routine rows can exist before question content is ready.
- Question import must validate required stimulus/parts, image references, subject/stage/event mapping and duplicates.

## Delivery sequence

1. Preserve baseline: work on this feature branch; no edits to existing exam logic or global design unless a new entry point is required.
2. Review the additive program/routine schema and security design; apply only after explicit owner approval. The three approved UDVASH migrations are now applied to the connected Supabase project, with remote migration versions recorded in `PROJECT_STATUS.md`.
3. Build the isolated student Model Test 2027 landing page and event detail experience.
4. Build Admin routine management and schedule import/preview.
5. Add CQ bulk import and question-image support.
6. Add typed + file-based student submissions and admin grading/student feedback.
7. Link routine MCQ/model events to existing MCQ/live exam engines.
8. Run build, typecheck, lint, unit tests, security/RLS review, authenticated browser workflows, Storage API tests and responsive checks. Do not create a new Preview or Production deployment until the owner approves the release stage.
9. Update `PROJECT_STATUS.md` and the plan with evidence. No merge to `main`, Preview creation, Production deploy or promote without explicit owner approval.

## Acceptance principles

- Existing home, navigation, MCQ practice, Live Exams, result pages and current CQ pages retain their current behavior and visual quality.
- New feature is discoverable but visually consistent, responsive and accessible.
- No question or answer is invented; correct answers and grading data stay private.
- No schedule detail is published until verified against the supplied routine.
- No production database, auth or deployment changes without approval.


## Implementation status (2026-11-26)

Implemented on `feature/udvash-routine-system`:
- Student Model Test 2027 hub with the 52-event source routine, girls/boys date switch, stage and subject filters, special routine notices and event details.
- Routine-linked CQ question reading, private CQ image rendering, typed ক/খ/গ/ঘ answers, handwritten image/PDF submissions, draft/final submit, returned-for-revision workflow and student-visible published feedback.
- Routine-linked MCQ selection from the existing question bank; Step 2 timed booster tests reuse the current timed MCQ engine and scoring path.
- Separate Admin Routine Manager with schedule editing/publishing, CQ JSON bulk import and duplicate/subject validation, private CQ image upload, MCQ linking, submission review, part-wise/overall marks and feedback publication.
- Additive database migrations with RLS/storage policies, 52 routine seed rows, FK indexes and action-scoped policy tuning. Applied to the connected Supabase project on 2026-11-26 after source review and owner go-ahead; details and live transactional checks are recorded in `PROJECT_STATUS.md`.
- Gemini OCR JSON import instructions: `docs/GEMINI_CQ_OCR_IMPORT_FORMAT.md`.

Verification:
- GitHub Actions run `45779436925`: build, typecheck, lint and unit tests passed for the routine editor implementation. A subsequent optional-duration typing fix requires its own CI run.
- Earlier READY Vercel Preview `1379cd7d...`: 45 responsive route checks across 320–430 px passed; axe scan of six public/auth-gated routes had zero violations. This is not an authenticated end-to-end test and is not the latest source commit.
- Latest Preview creation was blocked by Vercel's 100 deployments/day API quota. No Production deploy/promote, main merge or database write was made.

Outstanding: fresh Preview/browser QA for the latest source, actual Storage API binary upload/download/delete E2E, full authenticated browser E2E for Student/Admin workflows, and regression verification before release. Database schema/RLS has been applied; rollback-based Student/Admin CQ and Storage policy checks passed, but these do not replace real browser/API E2E.


## Current release checkpoint (2026-11-26)
- The routine schema, FK-index and RLS policy migrations are applied and their local migration filenames now match the remote version history.
- Current source CI passed on commit `2fb432d6bb1df68326f0d81a2975474a23c219ee`: install, build/route generation, TypeScript, lint and unit tests.
- Student final submit rejects a completely empty submission and avoids creating blank CQ rows. Admin grading is constrained by each event's configured total marks and rejects invalid part-mark totals.
- The static schedule fallback message now correctly describes a data-load fallback rather than claiming the database migration is pending.
- Database/RLS checks confirm all seven routine tables have RLS, both buckets are private with 10 MB limits and allowed MIME restrictions, and the published program contains 52 events (30/10/12).
- Release remains blocked on authenticated browser E2E, real Storage API binary upload/download/delete, full MCQ Booster timed-result E2E, fresh mobile viewport QA, route regression and final accessibility/performance/security review. Do not create a new Preview, merge, or deploy until the owner explicitly authorizes that stage.


## Student CQ submission reliability refinement (2026-11-26)
- Final-submit validation queries existing submission-file metadata and counts attachments saved during an earlier Draft session.
- Successfully uploaded files are removed from the pending local selection as soon as their metadata insert succeeds. A retry after a later file failure therefore processes only files that remain pending.
- ক/খ/গ/ঘ textareas expose explicit accessible names.
- Added pure unit regression tests for saved/new typed answers, previously persisted files, newly selected files, empty submissions and cross-submission attachment isolation.
- The Storage object/metadata deletion-policy asymmetry remains an explicit release blocker; no Production policy changes are included in this code fix.
- GitHub Actions run 45803121952 passed build/route generation, TypeScript, lint and unit tests for the CQ submission reliability changes. This does not constitute authenticated browser or real Storage API E2E evidence.


## Release hardening and phone-first verification (2026-11-26)
- Branch-only migration 20261126130000_harden_routine_cq_file_deletion.sql consolidates DELETE policies: Admins can delete routine question media and CQ answer objects/metadata; Students can delete only their own answer objects and metadata while the submission is Draft/returned. Storage object removal must precede metadata deletion. Not applied to Production.
- Student/Admin pages now expose safe attachment cleanup. Storage failure preserves metadata; metadata cleanup failure is reported as a partial operation.
- MCQ Booster assembly validates linked questions, preserves Admin order and applies the Stage 2 timer. Unit tests cover order, missing/empty question sets and timing.
- Phone improvements include 44px minimum touch targets, full-width CQ action buttons on narrow screens, safe-area padding and responsive MCQ controls.
- Supabase Local Development (Postgres/Auth/Storage) is the free isolated environment candidate, but requires Docker-compatible runtime and CLI. Current execution environment lacks these. The repo's migration history does not fully recreate existing core app schema, so a reviewed baseline is required before clean local reset/E2E.
- Private GitHub Actions runners draw from included account compute and may incur charges beyond it; remaining allowance cannot be verified through current read-only access. Do not launch extra long-running E2E until no-charge allowance is confirmed.
- Remaining blockers: run pgTAP on complete isolated schema; authenticated Student/Admin browser E2E; real Storage binary upload/download/delete; 320–430px phone QA in light/dark themes; full timed Booster result verification; final accessibility/regression review.
- No Production schema/storage/auth change, Production deployment, main merge or promotion.


## MCQ Booster scoring guard and CI checkpoint (2026-11-26)
- Stage 2 now requires the linked MCQ count to equal its configured total marks. The published Booster is 50 marks, so all 50 questions must be linked before the timed paper can start. This matches the current scoring RPC, which awards one mark per valid question.
- The 45-minute timer applies only to Stage 2; other routine-linked MCQ sets remain untimed practice.
- Application code commit 1ad47cae638273d0cdff1789cd19344e91f624d3 passed GitHub Actions run 45805451268: install, build/route generation, TypeScript, lint and unit tests.
- Vercel Preview remains blocked by build-rate limit; authenticated browser/Storage E2E and physical-device checks remain pending.


## Storage deletion edge-case hardening (2026-11-26)
- Reviewed the branch-only deletion policy against Supabase Storage's API-first deletion requirement. A partial upload could previously be orphaned if object upload succeeded but its metadata insert failed, because the Student DELETE policy required the metadata row.
- The proposed policy now permits Student deletion only when the object's first path segment is the authenticated user's ID and its second segment identifies that user's own Draft/returned submission. It deliberately does not require a metadata row, allowing safe cleanup of untracked partial uploads. Admin remains able to delete only the two routine buckets; metadata remains Admin-or-owner-of-editable-submission.
- Added pgTAP policy-expression assertions and unit tests for rollback cleanup success/failure. The student UI refreshes persisted attachment metadata after save.
- This migration is feature-branch-only. It must be run against an isolated Supabase environment and reviewed before any future production release. No Production migration or data change was made.
- The Supabase organization is currently on the Free plan. Account-specific GitHub Actions included-minute balance could not be verified, so no additional Docker/Playwright browser stack was launched. Vercel Sandbox was not used.


## Phone-first interaction refinements (2026-11-26)
- The Student CQ sticky Draft/Final Submit controls now sit above the fixed mobile bottom navigation and respect the phone safe-area inset; desktop positioning remains unchanged.
- CQ answer textarea names include the question number and part letter. Long CQ/MCQ text, Admin student IDs and typed answers wrap safely on narrow viewports.
- Source review only; 320–430px visual/device QA remains pending an available no-cost browser environment.


## Latest release hardening review (2026-11-26)
- Branch-only migration `20261126130000_harden_routine_cq_file_deletion.sql` consolidates routine Storage and metadata DELETE rules. Students can remove objects only under their own Draft/returned submission path, including an object without a metadata row after a partial upload. Admins can remove objects only from the two private routine buckets.
- Metadata rows can be deleted only after the matching object has been removed through the Storage API and is no longer present in `storage.objects`. This applies to Admin and Student and prevents metadata-only deletion from orphaning the object. Student metadata access remains limited to their own Draft/returned submission.
- The client now reports failed cleanup after metadata insert errors, refreshes saved file metadata after submit, and preserves Storage-first then metadata-second deletion.
- pgTAP policy-shape tests have eight assertions but remain unexecuted pending an isolated Supabase test database.
- The latest branch HEAD `6f03ea6326de17f04cdebd6f65a15e01c7ee433b` passed GitHub Actions run `45808334131`: install, build/route generation, TypeScript, lint and unit tests.
- Phone refinements keep CQ submit controls above the mobile bottom nav and safe area; improve part/question labels and long-text wrapping. These are source-level changes only; actual viewport/device QA remains pending.
- No hosted test database branch was created: the Supabase Free organization was quoted `$0.01344/hour` for a hosted branch. Local Supabase is the no-hosting-cost option, but Docker and a complete scrubbed app-schema baseline are still needed. GitHub Actions remaining included minutes could not be confirmed; no extra long-running E2E workflow was started.
- No Preview deployment, Production deployment, main merge or Production database mutation was performed.


## Isolated Storage and browser verification (2026-11-26)
- Metadata INSERT/DELETE is scoped to the private answer bucket. Student paths must match auth.uid() and the parent editable submission; metadata deletion is permitted only after the Storage API object is absent.
- Admin question-media upload cleanup now reports compensating Storage deletion failures.
- A synthetic local Supabase + Playwright CI harness covers pgTAP, real binary Storage API permissions, authenticated Student/Admin CQ grading workflow, the Stage 2 50-question/45-minute Booster result, and 320–430px light/dark responsive overflow.
- No hosted Supabase branch, Vercel Sandbox or Production database is used. The CI-only MCQ scoring function is not part of production migrations. Await the first isolated run before marking E2E as verified.


## Storage ownership and isolated integration (2026-11-26)
- Student answer-object DELETE requires matching \`storage.objects.owner_id = auth.uid()::text\`, own user folder and a Draft/returned parent submission. An untracked partial upload can still be removed by its authenticated owner.
- Metadata deletion is permitted only after the Storage object is absent; the application sequence remains Storage API first, metadata second.
- pgTAP asserts owner_id and the single combined Storage/metadata DELETE policy shapes.
- The isolated local Supabase fixture uses synthetic users and data, separate browser/Storage CQ questions, exact branch migrations, actual Storage API binary calls, and Playwright Student/Admin/Booster flows.
- The fixture carries a read-only copy of the current Production \`submit_practice_mcq\` function for local result-path tests; no remote function is changed.
- The GitHub Actions workflow is manual-only, pins Supabase CLI v3.4.0, has a 25-minute timeout, and requires confirmation that included free runner minutes remain and paid overage is disabled.
- The integration workflow has not run yet. Phone viewport emulation does not replace physical Android Chrome testing.
- No Production policy/database, Auth, deployment, \`main\` merge or promotion is changed by this branch work.


## Verification checkpoint (2026-11-26)
- GitHub Actions run \`45814922055\` passed the E2E harness Node syntax checks, application build/route generation, TypeScript, lint and unit tests for commit \`313ecb4cc1b67647a7eb119623b2b63e3f7e9d72\`.
- This standard CI result does not include the manual local Supabase pgTAP, real Storage API or authenticated browser workflow. Those checks remain pending and must not be described as passed.


## Latest CI and local-stack correction (2026-11-26)
- Standard GitHub Actions run \`45815299799\` passed the E2E harness syntax check, build/route generation, TypeScript, lint and unit tests for latest code commit \`5c7e4ea1efdf84d13e81ee63f2799f8c9a6d7c1c\`.
- Earlier automatic integration attempt \`45813003955\` failed before Supabase startup because the local TOML config had a malformed section boundary. The TOML was corrected and the current manual workflow runs \`supabase config validate\` before starting the local stack.
- The current local pgTAP, Storage API and browser E2E workflow has not yet been run. No pass is claimed for those checks.
- The Vercel Preview checks remain blocked by the account's build-rate limit; no Production deployment occurred.


## Release blocker review — 2026-11-26

- Storage DELETE remains Storage API first, metadata second. Student object DELETE is constrained by authenticated owner_id, the user's folder, and the parent Draft/returned submission. Admin DELETE is limited to the two routine private buckets.
- Metadata DELETE requires the corresponding object to be absent from storage.objects and is restricted to Admin or the owner of an editable submission. The client now checks the returned deleted metadata ID; a zero-row RLS-filtered DELETE is surfaced as partial cleanup instead of a success toast.
- pgTAP now counts all DELETE policies targeting the two routine buckets and requires exactly one metadata DELETE policy. Real behavior is additionally covered by Storage API tests for cross-user denial, Draft/Returned/Submitted states, metadata-first denial, Storage-first success, partial upload cleanup, Admin scope, MIME and size limits.
- The authenticated browser harness covers Student Admin-route denial, Student CQ Draft/reload/file deletion/re-upload/Final Submit, Admin review/delete/grading/publication, Booster manual and timer-expiry results, critical axe checks and 320/360/375/390/412/430px light/dark overflow and touch targets.
- **No isolated integration pass is claimed.** The previous run 45813003955 failed before local Supabase startup; the TOML was corrected and config validation added, but the updated workflow has not been rerun.
- Supabase Local Development with Docker is the no-hosting-cost test environment. Supabase documents a container runtime prerequisite and recommends at least 7 GB RAM for the full stack. The connected account exposes only the Production Supabase project; no hosted branch was created because it incurs hourly charges.
- GitHub Actions for a private repository consumes included monthly compute and can incur additional charges after the included allowance. Remaining minutes cannot be checked with the connected GitHub access, so the manual integration workflow must wait until the account owner confirms the free allowance and disabled overage.
- Physical Android Chrome keyboard, safe-area, touch and file-picker checks remain a release gate. No Production DB, Auth, Storage, deployment, promotion or main merge is part of this work.


## Verification result for follow-up commit — 2026-11-26

- GitHub Actions run 45849023546 passed the E2E script syntax check, app build/route generation, TypeScript, ESLint and unit tests for commit `7b8c6d56d1ba6286d452b113be7b999658ab6f01`.
- The 48-second run reports 0 billable milliseconds, but does not expose the remaining included-minute balance.
- Primary Vercel project `rakibeducation` Preview reached READY. The secondary linked project `ssc-exam-success-da8j` failed on a Nitro preset-resolution error. The primary project is healthy; no Vercel settings were changed.
- Authenticated Preview tests were intentionally skipped because its Supabase target was not verified and the only connected Supabase project is Production.
- The 25-minute manual Local Supabase integration workflow remains pending until included GitHub Actions minutes and disabled paid overage are confirmed. The no-hosting-cost technical environment remains Supabase Local Development with Docker.
- No pgTAP, actual Storage API or authenticated Playwright E2E pass is claimed yet. Physical Android Chrome QA also remains pending.


### CQ source media batch workflow (2026-11-26)

- Admin can select up to 10 JPG/PNG/WEBP/PDF files for one selected CQ and upload them sequentially; per-file limit remains 10 MB. Partial success is retained and remaining files can be retried without re-uploading successful files.
- Student view displays image media responsively and presents PDFs as open-in-new-tab links to avoid embedding a heavy PDF viewer in a narrow phone layout.
- PDF source media requires the additive migration `20261126150000_allow_routine_question_pdf_media.sql`, which only extends the private question-media bucket MIME allow-list. It is committed on the feature branch and not applied to Production.
- Student answer-sheet attachments continue to accept multiple image/PDF files (up to 10 per CQ, 10 MB each). Real upload and mobile device QA are still required before release sign-off.
