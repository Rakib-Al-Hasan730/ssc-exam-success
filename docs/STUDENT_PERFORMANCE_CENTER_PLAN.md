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
