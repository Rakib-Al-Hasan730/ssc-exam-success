# Student Performance Center — Implementation Plan

## Goal
Upgrade the student Results destination into a mobile-first Student Performance Center without removing or rewriting historical exam attempts.

## Current data audit (2026-12-17)
- `exam_attempts`: 59 practice attempts.
- `live_exam_attempts`: 2 submitted live attempts.
- `routine_exam_attempts`: 26 model-test/routine attempts (16 graded, 9 submitted, 1 in progress).
- `routine_cq_submissions`: 14 separate CQ submissions (10 draft, 4 submitted).

The current `/result` route is an individual attempt review page. The current `/dashboard` query combines only `exam_attempts` and `live_exam_attempts`; it does not include `routine_exam_attempts`. The header's Results link currently points to `/dashboard`.

## Three delivery steps

### Step 1 — Core Results Center
- Add a dedicated Results Center destination with separate Model Test, Practice Exam, Live Exam, and Overall sections.
- Model Test source: `routine_exam_attempts` joined to `routine_events`; include only submitted/graded attempts in completed counts, and show submitted-but-ungraded as pending.
- Practice source: `exam_attempts`.
- Live source: `live_exam_attempts` joined to `live_exams`.
- Keep `/result?id=...` as the existing single-attempt answer-review destination.
- Preserve the existing dashboard and all attempt data.

### Step 2 — Analytics and Ranking
- Subject-wise average percentage, attempt counts, score trend, date filters, and MCQ/written split where reliable source data exists.
- Chapter analytics only when attempt/question records have a trustworthy chapter mapping.
- Separate rankings for Model Test, Practice, and Live Exam; Overall ranking only after defining comparable eligible attempts.
- Never count missed exams as zero. Exclude in-progress and pending-written-grade attempts from final-score averages/ranks. Label provisional data clearly.
- Use stable tie ranks and show the eligible cohort/denominator.

### Step 3 — Polish and Launch
- Weekly/monthly summaries, personal bests, achievements, evidence-based study suggestions, downloadable report, and admin analytics.
- Premium responsive design: navy/blue foundation, restrained violet/teal accents, accessible contrast, compact mobile cards, responsive charts/tables.
- Verify student ownership and existing RLS; students may read only their own private reports/attempts.
- Run typecheck, lint, tests/build, and test with representative practice/live/model-test attempts including graded, pending, and in-progress states.
- Deploy to production only after preview/build and regression checks; verify production afterward.

## Safety / integrity rules
- No destructive changes to existing attempt/result data.
- Avoid duplicate counting where a routine event is also represented by a linked live exam.
- Do not infer missing scores, chapter mappings, or ranks.
- Keep individual answer review at `/result`.
- Any schema change must have a reviewed migration, RLS policy review, and verification query.


## Progress snapshot — 2026-12-17
- Working branch: `feature/student-performance-center`.
- Draft PR: #13, based on the current production branch `fix/sq-upload-preview-and-selection`.
- Current implementation commit is tracked by the PR head; see the latest PR commit for the authoritative SHA.
- Added `/results` as the Student Performance Center and routed desktop, mobile, and footer Results navigation to it.
- Added Model Test, Practice Exam, and Live Exam categories; overall summary cards; graded-only averages; category-scoped subject averages and score trend; exam history; date/category filters; pending written-evaluation labels.
- Preserved `/dashboard` and the existing individual `/result` route.
- Verified database RLS policies: students can read only their own practice, live, and routine attempts; routine event metadata is readable when published.
- GitHub Actions build, route generation, TypeScript, lint, and unit tests all pass for the current commit.
- Vercel preview deployment is READY. Preview URL: `https://rakibeducation-h880jxql1-rakibul-730.vercel.app`.
- Not production-deployed. Remaining before merge: authenticated student-path QA, individual routine-attempt detail view, ranking design/data rules, and the rest of Step 2/3 features.


## Progress snapshot — continued work
- Added `/model-test-result/$attemptId`, an owner-scoped individual Model Test report.
- Report shows MCQ score, written score, total score, percentage, exam metadata, teacher feedback, and any saved written-question mark breakdown.
- When the event result is published and the student's attempt is graded, the report calls the existing `get_routine_exam_leaderboard` RPC and displays the student's published rank and eligible ranked entries. It does not calculate or expose a rank for pending/unpublished results.
- Model Test entries in Results Center now open this report.
- Added a 7-day graded-exam snapshot, weekly average, strongest tested subject, and focus subject. The focus subject is explicitly based only on tested subjects and graded attempts; it is not presented as a diagnosis of overall ability.
- No database migration or result data mutation was made.
- Latest working commit: `a9e5bee924f1245ec3be60d9158bbc010c12b198`.
- Build and route generation passed for the individual report commit `7d8d391bc751905f145205fb74f11be6e23ddbc5`; final lint/typecheck/tests and latest preview deployment are pending for the current working commit.


