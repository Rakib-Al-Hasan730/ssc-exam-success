# RAKIB EDUCATION — Project Status & Roadmap

Last updated: 2026-11-26

## Project
- Repository: https://github.com/Rakib-Al-Hasan730/ssc-exam-success
- Production: https://rakibeducation.vercel.app
- Stack: React, TanStack Start, TypeScript, Tailwind CSS v4, Supabase, Vercel
- Audience: SSC/HSC learners; mobile-first (approximately 95% mobile use).

## Non-negotiable rules
- Never use Lovable for project edits unless the owner explicitly asks.
- Never deploy to Production, promote a deployment, merge to `main`, change domains, or alter production configuration without explicit owner approval.
- Avoid Supabase schema/data/RLS/auth changes unless a task specifically requires them and the owner approves.
- Keep all work on feature branches. Preserve existing exam scoring and answer-visibility rules.
- Before ending a work session, update this document with current branch, commits, tests, and next steps.

## Current verified baseline
- Main includes the prior exam/navigation release and a Phase 1 visual-foundation commit.
- Latest inspected main commit: `a21e88d944026422fef5ee9f02ff541ae6d0e8cd`.
- Production deployment for that main commit was reported READY.
- Existing palette is navy / blue / cyan with light/dark theme support.
- Existing app shell includes sticky header, mobile bottom navigation, account sheet, scroll progress and footer.
- Existing exam flows must remain intact; timed/live exam answers stay hidden until submission.

## Work in progress
Branch: `feature/mobile-nav-refinement`

Changes currently committed on this branch (not merged):
1. `src/components/site-shell.tsx`
   - Replaced six crowded mobile navigation links with five clear destinations: Home, Subjects, Exams, Progress, Profile.
   - Profile opens the existing account sheet; it does not add or change authentication logic.
   - Active navigation state now follows nested subject/chapter routes, the live-exam hub, and results under Progress.
   - Legacy six-column CSS declaration was aligned to five columns so the base and final mobile rules agree.
2. `src/styles.css`
   - Added responsive five-column bottom-navigation sizing and accessible button/touch styling.
   - Improved mobile chapter-card proportions, homepage hero actions, exam header wrapping, dashboard/result layouts, and admin workspace spacing.
   - Admin tabs scroll horizontally on narrow phones; question-bank rows stack for readable question text and reachable delete controls.
3. `src/routes/subjects.chapters.tsx`
   - Loading placeholders follow the portrait chapter-card ratio on mobile.
4. `src/routes/exam/mcq.tsx`
   - Timed/live exam headers wrap safely on narrow screens; exam timing and submission behavior unchanged.
5. `src/routes/admin.tsx`
   - Added mobile-specific question-bank row hooks; no question data or admin logic changed.
6. `.github/workflows/verify.yml`
   - Push verification is configured for `main` and this feature branch; workflow includes build, typecheck, lint and tests.
7. `src/routes/subjects.tsx`
   - Completed missing Bangla labels on the selected-subject summary and scheduled live-exam heading.
8. `src/routes/exams.tsx`
   - Added an explicit accessible name to the subject search input.
9. `PROJECT_STATUS.md`
   - Maintains project continuity, guardrails and verification status.

Latest branch commit at this update: `a43b6b2504b8ae8344eeff05ac45947a7ef6c6eb` (Admin mobile form touch-target refinement).
Previous subject-page copy refinement: `06ea150fc61d7e27e867fc613fc30bb7e4a961e0`.
Previous navigation JSX fix: `eccd882227bd71737ff35709d086ef608e72ff84`.
Branch comparison at the latest status check: 27 commits ahead of `main`, 0 behind; base remains `a21e88d944026422fef5ee9f02ff541ae6d0e8cd`.

## Latest continuation work
- `src/routes/admin.tsx`: improved accessible names for Admin bulk MCQ, MCQ fields, chapter fields, live-exam settings, CQ fields, and CQ grading inputs; associated the MCQ chapter and correct-answer labels with their controls. Existing form handlers, database calls, and exam/admin business logic remain unchanged.
- `src/styles.css`: added narrow-phone Admin form sizing rules, 44px control/button touch targets, full-width fields, and textarea resizing.
- Exam UI source reviewed: live exams keep the existing all-question layout and answer-save behavior; practice mode remains sequential with Previous/Next. A dedicated question-jump palette remains a possible next UX improvement, subject to careful review.

## Testing status
- Latest verification for commit `a43b6b2504b8ae8344eeff05ac45947a7ef6c6eb` was still running at the time of this status update; confirm the GitHub Actions conclusion before treating this change as verified.
- GitHub Actions run `45694872271` passed build + route generation, typecheck, lint and unit tests for commit `eccd882227bd71737ff35709d086ef608e72ff84`.
- Latest UI commits `06ea150fc61d7e27e867fc613fc30bb7e4a961e0` and `5dec1a0aee188d7f5d82d4f597b1caede8d585bd` each have a completed successful verification job (build, typecheck, lint, unit tests).
- Latest project-status commit `37be2560ac79e55101156328797c951d99fdda56` also passed the complete GitHub Actions verification run `45695521267` (build, typecheck, lint, unit tests).
- Real-device responsive checks at 320, 360, 375, 390 and 430px have NOT been performed; source inspection is not a substitute for visual QA.
- Earlier GitHub combined status checks reported Vercel build-rate-limit failures; this does not establish a source-code failure.
- The only listed Vercel preview for this branch is CANCELED; no preview or production deployment is being requested.
- Do not describe the branch as tested or complete until these checks pass.
- Automatic Vercel Preview builds triggered by branch pushes were cancelled to honour the owner's request to avoid deployments while work is in progress.
- No intentional database or production-data changes were made on the feature branch.

## Roadmap
1. Complete the mobile shell and navigation; perform visual checks at 320, 360, 375, 390 and 430px.
2. Homepage, subject explorer and practice-exam source review completed; still need real-device visual confirmation.
3. Verify portrait chapter cards and hero actions at narrow phone widths and confirm text never overlaps.
4. Improve exam UX (mobile timer/progress/palette) without changing exam logic or answer security.
5. Polish results and student dashboard using real Supabase-backed data only — initial responsive pass committed; needs visual verification.
6. Improve question bank and chapter navigation.
7. Admin mobile layout pass is committed; inspect remaining admin forms and verify on narrow screens.
8. Audit performance, accessibility, dark mode, metadata and security.
9. Run typecheck, tests, build and responsive checks.
10. Review the complete diff and obtain explicit owner approval before any Production deployment.

## Next action
Continue from `feature/mobile-nav-refinement`; confirm the latest CI run, then inspect/add a keyboard-accessible practice question jump palette if it improves navigation without changing answer/submission logic. Continue dark-mode/accessibility review and perform visual QA on 320/360/375/390/430px when a real browser/device is available. Fix only verified issues, run all checks, and update this file. Do not merge or deploy.
