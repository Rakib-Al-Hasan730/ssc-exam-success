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
   - Keeps the existing brand/theme tokens and safe-area padding.

Latest code commit: `b9cadd32c0899d377a6373b62cd18ee4605390c9` (enable branch verification workflow).
Previous navigation foundation commit: `b26e2fe4dd92e135ec1c9c56148b8427052bcad1`.

## Testing status
- The branch edits have NOT yet been run through typecheck, unit tests, production build, or real-device responsive checks.
- Earlier GitHub combined status checks reported Vercel build-rate-limit failures; this does not establish a source-code failure. No successful verification run has been confirmed for the latest UI commits.
- The only listed Vercel preview for this branch is CANCELED; no preview or production deployment is being requested.
- Do not describe the branch as tested or complete until these checks pass.
- Automatic Vercel Preview builds triggered by branch pushes were cancelled to honour the owner's request to avoid deployments while work is in progress.
- No intentional database or production-data changes were made on the feature branch.

## Roadmap
1. Complete the mobile shell and navigation; test at 320, 360, 375, 390 and 430px.
2. Finish homepage and subject-page responsive review; preserve real data and existing links.
3. Verify portrait chapter cards and hero actions at narrow phone widths and confirm text never overlaps.
4. Improve exam UX (mobile timer/progress/palette) without changing exam logic or answer security.
5. Polish results and student dashboard using real Supabase-backed data only — initial responsive pass committed; needs visual verification.
6. Improve question bank and chapter navigation.
7. Audit admin mobile layouts and forms.
8. Audit performance, accessibility, dark mode, metadata and security.
9. Run typecheck, tests, build and responsive checks.
10. Review the complete diff and obtain explicit owner approval before any Production deployment.

## Next action
Continue from `feature/mobile-nav-refinement`; finish homepage and subject explorer review, then exam/results/dashboard/admin. Confirm a usable CI verification path and run all checks before considering the branch complete. Do not merge or deploy.