## Additional integrity and navigation updates
- Live exam score/percentage is now shown only when the related live exam has `show_result = true` and a valid score/total exists. Otherwise the attempt remains visible as pending, not as a false zero.
- Added a direct Results Center shortcut to the existing published Leaderboard page.
- Existing per-event Model Test ranking is reused; no new ranking function or database schema has been added.
- Practice-wide overall ranking and cross-event Model Test overall ranking remain unimplemented. They need a transparent, comparable scoring/cohort rule before publication; do not invent a rank from unlike exams.
- Latest application commit: `3f291664f29cf87c65311e80c9e8df681ab5fe57`.
- The application source commit `a9e5bee924f1245ec3be60d9158bbc010c12b198` passed build, route generation, typecheck, lint, and unit tests. The later live-result publication guard and leaderboard shortcut are queued for their own final CI/preview verification.
- Production remains unchanged; only the feature branch and Vercel preview are updated.


## Progress snapshot — 2026-12-17 (latest)
- Results Center now supports CSV export of the currently filtered records, including pending status and score fields only when available.
- Added milestone badges based on the student's own graded-attempt count, a personal-best card for the selected period, and a study-focus suggestion based on the lowest average among tested subjects.
- Subject chapter explorer now computes chapter-level accuracy from the authenticated student's saved practice answers and submitted live-exam answer details, joined to question chapter metadata.
- Chapter diagnosis uses a minimum of five answered questions before showing a priority/revision label. Lower sample sizes are shown as needing more practice data.
- Topic-level diagnosis is not yet available: the question schema does not currently have reliable topic metadata. Do not infer topic labels from question text. Next implementation step is an admin-managed topic field, bulk-import support, and reviewed migration.
- CI run 50003553742 completed successfully for commit `7ec1fb74586ffc39d5455263c086319f7917c8e9`: build, route generation, TypeScript, lint, and unit tests all passed.
- No production deployment has been made. Authenticated browser QA, full topic metadata workflow, admin analytics, and final production verification remain open.


## Latest verified update — 2026-12-17
- Added a publication guard in the subject explorer: submitted Live Exam attempts show a pending message and no score/review link until the exam's `show_result` flag is true.
- Confirmed the question-level attempt detail JSON is an array containing question id, picked option, correct option, options, question text and explanation; chapter aggregation joins only saved question IDs with actual `mcq_questions.chapter_id`.
- Rechecked the live database: 1,812 MCQ questions exist; 922 currently have no chapter mapping. No topic column exists on MCQ, CQ or short-question tables.
- Latest application commit: `7ec1fb74586ffc39d5455263c086319f7917c8e9`.
- CI run `50003553742` completed successfully: build, route generation, TypeScript, lint and unit tests passed.
- Still open: topic metadata + admin import/edit workflow (requires reviewed schema migration), full admin-wide analytics, authenticated student browser QA, fair practice ranking design, and one-time production deployment.
- Production has not been deployed. No database schema changes or destructive data operations have been made.


## Admin and chapter analytics update — 2026-12-17
- Added an Admin `Performance` tab with a subject-wise overview of the latest 1,000 practice attempts, including attempt count, distinct students, and answer accuracy.
- The admin overview explicitly excludes Routine Model Test and Live Exam scores from the practice average; it is not presented as a cross-exam rank.
- Chapter insights now include the student's own submitted/graded Routine Model Test MCQ responses, joined to their routine event subject and the real question chapter mapping. Existing Practice and submitted Live Exam chapter insights remain.
- Live Exam scores on the subject explorer remain hidden until the associated exam's `show_result` flag is enabled.
- Database verification confirmed Routine MCQ responses are stored as a JSON object keyed by question UUID, with selected option indices as string values; the answer key uses 0–3 option indices.
- CI run `50004416139` for commit `000a51d5f9cb29797dffbb1d253a635eee83f7bc`: Build, route generation, TypeScript, lint, and unit tests all passed. Final post-job cleanup was still running at the time of this note.
- Topic metadata workflow and authenticated student browser QA remain open. No schema migration has been applied and Production remains unchanged.
