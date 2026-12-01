# RAKIB EDUCATION — Project Status & Roadmap

Last updated: 2026-11-27

## Active UDVASH release checkpoint

- Demo question content has now been seeded in Supabase for all 52 routine events. Stage 1: subject-format-aware MCQ/CQ links (English written-only; ICT MCQ-only); Stage 2: 50 MCQs per subject, 45 minutes, 50 marks; Stage 3: board-style MCQ/CQ demo sets (ICT 50 marks / 120 minutes; other subjects 100 marks / 180 minutes).
- Religion event links now carry `religion_track` (`islam`, `hinduism`, `buddhism`, `christianity`); student event page requires a track choice and filters both MCQ and CQ links; admin bulk import/attachment filters by the selected track. Demo religion items are generic ethics/value placeholders, not doctrinal question banks.
- Demo MCQ top-ups are labelled in the bank as demo variants and reuse existing subject-bank source questions where needed. These are functional placeholders; they should be replaced/refined with curriculum-verified questions before public launch. No official UDVASH content was copied.
- Supabase migration `20261126201308_add_religion_track_to_routine_question_links` applied; matching migration file is committed on this branch.
- GitHub Actions `Verify application` passed on commit `170a662f4cfdda45c919d23c57cdf73df1990241`: application build/route generation, TypeScript, ESLint and unit tests all passed. This is code CI only; no browser/real-student manual QA is claimed.
- Production deploy and Preview were not requested and were not performed.

- Active branch: \`feature/udvash-routine-system\`; inspected pre-change HEAD: \`8c4fd8915988bce874e45f3bb209903bf042b03\`.
- Owner-supplied starting checkpoint: \`d56eacea55f483b518063ccc63d8771ee029a425\`. Subsequent CQ hardening and local integration scaffolding were already present on the branch.
- No Production deployment/promotion, \`main\` merge, Production schema/data/auth/Storage mutation, or paid Vercel Sandbox was used.
- Read-only Production inspection confirms \`storage.objects.owner_id\` exists as nullable text. Student Storage DELETE now additionally requires \`owner_id = auth.uid()::text\`, own user folder and matching Draft/returned submission. Partial uploads without metadata remain cleanable only by their authenticated owner. Admin deletion remains limited to the two routine private buckets.
- Metadata DELETE is limited to Admin or the owner of a Draft/returned submission and requires the matching Storage object to be absent. Required sequence: Storage API first, exact metadata row second.
- pgTAP now checks owner_id, combined Storage/metadata DELETE policy shapes and metadata ordering. Local pgTAP execution is pending.
- The isolated local Supabase fixture uses synthetic Auth users, separate CQ IDs for browser and Storage tests, 50 linked Booster MCQs and a read-only copy of current Production \`submit_practice_mcq\` in its test-only baseline. No remote RPC or database is changed.
- The integration workflow is manual-only, pinned to Supabase CLI v3.4.0, and requires explicit confirmation that included free GitHub runner minutes remain and paid overage is disabled. It has a 25-minute timeout; no current integration run is claimed. Earlier automatic attempt 45813003955 stopped at local Supabase startup because the config TOML had a malformed section boundary; that config is corrected and a config-validation step now runs before startup.
- Playwright covers Student Draft/reload/Final Submit with a persisted file, Admin review/file deletion/grading/publication, Booster manual and timer-expiry results, critical axe scan and 320/360/375/390/412/430px light/dark viewport checks. These checks remain pending the manual workflow.
- Physical Android Chrome keyboard, safe-area and touch verification remains a release gate; viewport emulation is not a substitute.
- Standard GitHub Actions CI run 45849023546 passed E2E harness syntax, application build/route generation, TypeScript, ESLint and unit tests for commit 7b8c6d56d1ba6286d452b113be7b999658ab6f01. Run timing: 48 seconds, 0 billable milliseconds; remaining included minutes are not exposed.
- Next gates: run isolated pgTAP + real Storage API + authenticated browser workflow only after free included runner minutes and disabled paid overage are verified; then physical Android QA. Primary `rakibeducation` Preview is READY. Secondary duplicate `ssc-exam-success-da8j` Preview failed with a Nitro preset-resolution error; do not alter its Vercel settings while the primary project is healthy. No Production database change, `main` merge or Production promotion without explicit approval.

## UDVASH release blocker follow-up (2026-11-26)
- Branch head before this follow-up: `d1da92e2d69195592306c8f99273b0565109079f`; all changes remain on `feature/udvash-routine-system`.
- Storage policy review: Student answer-object DELETE requires owner_id + own folder + editable Draft/returned submission; Admin is restricted to the two private routine buckets; metadata DELETE requires the object to be absent. Client deletion now verifies exactly one metadata row was returned after DELETE, preventing silent RLS zero-row success.
- pgTAP now checks all DELETE policies targeting the two routine buckets and requires exactly one metadata DELETE policy. Policy tests have not yet executed.
- Browser coverage was expanded for Student denial of Admin route access, Student-side own-file deletion/re-upload before Final Submit, Booster axe scan and 44px answer-option target. Storage API coverage now includes Returned submissions.
- Standard CI run 45815299799 passed build/route generation, TypeScript, lint, unit tests and E2E-script syntax for code commit 5c7e4ea1efdf84d13e81ee63f2799f8c9a6d7c1c. The new follow-up still requires its own CI result.
- Isolated integration is not yet verified: run 45813003955 failed before local Supabase startup; TOML validation was added afterward, but the manual workflow has not been rerun.
- Free test environment: local Supabase + Docker is the no-hosting-cost option. GitHub Actions private-repository free minutes are not visible to this connection; do not run the manual workflow until included minutes and disabled overage are confirmed. The connected Supabase account exposes only Production; no hosted branch was created.
- Supabase docs recommend at least 7 GB RAM for the full local stack. Viewport emulation is not physical Android QA; keyboard, safe-area, touch and file-picker checks remain pending.
- No Production database/Auth/Storage changes, Production deployment/promotion, `main` merge, or paid Vercel Sandbox use.

## Verification result for follow-up commit (2026-11-26)
- GitHub Actions run 45849023546 completed successfully for `7b8c6d56d1ba6286d452b113be7b999658ab6f01`: dependency installation, E2E script syntax, application build/route generation, TypeScript, ESLint and unit tests passed.
- The run timing endpoint reports 48 seconds elapsed and 0 billable milliseconds; it does not show how many included minutes remain.
- Vercel Preview `rakibeducation` reached READY for this commit. The secondary linked project `ssc-exam-success-da8j` failed during Nitro preset resolution. The primary project is healthy; no Vercel project settings were changed.
- The Preview's Supabase target was not verified, and the only connected Supabase project is Production. Authenticated browser tests were therefore not run against Preview.
- The manual local Supabase integration workflow remains unrun because GitHub Actions' remaining free allowance and paid-overage setting are not visible through the connected GitHub tools. Do not start its 25-minute job until the account owner confirms both.
- No Production DB/Auth/Storage changes, Production deployment/promotion, `main` merge, hosted Supabase branch, or paid Vercel Sandbox use.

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

Latest UI commits: `c3e47dfa2008f2f67aba3fd1cf5ccbaf192aad66` (practice question navigator) and `5004b81ddb435c59266742949a3d0dee41aced1d` (responsive navigator styling).
Previous subject-page copy refinement: `06ea150fc61d7e27e867fc613fc30bb7e4a961e0`.
Previous navigation JSX fix: `eccd882227bd71737ff35709d086ef608e72ff84`.
Branch comparison immediately before this status refresh: 44 commits ahead of `main`, 0 behind; base remains `a21e88d944026422fef5ee9f02ff541ae6d0e8cd`.

## Latest continuation work
- `src/routes/admin.tsx`: improved accessible names for Admin bulk MCQ, MCQ fields, chapter fields, live-exam settings, CQ fields, and CQ grading inputs; associated the MCQ chapter and correct-answer labels with their controls. Existing form handlers, database calls, and exam/admin business logic remain unchanged.
- `src/styles.css`: added narrow-phone Admin form sizing rules, 44px control/button touch targets, full-width fields, and textarea resizing.
- `src/routes/exam/mcq.tsx`: added an accessible numbered question navigator to practice mode. Students can jump directly to any question; current, answered and unanswered states are visually distinct. It uses existing answer state only and does not alter scoring, answer feedback, autosave, timers or submission logic. The live-exam all-question layout is unchanged.
- `src/styles.css`: added responsive 5/8/10-column navigator layout, bounded scroll area, visible keyboard focus and reduced-motion support.

## Testing status
- GitHub Actions run `45696607367` passed build + route generation, typecheck, lint and unit tests for commit `2278a4f6a26f841ff3cfb0c5474906cbf36342c7`.
- GitHub Actions run `45696432668` passed build + route generation, typecheck, lint and unit tests for the latest project-status commit `a73d353d435c75850a1d2144ec81d6f8b90a4f19`.
- GitHub Actions runs `45696290176` and `45696300487` passed for the Admin delete-dialog accessibility and audit/status updates. All recent Admin, exam-timer, practice navigator and documentation commits have successful verification runs.
- GitHub Actions run `45696128601` passed build + route generation, typecheck, lint and unit tests for commit `32e14b9deb18bf112be296341647627bde652408`.
- Verification for the latest practice navigator commits `c3e47dfa2008f2f67aba3fd1cf5ccbaf192aad66` and `5004b81ddb435c59266742949a3d0dee41aced1d` was running at the time of this update; confirm the newest run before treating them as verified.
- GitHub Actions run `45694872271` passed build + route generation, typecheck, lint and unit tests for commit `eccd882227bd71737ff35709d086ef608e72ff84`.
- Latest UI commits `06ea150fc61d7e27e867fc613fc30bb7e4a961e0` and `5dec1a0aee188d7f5d82d4f597b1caede8d585bd` each have a completed successful verification job (build, typecheck, lint, unit tests).
- Latest project-status commit `37be2560ac79e55101156328797c951d99fdda56` also passed the complete GitHub Actions verification run `45695521267` (build, typecheck, lint, unit tests).
- Real-device responsive checks at 320, 360, 375, 390 and 430px have NOT been performed; source inspection is not a substitute for visual QA.
- Earlier GitHub combined status checks reported Vercel build-rate-limit failures; this does not establish a source-code failure.
- The latest Vercel preview record inspected for this branch is CANCELED; no preview or production deployment is being requested.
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
Continue from `feature/mobile-nav-refinement`; confirm the latest practice navigator CI run, then continue dark-mode/accessibility review and audit remaining Admin grading forms and narrow-screen tables. Perform visual QA on 320/360/375/390/430px when a real browser/device is available. Fix only verified issues, run all checks, and update this file. Do not merge or deploy.


## Admin and exam accessibility continuation (2026-11-26)
- `src/routes/admin.tsx`: added accessible names/associated labels for MCQ, chapter, bulk-import, live-exam, CQ and grading controls. The delete-confirmation dialog now references its title and description for assistive technology. No form handlers, Supabase queries, schema, grading or exam business logic changed.
- `src/styles.css`: added dark-theme contrast overrides for Admin cards, filters, form fields, tabs, alerts, empty states and delete dialog; also added narrow-phone form sizing and 44px touch targets.
- `src/routes/exam/mcq.tsx`: timed chapter and scheduled exam timers now expose timer semantics; answered-question progress bars expose accessible progress values. These are presentation/accessibility attributes only.
- Practice exam navigator was added in commits `c3e47dfa2008f2f67aba3fd1cf5ccbaf192aad66` and `5004b81ddb435c59266742949a3d0dee41aced1d`; users can jump to a question and see current/answered/unanswered states. No scoring or submission behavior changed.
- Latest verified code/status checkpoint before this update: `47be186bbf2ee40ac357f542f10932a724e8d5aa`; branch is 38 commits ahead of `main`, 0 behind. The merge base remains `a21e88d944026422fef5ee9f02ff541ae6d0e8cd`.
- Verification runs for the practice navigator commits `c3e47dfa2008f2f67aba3fd1cf5ccbaf192aad66` and `5004b81ddb435c59266742949a3d0dee41aced1d` passed. Verification for the semantic exam timer commit `36294f60397f933b564a2772344e6945069d6161` passed. Runs for the delete-dialog commit `785b239c450a0c9cf01c23164316feaa347c3a03` and status commit `4c3a2c5cc780d8ae9d0a8bf6ec7b78a6d8524582` were still running at the time of this update; check the newest run before declaring the branch fully verified.
- Real-device visual checks at 320/360/375/390/430px remain outstanding. No production deployment or merge was performed.


## Dashboard accessibility and dark-mode continuation
- `src/routes/dashboard.tsx`: the recent exam-history table now has an accessible table name, scoped column headers, and semantic styling hooks for its header and rows. Data and dashboard calculations are unchanged.
- `src/styles.css`: dashboard dark mode now has explicit contrast rules for stat cards, history table, charts, labels, empty/error states and skeletons.
- GitHub Actions run `45696750928` passed build + route generation, typecheck, lint and unit tests for checkpoint `47be186bbf2ee40ac357f542f10932a724e8d5aa`.


## Dashboard and result dark-mode continuation (2026-11-26)
- `src/routes/dashboard.tsx`: labeled the recent exam-history table for assistive technology, gave table headers explicit column scope, and named the final action column. Horizontal scrolling remains contained within the table wrapper for narrow screens.
- `src/styles.css`: added dashboard dark-theme surfaces and contrast for stat cards, result-history table, chart, empty/error states, and skeleton loading states. No real student statistics or data rendering changed.
- `src/routes/result.tsx`: exposed the score ring as a labeled graphic and added an accessible name to the answer-review region.
- `src/styles.css`: added dark-theme contrast for result correct/incorrect score cards and answer-review options while retaining the existing semantic success/error colors.
- Dashboard commits: `14e4d4228c2c6012b7eb8e4244a95f4153b36142`, `87944cc508f8937ba4a3a75dd00731e515227cb1`.
- Result commits: `7a6ffd9c684c39c03d7357672b42a7d9ae4c3f14`, `dec4aa4c27f3216eaf32b6eb4f91aad7ce59b6d3`.
- Verification: dashboard runs `45696677298` and `45696687250` passed Build, TypeScript, Lint and Unit Tests. Result commit run `45696782494` had Build, TypeScript, Lint and Unit Tests all reported successful at the last check; workflow was still finishing its final job/cleanup step. Verify the final conclusion before calling the run complete.
- Latest inspected branch head: `dec4aa4c27f3216eaf32b6eb4f91aad7ce59b6d3`; branch 45 commits ahead of `main`, 0 behind. No merge, production deploy, database, or auth changes.
- Remaining limitations: no real-browser or physical-device visual QA has been performed. Dark-mode improvements are source-reviewed and CI-checked, not visually signed off.
- Next: confirm the latest CI conclusion, inspect result-page mobile overflow and Admin grading/submission tables, then continue contrast and keyboard-accessibility review. Update this file before ending the next work session.


## Preview and verification note (2026-11-26)
- The Git-connected Vercel integration automatically started a feature-branch Preview for `095759b1b967878b63e3124682508cd9e3821ce8`. A cancel request returned `deployment_not_canceled` because the build had already reached READY. This is not Production and has not been promoted or assigned the production domain. Do not treat this as an intentional release.
- CI run `45696782494` completed successfully for result page commit `dec4aa4c27f3216eaf32b6eb4f91aad7ce59b6d3`.
- CI for the current project-status commit `c17aab436d0ff9d3a5e4a28a1f1c9dc825662351` was still running at the time of this note. Check the latest run before treating the branch head as fully verified.


## Narrow-screen result and Admin table accessibility (2026-11-26)
- `src/routes/result.tsx` commit `f71130f7acb9cce077b238cc1277d77803db11f2`: reduced mobile padding and typography in the three result-stat cards so Correct/Incorrect/Skipped labels fit more comfortably on narrow phones. Added safe word wrapping for long question and option text. Score calculations and answer-review logic are unchanged.
- `src/routes/admin.tsx` commit `66f35e0933a9b1eae80b555ca12e918cd42ca078`: made the horizontally scrollable live-exam results table a named, keyboard-focusable region; added explicit column scopes. Data and ranking logic are unchanged.
- Current CI for these two latest commits must be checked before treating them as verified. Previous latest checkpoint `8b1738ac3dd51c8f74e0ecaf183353b384882828` passed Build, TypeScript, Lint and Unit Tests (run `45697024844`).
- Real-device and browser visual QA remain outstanding; this is a source-level narrow-width refinement, not a claim of device verification.


## Admin CQ grading mobile refinement (2026-11-26)
- Confirmed GitHub Actions run `45697629839` for checkpoint `f8740083f31254b4e5ad048e12d64c35d4241436` completed successfully. The immediately preceding Result and Admin table commits (`f71130f`, `66f35e0`) also completed successfully; Build, TypeScript, Lint and Unit Tests passed.
- `src/routes/admin.tsx` commit `454a0ceae217f2b926def3b6f03bc677ffb9dfa4`: redesigned CQ submission entries as narrow-width-safe semantic article cards; grouped student/submission metadata; made file-open actions explicit non-submit buttons; added visible labels for marks and teacher feedback; preserved existing signed-URL and grading handlers.
- `src/styles.css` commit `a332ddf847b75b362516678f0f11e87871e295f9`: added responsive single-column grading form on mobile, status pills for pending/graded submissions, dark-mode contrast, and safe text wrapping. No grading rules, database queries, or schema changed.
- The two new Admin commits require their own CI completion check. No real-device visual testing has been performed. No merge or Production deployment was performed.


## Admin keyboard navigation and student directory refinement (2026-11-26)
- Confirmed runs `45697936399`, `45697966033`, and `45697993893` completed successfully; Build, TypeScript, Lint, and Unit Tests passed for all three CQ grading changes.
- `src/routes/admin.tsx` commit `b3899ddc92cda42bbd0bdfcd10f9b1a0bf5a56f4`: added explicit horizontal tablist orientation and Home/End keyboard navigation while preserving left/right arrow navigation and roving tab focus.
- `src/routes/admin.tsx` commit `615881aa89adca886113ebf63163f1d3fc6689ef`: converted Registered Students into semantic, responsive article cards with clear heading hierarchy, phone display, and optional school/group details; removed the fallback raw user ID from the visible student card.
- `src/styles.css` commit `0bbfb6e452dfb6d16d7b945676342ebc2f19aa2c`: added responsive student card and dark-mode styling.
- The new commits require CI verification. No physical-device visual testing has been performed. No merge or Production deployment was performed.


## Exam upload accessibility review (2026-11-26)
- Reviewed the exam question navigator, answer-option controls, live exam entry cards, and CQ upload flow. The MCQ question navigator already exposes question status and current position to assistive technology; answer options expose selected state.
- `src/routes/cq-upload.tsx` commit `c40684b464d80bf24522bf101c604ba4fa66240d`: changed the CQ file input from `display:none` to a visually-hidden but keyboard-focusable input; added a visible focus outline to its wrapping label and explicit `type="button"` to the upload action. File validation and upload logic remain unchanged.
- The CQ upload accessibility change requires CI verification. Browser/keyboard and real-device manual testing has not been performed.


## App-wide dark-mode and form accessibility pass (2026-11-26)
- Confirmed CQ upload accessibility CI run `45698392851` completed successfully: Build, TypeScript, Lint, and Unit Tests all passed.
- `src/routes/leaderboard.tsx` commit `a25a90a3e855248d3e35a3aeece4f4323acc0478`: added dark-mode surfaces, borders, and readable foreground/muted text for the leaderboard intro, exam picker, select control, and empty state. Query and selection behavior unchanged.
- `src/routes/register.tsx` commit `9a25ad8bb617ca7afb4e00841b44e9c111fb10a5`: exposed the selected email/phone registration mode using `aria-pressed` on the existing toggle buttons. Registration and authentication behavior unchanged.
- These two changes require CI verification. Responsive work remains source-reviewed; no real browser, keyboard session, or physical-device visual check has been performed.


## Live leaderboard dark-mode contrast refinement (2026-11-26)
- `src/styles.css` commit `0da83e5973805e4590dae136edbffe5c6374e885`: added dark-theme contrast for the reusable live leaderboard panel, header, student cards, current-student highlight, rank badges, and score labels. No ranking data or query behavior changed.
- Combined with leaderboard page dark-mode classes (`a25a90a`) and registration toggle `aria-pressed` support (`9a25ad8`).
- CI for these latest UI changes is pending. No real browser or physical-device visual check has been performed.


## Subject, chapter, and exam mobile overflow audit (2026-11-26)
- Confirmed CI run `45698810971` completed successfully: Build, TypeScript, Lint, and Unit Tests all passed.
- `src/routes/exam/mcq.tsx` commit `6b0d8463b587f4e629a0281775d9aca429a97a90`: question text and option labels now allow long English/Bangla content to wrap instead of forcing horizontal overflow. Added explicit `type="button"` to the affected exam controls. Selection, navigation, timing, autosave, and submission logic unchanged.
- `src/routes/subjects.chapters.tsx` commit `8585534e78aaf09a8c9ecf67eafe59e581d3cfa2`: long chapter titles can wrap within narrow chapter cards.
- Reviewed subject/chapter layouts and existing responsive/dark-mode CSS; the app already has dedicated small-screen and dark-theme rules for subject and chapter cards.
- Latest exam/chapter changes require CI verification. No real browser, screen-reader, or physical-device test has been performed.


## CQ and chapter mobile audit continuation (2026-11-26)
- Confirmed CI run `45699124584` for the previous status checkpoint passed Build, TypeScript, Lint, and Unit Tests.
- `src/routes/exam/cq.tsx`: removed a stray literal escaped-newline sequence between the page wrapper and content container that could render as visible text. Added safe wrapping for long CQ stems and part text on narrow screens.
- `src/routes/cq-upload.tsx`: selected-file rows now use a composite key so two files with the same filename do not collide in React; long filenames wrap within the mobile layout. File validation, upload, cleanup, and submission behavior are unchanged.
- `src/routes/subjects.chapters.$chapterId.tsx`: chapter titles and question-set names now wrap safely on narrow screens. Query/count and exam navigation behavior are unchanged.
- Commits: `934910c3a538557f6e4d2f221b3207f636ca3dd2`, `12bc2d8aed982799a21cde9a0e18e312c38ae909`, `83fe80f6d7dbd3833d3c1cd1f60884032b1cb1a3`, `26babeeedae286a9b40a22c5db7524424cb76f3e`.
- GitHub Actions run `45699596385` completed successfully for the latest status checkpoint (`73d5b28`): Install, Build/route generation, TypeScript, Lint, and Unit Tests all passed. The CQ page cleanup commit run `45699556595` also completed successfully; the chapter-mode and upload commits passed all four checks in runs `45699502721` and `45699497315`.
- No browser, screen-reader, or physical-device visual testing has been performed. No exam scoring/submission logic, database schema/data, auth, production config, or deployment target was changed.
- No merge to `main` or intentional Preview/Production deployment was performed.
- Next: verify latest CI; continue auditing MCQ result/review and remaining admin table responsiveness, then refresh this status file. Real-device checks at 320/360/375/390/430px remain outstanding.


## Result and admin responsive audit (2026-11-26)
- `src/routes/result.tsx`: added dark-mode-specific contrast for correct/incorrect summary cards, answer-review answer states, and leaderboard rank badges. No score calculation, result retrieval, leaderboard query, or review data behavior changed.
- `src/routes/admin.tsx`: long MCQ question text and chapter titles now wrap inside their rows; chapter MCQ counts remain fixed-width, and long student names in the live results table can wrap rather than force extra width. Existing horizontally scrollable live-results table and keyboard-focusable region retained.
- Commits: `9a9aa5e5371710674ba33c1082e2228e33610c21` (result dark mode), `1fc3eabf1d9513cd297c3a595c06ac5040a0010d` (admin row wrapping).
- Result dark-mode commit CI run `45699954511` completed successfully: Install, Build/route generation, TypeScript, Lint, and Unit Tests all passed. Admin row wrapping commit run `45699990828` had all five verification steps pass; the workflow job was still completing its final cleanup at the last check.
- No browser/physical-device visual testing or screen-reader testing has been performed. No exam scoring/submission behavior, Supabase schema/data, auth, production settings, or deployment target changed.
- No merge to `main`, manual deployment, or promotion was performed.
- Next: verify CI for the result/admin commits; continue review of form semantics, button types, keyboard focus, and remaining responsive layouts. Device-width checks at 320/360/375/390/430px remain outstanding.


## Mobile control semantics and CQ upload spacing (2026-11-26)
- `src/routes/exam/mcq.tsx`: added explicit `type="button"` to the practice-mode toolbar submit control and answer-option controls, preventing accidental implicit form submission if the surrounding layout is later embedded in a form. Existing answer selection, timing, navigation, and submit handlers are unchanged.
- `src/routes/admin.tsx`: marked the MCQ question-bank delete action as an explicit non-submit button. Delete handler and confirmation flow are unchanged.
- `src/routes/cq-upload.tsx`: reduced the upload drop-zone padding on narrow phones while retaining the larger spacing from the `sm` breakpoint upward. File selection and upload behavior are unchanged.
- Commits: `0851312ab9d6fe9c7ba83bbe0581b02334a00cdb`, `27be4f0f0c53ff1f5eb5d229fc9206ffc70c98ce`, `12aff2c8af1174e9a4ba4ec8052f7288f2231321`.
- Latest confirmed verification before these changes: GitHub Actions run `45700097307` completed successfully for commit `2b5e4243ddf6a7b1f9599e38add673da7a90de57` (Install, Build/route generation, TypeScript, Lint, Unit Tests).
- The three new UI commits and this status update require CI verification. No scoring/submission logic, database, auth, production configuration, or deployment target changed. No merge or Production deploy was performed.
- Browser/physical-device visual checks at 320/360/375/390/430px and screen-reader testing remain outstanding.
- Next: verify latest CI, review the branch diff and remaining site-shell keyboard/focus behavior, then continue responsive and dark-mode source review. Do not merge or deploy.


## Account-sheet keyboard focus continuation (2026-11-26)
- `src/components/site-shell.tsx`: mobile profile triggers now have a dedicated focus reference. Closing the account sheet with Escape or tapping the backdrop returns keyboard focus to the mobile trigger; Escape on desktop continues to return focus to the desktop account trigger. Added explicit button types to the language toggle and desktop logout control. Authentication, logout, routing, and account-menu contents are unchanged.
- Commits: `8d24061a7b8de3e4358d5fe186ef2a7cf07ed15e`, `fbf38277ebc1cbf90cbc8e7ce9c9f9b42bf8997c`.
- The mobile-control and CQ upload refinements were committed immediately before this pass. CI for these commits and this status update is pending; confirm the newest run before considering the branch head verified.
- Branch comparison at the last check: 82 commits ahead of `main`, 0 behind. The two account-sheet commits increase the ahead count; no merge or deployment was performed.
- Vercel deployment-history inspection returned HTTP 403 (not authorized) for this session, so current Preview history could not be independently confirmed. No Vercel deployment action was requested or performed.
- Real-browser/physical-device testing, keyboard walkthrough, and screen-reader checks remain outstanding.


## Final verification — account-sheet focus fix (2026-11-26)
- GitHub Actions run `45700883882` completed successfully for commit `fbf38277ebc1cbf90cbc8e7ce9c9f9b42bf8997c`: Install dependencies, Build/route generation, TypeScript, Lint, and Unit Tests all passed.
- GitHub Actions run `45700858824` completed successfully for commit `8d24061a7b8de3e4358d5fe186ef2a7cf07ed15e` with all five checks passing.
- The CQ upload / explicit button-type commits also passed all five checks: runs `45700716919`, `45700690070`, `45700680254`, and `45700671936` are completed successfully.
- Latest code checkpoint is verified. This documentation-only update will trigger the normal branch verification workflow; check that run on the next continuation if needed.

## Continued responsive and accessibility audit (2026-11-26)
- Verified latest branch workflow run `45701024203` completed successfully for commit `17a27216ff71232e2fbff2f7b98ce3898c81294f`. Install dependencies, Build/route generation, TypeScript, Lint, Unit Tests, and workflow cleanup all passed.
- Re-reviewed the MCQ question navigator and timed/live exam controls: navigation buttons have explicit button types and current/answered state; timers and answer progress expose semantic values. No scoring, autosave, timing, or submission code was changed.
- Re-reviewed CQ question rendering and CQ upload validation/cleanup. The accepted upload types include JPEG, PNG, WEBP, and PDF, with a 10-file limit and 10 MB per-file limit. Updated the visible file-type guidance to include WEBP and connected the file input to its visible help text using `aria-describedby`.
- Re-reviewed result answer review and added `role="region"` to its existing accessible name so assistive technologies can expose it as a named region. No result calculations or answer data changed.
- Re-reviewed Admin tabs, keyboard arrow/Home/End navigation, focusable live-results table, CQ grading controls, and dark-theme styles. Existing tab state, grading handlers, database calls, and tables remain unchanged in this pass.
- Re-reviewed site-shell account-sheet Escape handling, focus restoration, focus trapping, mobile bottom navigation, and page scroll progress semantics. No auth or navigation behavior was changed.
- New commits: `e333b4f218c31ddfb51575b68f30a0c8740fec7c` (CQ upload guidance/input description), `b34e42fb7e54875c91655405c2f6581958ca9e29` (named answer-review region).
- CI for the two new UI commits and this documentation update must be checked before declaring the latest branch head verified.
- Device/browser visual checks at 320/360/375/390/430px, interactive keyboard walkthrough, and screen-reader testing remain outstanding; source review does not replace these checks.
- Vercel deployment listing returned HTTP 403 (not authorized) in this session. No deployment, merge, production configuration, Supabase data/schema, authentication, or exam business-logic changes were made.
- Branch was 86 commits ahead of `main`, 0 behind before the two new code commits; re-check branch comparison after CI.
- Next: verify CI for the latest code/status commits, continue remaining route-level contrast/overflow review, and perform real viewport/device QA when a browser/device is available. Do not merge or deploy.

## CI recovery and latest checkpoint (2026-11-26)
- A subsequent account-sheet focus-trigger edit introduced a missing closing brace in the mobile Profile button JSX. GitHub Actions runs `45701421281`, `45701451713`, and `45701458127` failed at the build step with that same parser error; TypeScript, lint, and tests were skipped in those runs.
- Corrected the malformed JSX in commit `3d4dabf1428339a3cd9f163db6fb68cd7beaa2b2` (`Fix account trigger JSX and focus tracking`). No navigation/auth behavior or business logic changed beyond correctly wiring focus restoration to the activating trigger.
- Latest verification run `45701553993` completed successfully for `3d4dabf1428339a3cd9f163db6fb68cd7beaa2b2`: Install, Build/route generation, TypeScript, Lint, Unit Tests, and workflow cleanup all passed.
- CQ upload accessibility/content correction commit: `e333b4f218c31ddfb51575b68f30a0c8740fec7c`; its build passed in run `45701413424`. Result answer-review region commit: `b34e42fb7e54875c91655405c2f6581958ca9e29`; its own build run was affected by the separate site-shell syntax error above, and the corrected combined branch head now passes run `45701553993`.
- Current branch comparison: 92 commits ahead of `main`, 0 behind. No merge or deployment was performed.
- This status-document update will trigger another CI run; verify it on the next continuation. Real viewport/device checks at 320/360/375/390/430px, full keyboard walkthrough, and screen-reader testing remain outstanding.

## Account-sheet focus-origin refinement and CI recovery (2026-11-26)
- `src/components/site-shell.tsx`: the account sheet now remembers the exact button that opened it (desktop account trigger, mobile header trigger, or mobile bottom-navigation Profile button). Escape and backdrop dismissal return focus to that same opener; the triggers expose their expanded state with `aria-expanded`. This is a keyboard/accessibility refinement only; authentication, logout, routing, and account state behavior are unchanged.
- Commits: `2a21e7ce45138cdcee873c8f9a672a47abffd796`, `6b041f1961436f30f16980f4ef37920c71d3a9b9`, and corrective JSX fix `3d4dabf1428339a3cd9f163db6fb68cd7beaa2b2`.
- CI runs `45701417210`, `45701421281`, `45701451713`, and `45701458127` failed at Build because the initial focus-tracking edit had a malformed JSX attribute. The malformed className expression and missed authenticated mobile trigger handler were corrected in `3d4dab`.
- Recovery verification run `45701553993` completed successfully for `3d4dabf1428339a3cd9f163db6fb68cd7beaa2b2`: Install dependencies, Build/route generation, TypeScript, Lint, and Unit Tests all passed.
- The CQ upload guidance/input-description commit `e333b4f218c31ddfb51575b68f30a0c8740fec7c` also passed CI run `45701413424`. The answer-review region change `b34e42fb7e54875c91655405c2f6581958ca9e29` was included in a failed build run caused by the same transient JSX syntax issue; it is included in the later successful recovery build.
- Branch comparison before this documentation update: 92 commits ahead of `main`, 0 behind. No merge, deployment, production configuration, Supabase data/schema, authentication, or exam scoring/submission behavior was changed.
- Visual checks at 320/360/375/390/430px, a live keyboard walkthrough, and screen-reader testing remain outstanding. Source review and CI do not replace those checks.
- Next: continue targeted route-level contrast/overflow review; verify this documentation commit's CI. Do not merge or deploy.

## Route status and keyboard-scroll accessibility pass (2026-11-26)
- `src/routes/dashboard.tsx`: the horizontally scrollable recent-exam-history table wrapper is now a named region with `tabIndex={0}` and a visible focus outline, so keyboard users can focus and scroll the table on narrow screens. The loading skeleton now exposes a polite status message.
- `src/routes/exams.tsx`: subject-search empty state is exposed as a status; fetch errors are exposed as alerts.
- `src/routes/live-exams.tsx`: the no-scheduled-exams state is exposed as a status; fetch errors are exposed as alerts.
- `src/routes/leaderboard.tsx`: leaderboard loading is exposed as a named status and fetch errors as alerts.
- No route navigation, exam availability, attempt selection, query, leaderboard, auth, data, or submission logic changed. No dependencies were added.
- Commits: `ec09011d8662bf18c5e214d54477e486feda5f03` (Dashboard), `16bd974f4c444810b1f9818247ad785de6349f76` (Practice Exam), `e2621092af8539c49aee8388cea76efde156603f` (Live Exams), `4e1d0eb0c689516b8535cb7a9a6e0709f0f1a6bd` (Leaderboard).
- These commits and this status update require CI verification. The latest verified pre-pass checkpoint was `cf54d679b708d7ee31c8e4b017ff273c82ecc7fe` with all five CI checks passing in run `45701683707`.
- Browser/device viewport QA at 320/360/375/390/430px, real keyboard scrolling, and screen-reader testing remain outstanding. No merge, Preview creation, or Production deployment was performed.

## Admin and CQ loading/error announcement refinement (2026-11-26)
- src/routes/admin.tsx: the top-level Admin data-load error now uses role=alert; expanded Live Exam results loading now uses a polite status announcement. Existing query, retry, grading, and exam-management behavior is unchanged.
- src/routes/exam/cq.tsx: CQ question loading skeleton now exposes a named status, and the fetch-error panel is announced as an alert. Retry behavior and CQ content queries are unchanged.
- Commits: 242687f84bbb3dc16af9ffecb47c3a4de264e604 (Admin) and 34f2b3e141ce28152cbb25dd5f5c243c3ab9038e (CQ route).
- Latest pre-change route accessibility CI runs 45702023154, 45702026986, 45702035102, and 45702042117 completed successfully for Dashboard, Practice, Live Exams, and Leaderboard respectively; project-status update run 45702099646 also completed successfully.
- Admin and CQ code verification is complete: runs 45702367077 and 45702371614 both passed all five checks. The subsequent documentation-only update has no new application-code changes. Device/browser viewport checks at 320/360/375/390/430px, keyboard walkthrough, and screen-reader tests remain outstanding.
- No business logic, scoring, answer visibility, Supabase data/schema/RLS, auth, or dependencies changed. No merge or deployment was performed.
- Final verification: GitHub Actions run 45702415361 completed successfully for the documentation checkpoint 3aa1eff39e7e08340f472b8c5381a2314b5ca2cb; Install, Build/route generation, TypeScript, Lint, and Unit Tests all passed. Admin commit run 45702367077 and CQ route commit run 45702371614 also completed successfully with all five checks passing.
- Latest branch comparison after the final status-doc correction: 103 commits ahead of main, 0 behind. No merge or deployment was performed.


## Login and registration accessibility continuation (2026-11-26)
- `src/routes/login.tsx`: the login form now exposes its submission/verification busy state through `aria-busy`, allowing assistive technology to identify the form while authentication is processing. Existing sign-in paths and navigation are unchanged.
- `src/routes/register.tsx`: the registration form now exposes its busy state; the email/phone method selector is a named group; the SMS OTP input is required. Existing registration, OTP, Supabase calls, and authentication behavior are unchanged.
- Commits: `ec649b9863d468a8c83be20d3d36eb327de63a93` (Login) and `297cd136d8d0f3391fa5395293a28ed01c6e3278` (Registration).
- CI for these two application commits is running; verify the latest branch workflow before marking them passed. No dependencies, database/schema, auth configuration, or exam logic changed.
- Source review confirms responsive auth form rules and existing subject/chapter wrapping/focus styles. No browser-based or physical-device visual checks have been performed; 320/360/375/390/430px checks, keyboard walkthrough, and screen-reader testing remain outstanding.
- Branch remains `feature/mobile-nav-refinement`; no merge, Production deployment, or database modification was performed.


## Subject and chapter loading/error accessibility continuation (2026-11-26)
- `src/routes/subjects.chapters.tsx`: chapter-list loading skeleton is now a polite named status; chapter-query failures are exposed as alerts.
- `src/routes/subjects.chapters.$chapterId.tsx`: chapter-mode loading is now a polite named status; missing-chapter/query failures are exposed as alerts. Existing queries, chapter selection, links, and exam-mode behavior are unchanged.
- Commits: `b0a33a5e0dd25ff2970cd62d645fa290a78022bf` (Chapter mode) and `1c96def869b5ac634fb726a05cdf86240c947b51` (Chapter explorer).
- CI for these commits, the Login/Registration commits, and this status update must be checked before marking this checkpoint verified. No dependencies, database/schema, authentication, scoring, or submission logic changed.
- Visual QA at 320/360/375/390/430px, keyboard walkthrough, and screen-reader testing remain outstanding. No merge or Production deployment was performed.


## Practice and live-exam loading accessibility continuation (2026-11-26)
- `src/routes/exams.tsx`: the practice subject skeleton now announces loading through a named polite status region.
- `src/routes/live-exams.tsx`: the live-exam list skeleton announces loading; the shared leaderboard loading and error messages are exposed as status/alert regions. Existing exam queries, rankings, and participation flows are unchanged.
- Commits: `2bf78c2cb103e8163dd7eadaff063461616e77bc` (Practice hub) and `b3e8d25f72c248666be28777d3f13dcb26166530` (Live exams).
- CI: practice hub run `45703201313` was in progress at the time of this note; confirm both application commits' checks before marking this checkpoint verified. The previous Login, Registration, Chapter Explorer, and Chapter Mode commits all passed CI.
- No dependencies, schema/database, authentication configuration, exam scoring/submission logic, or production deployment changed. No browser or physical-device visual checks have been performed; responsive viewport, keyboard, and screen-reader QA remain outstanding.


## Subject explorer scheduled-exam state refinement (2026-11-26)
- `src/routes/subjects.tsx`: the scheduled live-exam section now exposes its data-fetching busy state, announces loading politely, distinguishes query failures with an alert, and announces the genuine empty state. This prevents the page from briefly presenting “no scheduled exams” while its query is still loading. Existing subject navigation, exam selection, joining/resuming, and result links are unchanged.
- Commit: `cc19b767a878159943f69cfc77ba34485e02de8e`.
- Prior practice/live-exam accessibility commits passed their CI runs: `45703201313` and `45703228450`; status checkpoint `45703269886` also passed. Subject explorer CI is pending and must be checked before treating this change as verified.
- No dependencies, schema/database, authentication, exam scoring/submission logic, or production deployment changed. Responsive browser/device checks, keyboard walkthrough, and screen-reader testing remain outstanding.


## Reduced-motion and subject-state accessibility continuation (2026-11-26)
- `src/routes/subjects.tsx`: scheduled live exams now show an announced loading state while the query is pending, a distinct alert when the query fails, and a status for a genuine empty result. The section exposes `aria-busy`; no exam or subject business logic changed. Commit: `cc19b767a878159943f69cfc77ba34485e02de8e`.
- `src/components/site-shell.tsx`: Back-to-top now uses immediate scrolling when the user requests reduced motion, while retaining smooth scrolling for other users. Navigation destinations and layout are unchanged. Commit: `d01d82c50545f5b89b87fd69a5d2724ce669f08e`.
- Practice and Live Exam loading refinements previously passed CI (runs `45703201313`, `45703228450`); CI for the Subject Explorer and reduced-motion changes is pending and must be checked before marking verified.
- No dependencies, database/schema, auth, exam scoring/submission logic, or production deployment changed. Browser/device visual QA at 320/360/375/390/430px, keyboard walkthrough, and screen-reader testing remain outstanding.


## Leaderboard announcement and final CI checkpoint (2026-11-26)
- Confirmed GitHub Actions run 45703615674 passed all verification steps for the site-shell reduced-motion update; run 45703635952 also passed for its status-document checkpoint.
- `src/routes/leaderboard.tsx`: added a polite live announcement to the existing loading status and exposed the genuine no-published-results state as a status region. Exam selection, ranking query, and result rendering are unchanged.
- Dashboard source review: statistics remain skeletoned while attempts load; loading/error/empty result states are distinguished; the recent-history table remains keyboard-focusable and horizontally scrollable. No additional change was justified in this pass.
- Leaderboard announcement commit: `40bd71b1d4befce08157a0bb54a3c5c274c03ade`. Its CI and this documentation checkpoint require verification.
- No database/schema, authentication, scoring, answer visibility, dependencies, merge, or deployment changes. Real-device viewport checks (320/360/375/390/430px), keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify CI for the leaderboard and documentation commits, then continue remaining route/component audit. Do not merge or deploy.


## CQ practice and upload state announcements (2026-11-26)
- `src/routes/exam/cq.tsx`: the genuine no-question state is now exposed as a status region; question query/loading/error behavior and content remain unchanged. Commit `bcfe484fbffcb1e7896f7fdb5dfbb5e59cba19ef`.
- `src/routes/cq-upload.tsx`: the upload panel exposes its busy state during submission, and the successful-submission confirmation is announced politely. File validation, Storage uploads, cleanup, submission insert, and auth behavior are unchanged. Commit `de2e62236c6bf06b2bbec49e22373f4f2249409a`.
- CI for the Leaderboard, CQ practice, CQ upload, and this status checkpoint must be confirmed before calling the latest branch head verified. The reduced-motion and previous status checkpoint runs `45703615674` and `45703635952` both passed.
- No database/schema, auth, exam scoring, answer visibility, dependencies, merge, or deployment changes. Browser/device checks at 320/360/375/390/430px, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify the latest CI runs, continue the remaining admin and shared-component audit, and keep all work on `feature/mobile-nav-refinement`. Do not merge or deploy.


## Admin empty-state and loading accessibility pass (2026-11-26)
- `src/routes/admin.tsx`: the Admin statistics area now exposes its query loading state with `aria-busy`; empty MCQ, chapter, live-exam, student, CQ-submission, and no-participant result states are announced as status messages. Admin queries, permissions, CRUD handlers, grading, and exam behavior remain unchanged.
- Commits: `351091e7856544b74c1209e5995808f1cc9f1515` (Admin stats and most empty states) and `78d4c434f4d9b3f32e9704551d820f4bf568a828` (Live Exam empty state).
- CI runs `45704149560` (Leaderboard), `45704177130` (Leaderboard status checkpoint), `45704240878` (CQ practice empty state), and `45704248158` (CQ upload busy/success state) all completed successfully: build/route generation, TypeScript, lint, and unit tests passed.
- Admin commits and this status update require their own CI verification. No database/schema, auth, exam scoring, answer visibility, dependencies, merge, or deployment changes. Real-device viewport QA (320/360/375/390/430px), keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify Admin and latest status-document CI, then continue the shared-shell/remaining-route review. Do not merge or deploy.


## Admin loading-to-empty transition correction (2026-11-26)
- Confirmed workflow run `45704416727` completed successfully for the previous project-status checkpoint; Install, Build/route generation, TypeScript, Lint, and Unit Tests passed.
- Further source review found that Admin empty messages could render while the initial admin query was still pending because undefined data was treated as an empty collection. Corrected MCQ, Chapter, Live Exam, Student, and CQ Submission empty-state guards to require `!isLoading` and a successful `data` object before announcing an empty result.
- Commit: `bbd8c18f5e5fe35170ae66aa5584513abe60481f`. This prevents false “no records” announcements during loading and after failed/undefined data; query and CRUD logic are unchanged. Its CI and the status-doc checkpoint must be verified.
- No database/schema, auth, exam logic, dependencies, merge, or deployment changes. Browser viewport QA, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify CI and continue targeted responsive/focus audit. Do not merge or deploy.


## Dashboard empty-history announcement (2026-11-26)
- `src/routes/dashboard.tsx`: the genuine no-exam-history panel is now exposed as a status region for assistive technology. Existing loading, error/retry, statistics, chart, and history behavior are unchanged.
- Commit: `2bffb954d04db822738825e49a2da875d2326f39`. CI must be confirmed for this and the preceding Admin loading-to-empty guard.
- Admin empty-state correction `bbd8c18f5e5fe35170ae66aa5584513abe60481f`: MCQ, Chapter, Live Exam, Student, and CQ Submission empty messages now require the initial query to finish successfully, preventing false empty announcements during loading.
- No database/schema, auth, exam scoring, dependencies, merge, or deployment changes. Browser viewport QA, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify CI for Admin, Dashboard, and the status checkpoint; continue remaining page audit. Do not merge or deploy.


## Desktop nested-route navigation state (2026-11-26)
- `src/components/site-shell.tsx`: desktop navigation now keeps Subjects active on nested subject/chapter routes and Progress active on the Result page, matching the existing mobile navigation behavior. No routes, permissions, or navigation destinations changed.
- Commit: `f1d591a5a6e3dde3643e268c762828689bbcab9c`. CI is pending; verify before marking this change complete.
- Confirmed Dashboard empty-history commit run `45704710886` and status checkpoint run `45704734853` both passed Build/route generation, TypeScript, Lint, and Unit Tests.
- No database/schema, authentication, exam scoring, dependencies, merge, or Production deployment changes. Real browser/device viewport checks, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify the desktop navigation commit and this documentation checkpoint, then continue route and shared-style review. Do not merge or deploy.


## Result-page loading and error announcements (2026-11-26)
- `src/routes/result.tsx`: result loading skeleton is now a named polite status, query failures are announced as alerts, and a missing result is exposed as a status. Existing result queries, scoring, answer review, and retry behavior are unchanged.
- Commit: `eb35af66b50ef9470c4c931980848803faceb8b7`. CI is pending; verify the latest application and documentation runs before marking this checkpoint complete.
- Desktop nested-route navigation commit: `f1d591a5a6e3dde3643e268c762828689bbcab9c`; Subjects remains active on chapter routes and Progress remains active on Result.
- No database/schema, authentication, exam scoring, dependencies, merge, or Production deployment changes. Browser/device viewport checks, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify CI, continue the remaining route audit, and keep all changes on `feature/mobile-nav-refinement`. Do not merge or deploy.


## Chapter and result empty-state announcements (2026-11-26)
- Confirmed Result-page accessibility commit `eb35af66b50ef9470c4c931980848803faceb8b7` passed CI run `45705286868`; the desktop navigation status checkpoint also passed run `45705219086`.
- `src/routes/subjects.chapters.tsx`: genuine no-chapters and no-search-match states now use status semantics.
- `src/routes/subjects.chapters.$chapterId.tsx`: the no-MCQ-in-this-chapter state now uses status semantics.
- `src/routes/result.tsx`: empty live-exam leaderboard message now uses status semantics.
- New commits: `fe775d4c4180532bfb9b1200cb79eb4e84771478`, `a337ea8fd3b9d1e83bd654006e5eece5314a57c2`, and `8a5240713d8840cf887542fa8341524be1b0a9d9`. CI is pending for these updates and this documentation checkpoint.
- Existing route queries, navigation, question sets, scoring, leaderboard data, and authentication remain unchanged. No database/schema, dependencies, merge, or Production deployment changes.
- Browser/device checks, keyboard walkthrough, and screen-reader testing remain outstanding. Next: verify CI and continue route audit; do not merge or deploy.


## CI confirmation and targeted Admin/shared-shell audit (2026-11-26)
- Confirmed GitHub Actions runs `45705550774`, `45705567441`, `45705586051`, and `45705603190` all completed successfully. Install, Build/route generation, TypeScript, Lint, and Unit Tests passed in each run.
- Reviewed the latest `src/routes/admin.tsx` grading/submission area: marks range validation (0–100), feedback capture, loading/error handling, successful refresh, accessible form labels, responsive submission cards, and genuine empty-state guard are present. Existing grading handlers and data access were left unchanged.
- Reviewed shared navigation source for nested-route active state, account-sheet focus restoration, keyboard focus styling, and reduced-motion handling. Reviewed the global stylesheet's reduced-motion overrides and narrow-screen overflow containment. No additional source change was justified by this targeted pass.
- Latest confirmed branch comparison: `feature/mobile-nav-refinement` is 137 commits ahead of `main`, 0 behind. No merge, Preview request, Production deployment, production configuration, database/schema, authentication, or exam-logic changes were made.
- Browser/device visual QA at 320/360/375/390/430px, keyboard walkthrough, and screen-reader testing remain outstanding; source review and CI are not substitutes.
- Next: continue reviewing remaining route-specific loading/empty/error states and accessibility; use an actual browser/device for visual QA when available. Keep changes on this feature branch and do not merge or deploy.


## Live-exam leaderboard empty-state accessibility (2026-11-26)
- Source review of remaining routes found the per-exam leaderboard's genuine “No submitted results yet” message was not exposed as a status region, even though its loading and error states already used status/alert semantics.
- `src/routes/live-exams.tsx`: added `role="status"` to that empty-result message. Live-exam queries, ranking data, exam visibility, joining/resuming and scoring behavior are unchanged.
- Commit: `cda22eec53a5a61be058eb1f9fd81d6002275767`; CI must be checked before marking verified.
- Confirmed runs `45705550774`, `45705567441`, `45705586051`, and `45705603190` all passed Build/route generation, TypeScript, Lint and Unit Tests.
- Branch head changed during this session to `d436461b8df0f72387abced7830983b068ad585b` before this change was applied; re-fetched the latest file and applied the update on the same feature branch. Re-check branch head after this checkpoint.
- No database/schema, auth, exam logic, dependencies, merge, or Production deployment changes. Browser/device visual QA and keyboard/screen-reader walkthroughs remain outstanding.
- Next: verify CI for this update and its status checkpoint; continue auditing route/component states and responsive/dark-mode behavior. Do not merge or deploy.


## Leaderboard accessibility verification and route audit (2026-11-26)
- Confirmed GitHub Actions run `45705924692` passed for live-exam leaderboard empty-state accessibility commit `cda22eec53a5a61be058eb1f9fd81d6002275767`: Build/route generation, TypeScript, Lint, and Unit Tests all passed.
- Confirmed status-document checkpoint run `45705948314` passed for commit `08207ba2f9d8723d21f6c9664eea65817bdbf121`.
- Additional source review of `leaderboard.tsx`, `result.tsx`, `dashboard.tsx`, `subjects.tsx`, chapter routes, homepage and Admin found existing loading/error/empty-state semantics and responsive table/focus handling in the reviewed areas. No further change was justified in this pass; no app code changed after the verified live-exam fix.
- Current branch head: `08207ba2f9d8723d21f6c9664eea65817bdbf121`; comparison: 140 commits ahead of `main`, 0 behind.
- No merge, Production deployment, database/schema, authentication, exam scoring/answer-visibility, or dependency changes. Browser/device visual QA at 320/360/375/390/430px, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: continue auditing remaining routes/components and perform visual/keyboard checks when a real browser/device is available. Do not merge or deploy.


## MCQ exam state announcements (2026-11-26)
- Confirmed GitHub Actions run `45706179452` completed successfully for the previous status checkpoint `9f3845a7b37c0c0177423367ac12b81f10604809`: Install, Build/route generation, TypeScript, Lint, and Unit Tests all passed.
- Remaining-route source review found `src/routes/exam/mcq.tsx` exposed its initial loading text, query error/no-paper state, and defensive missing-question state without status/alert semantics.
- Added a named polite `role="status"` to the initial MCQ loading state, `role="alert"` to the query/no-paper error state, and `role="status"` to the defensive missing-question state. No question query, exam start, timer, answer selection, autosave, scoring, or submission logic changed.
- Application commit: `f5f5f437127efeb88dc84d6de0ebf0fe61fe0631`; CI must be confirmed before marking verified.
- No dependencies, database/schema, authentication, exam scoring/answer visibility, merge, or Production deployment changes. Browser/device viewport checks, keyboard walkthrough, and screen-reader testing remain outstanding.
- Next: verify this MCQ change and the status checkpoint, continue auditing remaining UI components and route states, and perform visual QA when a real browser/device is available. Do not merge or deploy.


## Root error-boundary accessibility and touch-target pass (2026-11-26)
- `src/routes/__root.tsx`: the root route error fallback now announces its failure message with an assertive alert region. Retry and Home actions now have a 44px minimum height for more reliable touch use. Not-found behavior, routing, error reporting, and application logic are unchanged.
- Commit: `136e0f73c485a0b2a066621234353753565040ee`. CI for this application commit and the following status checkpoint must be confirmed.
- Confirmed CI run `45706343416` passed Build/route generation, TypeScript, Lint and Unit Tests for the MCQ loading/error announcement change; status checkpoint run `45706370020` also passed.
- Reviewed root shell, debug reporter, shared Table/Dialog/Sheet/Tabs/Button primitives. No speculative changes were made to shared primitives. Real browser/device viewport QA, keyboard walkthrough and screen-reader testing remain outstanding.
- No dependencies, database/schema, authentication, exam logic, merge, or Production deployment changes. Continue on this feature branch only.


## Final source-audit checkpoint (2026-11-26)
- Confirmed GitHub Actions run `45706891011` completed successfully for root error-boundary accessibility commit `136e0f73c485a0b2a066621234353753565040ee`: dependency install, application build/route generation, TypeScript, lint, and unit tests all passed. Status-document checkpoint run `45706916107` also passed.
- Completed a final targeted source review of login/registration field labels and OTP controls, CQ upload's keyboard-accessible file picker, CQ/MCQ loading-error-empty states, root error fallback, debug reporter, and shared Table/Dialog/Sheet/Tabs/Button primitives. No further safe, clearly justified code changes were identified in this pass.
- Branch comparison confirms `feature/mobile-nav-refinement` is ahead of `main` and has no commits behind; no merge or deployment was performed.
- The feature branch's latest source and documentation checkpoints have passing CI. This does not replace real-browser visual QA: 320/360/375/390/430px viewport checks, keyboard-only walkthrough, screen-reader testing, and live Supabase-authenticated end-to-end exam flows still require an actual browser/device and suitable test account. Do not claim those were performed.
- No database/schema, production data, authentication configuration, exam scoring/answer-visibility, dependency, merge, or Production deployment changes were made in this session.
- Next: perform the remaining manual browser/device acceptance checks when a real browser/device and test account are available. Only after owner approval may the feature branch be merged or deployed to Production.


## Manual-acceptance readiness and final source review (2026-11-26)
- Reconfirmed CI run `45707270921` for branch head `ce90e7bf38540d1865af7cf895e5e4640f89b4cd`: dependency installation, production build/route generation, TypeScript, ESLint, and unit tests all completed successfully.
- Re-audited the Admin tablist implementation: tabs expose `role=tab`, `aria-selected`, roving `tabIndex`, panel relationships, and ArrowLeft/ArrowRight/Home/End keyboard handling. Reviewed shell navigation labels/current-page state/account-sheet semantics, leaderboard and live-exam loading/error/empty states, result loading/error/empty states, and subject/chapter loading/error/empty states. No confirmed additional source defect was found in this pass; no speculative code changes made.
- Checked recent Vercel deployment records for this branch. They are Preview records (some older records are READY/ERROR); no deployment was requested, promoted, or changed in this session. The latest branch-head commit remains source-verified by GitHub Actions, not visually signed off in a browser.
- Manual acceptance tests still NOT performed: responsive visual checks at 320/360/375/390/430px, keyboard-only end-to-end walkthrough, screen-reader walkthrough, and authenticated Supabase live/practice exam flows. A real interactive browser/device session and a suitable test account are required; source review and CI cannot substitute. No such test account credentials were requested or accessed.
- No application code, dependencies, database/schema/data, auth configuration, scoring, answer visibility, main branch, or Production deployment was changed. Continue on `feature/mobile-nav-refinement`; obtain explicit owner approval before merge or Production release.

## Manual acceptance attempt and environment constraints (2026-11-26)
- Reconfirmed branch head `05f76da46381707dc38950742e7ca5c0bf9e0028`; branch comparison remains 149 commits ahead of `main`, 0 behind. This head changes documentation only; latest application-code commit remains `136e0f73c485a0b2a066621234353753565040ee`.
- Reconfirmed GitHub Actions run `45706891011` for the latest application-code commit completed successfully: install, build/route generation, TypeScript, lint, and unit tests passed. The previous status checkpoint also had a successful run `45706916107`. No newer GitHub Actions result was available for the documentation-only head during this check.
- Located an existing READY Vercel Preview for application commit `136e0f73c485a0b2a066621234353753565040ee` and confirmed its root endpoint responds with HTTP 200 using `curl -I`. Git integration automatically queued Preview builds for documentation-only commits in both linked Vercel projects; each in-progress Preview was canceled before completion. No new Preview became READY, and no promotion or alias assignment was made.
- Attempted to establish a GUI browser test environment. The available Vercel sandbox desktop has no Chromium, Chrome, Firefox, or browser executable installed; package metadata also exposed no immediately available browser package. Therefore viewport checks at 320/360/375/390/430px, keyboard-only browser walkthrough, and visual inspection could not be performed. HTTP 200 is only a reachability check, not a UI acceptance test.
- Authenticated registration/login, practice exam, live exam, and result E2E flows remain untested because no dedicated Supabase test account/session was available or accessed. No credentials were requested or exposed, and no production/test database data was changed.
- The current documentation-only head reports Vercel status checks failing with a build-rate-limit URL for both linked projects; this is a Vercel build quota/plan limitation, not evidence of a failed GitHub Actions application verification. Do not mark these Vercel checks as passed.
- No source-code changes, dependency changes, database/schema/auth changes, merge to `main`, Production deployment, or promotion were made in this acceptance attempt. Continue only when an actual browser/device and a dedicated test account are available; preserve all existing release guardrails.

## Final checkpoint after acceptance-environment investigation (2026-11-26)
- Final branch head at this checkpoint: `cf610de74987032fa54ef7e810e46f42c6e2db02`; comparison: 151 commits ahead of `main`, 0 behind. All commits added in this investigation are documentation-only; application source remains at `136e0f73c485a0b2a066621234353753565040ee`.
- Latest verified application-code GitHub Actions run remains `45706891011` (PASS for install, build/route generation, TypeScript, lint and unit tests). A newer GitHub Actions run for the documentation-only commits was not available in the checks surfaced during this investigation; do not infer a fresh run.
- Combined status for the latest documentation head reports Vercel build-rate-limit failures in both linked projects. Those Vercel checks are not passed. Git-linked Preview builds for documentation-only commits were automatically queued and canceled while still in progress; no new Preview reached READY and no Production deployment/promotion occurred.
- Manual browser, responsive, keyboard, screen-reader, and authenticated Supabase flows remain NOT TESTED for the reasons recorded above. The existing application Preview root returned HTTP 200, which only confirms reachability.

## Browser-based responsive and automated accessibility QA (2026-11-26)
- Reconnected the existing Vercel sandbox desktop and provisioned Playwright Chromium plus its runtime dependencies. This enabled real headless-browser checks against an existing READY Preview; no production environment or data was used.
- Responsive browser matrix: 5 viewport widths (320, 360, 375, 390, 430px) × 7 routes (`/`, `/exams`, `/subjects`, `/live-exams`, `/leaderboard`, `/login`, `/register`) = 35 route/viewport checks against READY Preview commit `a879695f3eea28aa660b58496587d8cd6fdfde84`. All returned HTTP 200, had one main landmark, no horizontal document overflow, and no uncaught page JavaScript errors. Protected exam/subject/leaderboard routes displayed the expected unauthenticated sign-in gate; authenticated content itself was not exercised.
- Keyboard spot checks on the same Preview: 18 sequential Tab stops on the home route showed a solid visible focus outline; mobile account sheet opened from its trigger, initially focused its first action, Tab cycled within the sheet, Escape closed it, and focus returned to the opener. Login/register form controls were reachable and their labels, required state, registration-mode toggle and conditional phone/email fields were checked. This is a targeted keyboard check, not a full keyboard-only walkthrough of every authenticated workflow.
- Automated axe-core checks (WCAG 2.1 A/AA, WCAG 2.1 AA and best-practice tags) on the READY Preview found no violations on home, sign-in gate routes, login, or the other audited routes except one remaining registration-mode button contrast finding. Fixed the inactive Phone registration button foreground in application commit `49cf939061488b37d48678345a0747898c3e85fb`. Axe-core is an automated static accessibility scan; it is not a substitute for testing with an actual screen reader. The Preview for `49cf939` is still QUEUED, so the final contrast fix has CI verification but has not yet been re-audited in a READY Preview.
- Fixed additional axe findings in the same source pass: language toggle accessible name now includes its visible label; sign-in gate now exposes a level-one heading with stronger contrast; scroll-progress widget is grouped in a named region; footer section headings use level-two semantics; login/register brand and eyebrow text contrast was strengthened; registration mode labels use higher-contrast text. Changes are on the feature branch only.
- Confirmed GitHub Actions run `45773600956` for final application commit `49cf939061488b37d48678345a0747898c3e85fb` completed successfully: dependency install, application build/route generation, TypeScript, lint and unit tests all PASS.
- Branch head at this checkpoint: `49cf939061488b37d48678345a0747898c3e85fb`; comparison: 158 commits ahead of `main`, 0 behind. No merge or Production deployment/promotion.
- Still NOT TESTED: real screen-reader walkthrough; full keyboard walkthrough across authenticated pages; Supabase registration/login with a dedicated test account; practice exam start/answer/save/submit/result; live-exam join/resume/submit/result. No test account credentials were available or used; no auth/database writes or user records were created.
- Next: wait for a READY Preview for `49cf939` and rerun the axe registration scan; obtain an owner-provided dedicated Supabase test account for authenticated E2E; perform a real screen-reader session (NVDA/VoiceOver). Keep all changes on this feature branch and do not merge/deploy to Production without explicit approval.


## UDVASH routine-based exam system — started (2026-11-26)
- Created isolated feature branch `feature/udvash-routine-system` from prior branch head `81774ab3b8f24ea06f84471b38ce3998ccc0964f`; no changes to `main`, production, or database.
- Added `docs/UDVASH_ROUTINE_SYSTEM_PLAN.md` defining an additive Model Test 2027 area, preserving existing site design and current MCQ/Live Exam/CQ flows.
- Product architecture: separate program/routine pages and Admin manager; reuse existing MCQ/live exam engines; add routine-linked CQ/media and typed/file-based submissions with grading/feedback. New database work will be additive migrations with RLS/storage policies, not applied to production without explicit approval.
- Schedule source: user-uploaded `BVSSCMT27RoutineScience.pdf` (2 pages). Page 1 contains Step 1 chapter-wise tests; page 2 contains Step 2 (10 MCQ Booster tests) and Step 3 (12 Final Model tests). Exact event rows and dates must be transcribed and checked against the source before publishing; unclear OCR values will not be guessed.
- Existing CQ page currently lists text-only questions from `cq_questions`; existing answer upload accepts up to 10 JPG/PNG/WEBP/PDF files (10 MB each); Admin has CQ submission review and marks/feedback. It does not yet support routine mapping, CQ media, typed answers, or student-facing published CQ grades.
- Next: inspect route registration/navigation and existing Supabase policies; implement the separate student entry page and additive schema design, then Admin schedule/import and CQ workflow. Preserve all existing exam behavior.
- Verification: plan/documentation commit only; no app source changes or tests yet. No production deployment, merge, or database writes.


## UDVASH SSC/Dakhil Model Test 2027 — implementation progress (2026-11-26)
- Active branch: `feature/udvash-routine-system`. Latest application commit at this checkpoint: `a8254835bc2bddb94532a7ed5c8e858835ab1c35`. No merge to `main`.
- Preserved the existing site shell, MCQ practice, Live Exams, result flow, CQ pages and authentication. Added a dedicated Model Test 2027 student area, an Exams-hub entry card, desktop navigation entry, and a separate Admin Routine Manager entry.
- Transcribed the supplied `BVSSCMT27RoutineScience.pdf` into 52 routine events: Step 1 = 30 chapter-wise tests (girls/boys dates and syllabus), Step 2 = 10 MCQ Booster tests (50 marks, 45 minutes), Step 3 = 12 final model tests. The source distinguishes girls/boys dates and notes 16 Dec, 18 Dec, 21 Jan and 21 Feb schedule notices. Step 1 and Step 3 carry printed solve-sheet indicators. Routine data has unit tests for counts, dates and MCQ format.
- Student routes: routine overview with stage/subject filters and batch-specific dates; event detail page; CQ question rendering with private stimulus/diagram images; typed answers per ক/খ/গ/ঘ; up to 10 image/PDF answer files (10 MB each); draft/final submission; returned work can be revised; published marks/part-marks/teacher feedback are shown to students.
- MCQ: Admin can attach existing MCQ bank questions to routine events without duplicating questions or exposing answer keys. Step 2 launches the existing timed MCQ engine with the routine's 45-minute duration; Step 1 and Step 3 can launch linked MCQs in practice mode.
- Admin: separate Routine Manager with event date/syllabus editing, publish/unpublish, CQ JSON bulk import (up to 100, subject matching and duplicate-stem checks), private source/stimulus/diagram image uploads, MCQ linking, typed/file answer review, part-wise and overall grading, return-for-revision and publish-feedback controls. Gemini OCR JSON format and instructions are documented in `docs/GEMINI_CQ_OCR_IMPORT_FORMAT.md`.
- Additive migration: `supabase/migrations/20261126120000_add_udvash_routine_system.sql` creates program/routine/link/media/submission tables, private storage buckets, RLS and storage policies, plus the routine seed data. Security rules restrict student submissions and files to their own published event questions and private answer paths.
- Database safety: migration has NOT been applied to the connected Production Supabase project; a read-only migration-history check confirmed `20261126120000` is absent. Admin Manager displays a migration-pending state until the schema is installed. No Production database writes or user records were created.
- CI: GitHub Actions run `45779436925` for the Admin schedule editor commit is Build PASS, TypeScript PASS, Lint PASS, Unit Tests PASS. (The following minor MCQ type fix is tracked in the next run.)
- Preview QA: Vercel Preview commit `1379cd7d70554e89c57896bc771c23f263d6a085` reached READY. Playwright checked 9 routes at 320/360/375/390/430 px = 45 checks; all returned HTTP 200, one main landmark, no horizontal overflow, no uncaught page errors. Axe on Exams, routine/admin/event auth gates, Login and Register reported 0 violation nodes. Because no disposable authenticated test account was available and Production schema was not changed, authenticated Student/Admin workflows were not exercised.
- Latest-code Preview for `a8254835...` could not be created: Vercel reported its 100-deployments/day API quota. Existing READY Preview remains the tested earlier commit; do not claim the latest source was browser-tested. No CLI fallback is configured in the sandbox.
- No Production deployment, promotion, merge, or database migration was performed.
- Next: confirm latest CI for the final MCQ optional-duration type fix; create a fresh Preview after the Vercel quota resets; apply the migration only to an explicitly approved environment; then run authenticated student/admin end-to-end tests with a disposable test account. Re-check CQ image display, upload, grading, MCQ result flow and existing live exam regression before any release.


## Continuation checkpoint — CI, Preview quota and migration security review (2026-11-26)
- Active branch: `feature/udvash-routine-system`. Latest application implementation remains `a8254835bc2bddb94532a7ed5c8e858835ab1c35`; latest branch head after security-review changes: `8cbb57e12d85882d3665f7af13c928443b885861`.
- Re-read this status document before continuing. Latest branch-head docs CI run `45779675244` completed successfully; dependency install, app build/route generation, TypeScript, lint and unit tests all passed. Application CI run `45779436925` for `a825483` also passed all four verification stages. Earlier intermediate fixes had failed runs, but the subsequent corrected application commit passed.
- Preview attempt for exact latest branch SHA `52962ec38195e68b4e6ad2c0bef203ae8ee4233d` was blocked by Vercel API quota: `api-deployments-free-per-day`, more than 100 deployments/day, retry after 86400 seconds. No latest-code Preview was created; existing READY Preview commits are older. No CLI fallback is configured/available in this workspace. Do not claim the latest branch was browser-tested.
- Reviewed the additive migration `supabase/migrations/20261126120000_add_udvash_routine_system.sql`. Found that row-level ownership policies alone did not prevent a student from supplying grading metadata on insert or changing grade/feedback fields while editing an eligible draft/returned row through the Data API.
- Hardened the un-applied migration with an invoker trigger function that rejects non-admin inserts carrying grading metadata and rejects non-admin updates that change marks, part marks, feedback, grader, graded timestamp or published timestamp. The trigger permits unchanged grading metadata on student edits to returned submissions. Function uses an empty search path and fully-qualified objects. This change is committed in `8cbb57e12d85882d3665f7af13c928443b885861`; SQL execution/behavior still requires validation in an approved isolated database.
- Connected Production project migration history was checked read-only; migration `20261126120000` remains absent. No migration, data write, auth change, Production deployment, promotion or main merge was performed.
- No Supabase development branches currently exist. A temporary Supabase development branch was quoted at **US$0.01344/hour** (approximately US$0.32/day if left running continuously). Creation requires owner approval of this recurring cost. No test accounts were created; no authenticated Student/Admin E2E tests have run.
- Pending: confirm CI for the SQL-only commits; obtain approval to create a temporary Supabase development branch at the quoted hourly cost (or provide another approved staging project); apply and test the migration only there; create disposable Student/Admin users and run the requested CQ/MCQ/upload/grading and regression tests; retry latest Preview after Vercel quota clears; update this document again with actual test outcomes.
- Guardrails remain: no Lovable, no merge to `main`, no Production deployment/promotion, and no Production database changes without explicit approval.


## Free-tier continuation and latest Preview QA (2026-11-26)
- Owner clarified: **do not use any paid service or incur additional charges**. No paid Supabase development branch will be created. The previously quoted Supabase branch compute rate (US$0.01344/hour) is not acceptable under this instruction. The connected Supabase project is the Production project only; its migration history was read-only checked and migration `20261126120000` is still absent. No Production schema/data/auth/storage changes were made.
- Latest verified branch head before this status update: `5c7c800f19cee2637dfbf9794e92dd628ec8d935`. Security-hardening migration commits all passed GitHub Actions:
  - `3f91bd232809e4fd124bd9374713ccad2df62102` — run `45780384585`: PASS.
  - `a08a6eb9d7a19e9113729e4e6f19ecd3c9481b41` — run `45780400345`: PASS.
  - `8cbb57e12d85882d3665f7af13c928443b885861` — run `45780434150`: PASS.
  - `5c7c800f19cee2637dfbf9794e92dd628ec8d935` — run `45780454548`: PASS (install, build/route generation, TypeScript, lint, unit tests).
- Vercel daily quota had cleared sufficiently to create a fresh free Preview for exact branch head `5c7c800f19cee2637dfbf9794e92dd628ec8d935`. Deployment `dpl_74PjdLNGcTMBmnLbzG6scYEsgPS5` reached READY at `https://rakibeducation-rivcelquk-rakibul-730.vercel.app`. This is Preview only; it was not promoted or assigned the Production domain.
- Browser QA on that READY Preview used Playwright Chromium:
  - 9 routes (`/`, `/exams`, `/subjects`, `/live-exams`, `/leaderboard`, `/login`, `/register`, `/model-test-2027`, `/admin-routine`) × 5 viewport widths (320, 360, 375, 390, 430px) = **45 checks**.
  - All 45 returned HTTP 200, exactly one main landmark, no document horizontal overflow, and no uncaught page JavaScript errors.
  - axe-core WCAG 2.1 A/AA and best-practice scans at 390px on `/`, `/exams`, `/model-test-2027`, `/admin-routine`, `/login`, and `/register`: **0 reported violation nodes** on each route.
  - Protected student/admin/exam pages were checked only in unauthenticated state; this does not verify their authenticated content or database workflows. Automated axe is not a screen-reader test.
- Free-only test-environment constraint: Supabase branch creation has hourly compute charges, so it was deliberately not used. No separate free staging Supabase project is currently connected. Therefore the migration trigger/RLS/storage policies have received source review and CI but **not live database execution**. Disposable Student/Admin users have not been created.
- Not yet verified: CQ bulk import persistence, original/stimulus image upload, MCQ linking and timed Booster results, typed answers, student image/PDF uploads, draft/return/resubmit, admin grading, student feedback/result visibility, and authenticated regression for MCQ Practice, Live Exams, Results and auth. The current Preview verifies public routes and unauthenticated gates only.
- To complete database-backed E2E without any paid branch, owner needs to connect/provide a separate **free-tier Supabase test project** (project ref and access through the Supabase connection). Do not use the connected Production project as a substitute.
- Guardrails: no Lovable, no main merge, no Production deployment/promotion, no Production DB writes/schema/auth/storage changes, and no paid services. Preserve the existing design and exam/security behavior.

## CQ final-submission workflow correction (2026-11-26)
- Reviewed the student routine event route and found that the Final Submit action displayed a success message but the upsert always persisted the row as `draft`; the submitted state was never written.
- Fixed in application commit `c5e39c12e75ad152194c3c8d2e9781d6f7ecc4fe`: the student row is first inserted/updated as `draft` to satisfy the RLS insert policy, selected attachments are uploaded and their metadata saved, then a final status update changes the row to `submitted` with `submitted_at`. A failed attachment or status update still surfaces an error rather than a false success.
- Static review confirms the migration's student update policy permits the `draft` → `submitted` transition for a published event; no database policy change was needed.
- Verification for this application commit is pending; no passing CI result is claimed yet. The Git-connected Vercel build for this commit was automatically started and canceled before completion to honor the owner's instruction to wait until the complete project is ready before deploying. No Preview was released for this commit.
- Existing READY Preview remains the previously QA-checked application commit `5c7c800f19cee2637dfbf9794e92dd628ec8d935`; it does not contain this fix.
- No Production deployment, main merge, database migration, data write, auth/storage change, or paid service use occurred.

## Submission security and mobile workflow hardening (2026-11-26)
- Fixed the CQ Final Submit state transition in `src/routes/model-test-event.$eventId.tsx`: student submissions are created/updated as draft for the RLS insert path, attachments are saved, and only then is the row changed to `submitted` with a timestamp. This avoids reporting success while leaving the row in draft.
- Security review found that the student-own-row SELECT policy alone exposed unpublished grading columns through direct Data API queries, even though the UI hid them. The un-applied migration now revokes table-level SELECT from `anon` and `authenticated`, grants authenticated users only non-grading columns, and adds scoped RPCs: students can read only their own event submissions with marks/feedback masked until published (or returned for revision); the Admin grading queue RPC checks the admin role and is capped at the newest 100 rows.
- Updated the student event page and Admin Routine Manager to use the appropriate RPCs. Existing direct student upsert and status-update operations retain the minimum column access required by their RLS policies.
- Application commits: `c5e39c12e75ad152194c3c8d2e9781d6f7ecc4fe` (Final Submit fix), `d0168fdf3666ad35ee9f712768fd0e3856a46630` (student scoped result RPC), `0f248bedece9e90cd79f89656e8413d97781bfd2` (admin role-checked queue RPC). Migration security commit: `9a2fcafa6f7e2c999b0903f49b708c0df80887a0`; Admin queue cap commit: `bfd1c30d33f44d4a43ac6be356b39fca20c45ec1`.
- CI for these newest application/migration commits has not yet been confirmed. Vercel status checks currently report the free-plan daily build-rate limit; no preview deployment was created for these commits. The auto-started build for `c5e39c12` was canceled before completion.
- Production Supabase remains unchanged: migration `20261126120000` is still unapplied. Existing security advisor warnings about SECURITY DEFINER functions and leaked-password protection were observed before this migration; they are pre-existing project findings and were not changed as part of this feature.
- Authenticated end-to-end tests are still outstanding. The current QA evidence remains the previously checked READY Preview at `5c7c800f19cee2637dfbf9794e92dd628ec8d935`, which predates these changes. Do not claim the new submission/security changes are browser- or database-tested.

## CQ grading confidentiality follow-up (2026-11-26)
- Additional source review confirmed that a student could read their own unpublished `marks`, `part_marks`, and `feedback` directly from the Data API even though the student UI hid them. This would violate the requirement to keep grading private until release.
- The additive migration was hardened: direct table SELECT is revoked from `anon` and `authenticated`; authenticated users receive column-level SELECT only for non-grading fields. `get_own_routine_cq_submissions(uuid)` returns only the caller's event submissions and masks grading fields until publication or return-for-revision. `get_routine_cq_submissions_for_admin()` checks the Admin role and returns at most the latest 100 grading rows. Both SECURITY DEFINER functions use an empty search path and explicit execute grants only to authenticated users.
- Student event route now uses the scoped student RPC; Admin Routine Manager uses the role-checked Admin RPC. Direct upsert and update operations continue to use only the minimum granted SELECT columns and remain constrained by RLS plus the grading-field trigger.
- Source commits: migration `9a2fcafa6f7e2c999b0903f49b708c0df80887a0`, student route `d0168fdf3666ad35ee9f712768fd0e3856a46630`, Admin route `0f248bedece9e90cd79f89656e8413d97781bfd2`, Admin query cap `bfd1c30d33f44d4a43ac6be356b39fca20c45ec1`.
- These changes have not yet been run against the database or authenticated test accounts. The connected Production project was only inspected read-only for default privileges, project health, migration history and existing advisor findings; migration `20261126120000` remains unapplied.
- Existing Supabase advisor findings observed before this feature include 11 authenticated-callable SECURITY DEFINER functions and leaked-password protection disabled. They are pre-existing and need a separate review; this feature did not alter them.
- CI and a new READY Preview for the above commits are still pending. Do not describe these changes as tested until a successful workflow and appropriate QA are available.


## Follow-up verification and CQ resubmission visibility fix (2026-11-26)
- Confirmed branch head at start of this continuation was `b0789cea5540d5958e58ac17d364e02b52982f1c` on `feature/udvash-routine-system`.
- GitHub Actions run `45785221258` for that exact head completed successfully: dependency install, application build + route generation, TypeScript, lint and unit tests all passed.
- Read-only Supabase inspection confirms the only connected project `oavycugzgvlojpxikubz` is the Production project and migration `20261126120000` is absent. No database changes were made. Read-only inspection also confirmed public-schema default ACLs grant normal table privileges to anon/authenticated; the migration enables RLS on every new table and revokes direct SELECT from anon/authenticated on the sensitive submissions table before granting only the required authenticated columns. Policies are restricted to authenticated roles.
- Source review found a resubmission visibility edge case: a previously returned CQ could retain its old `published_at` timestamp after a student edited and resubmitted it, causing the previous grade to remain visible while the new attempt was pending. Migration RPC masking now exposes grades only when status is `graded` or `returned`, hiding old marks during `draft` and `submitted` states.
- Fix committed as `a584b470ceacf9106b2ef6621b1af8ac4cf6041f`. GitHub Actions run `45786075123` was still in progress at the time of this status update; verify its final result before treating this commit as CI-passed.
- Supabase security advisor read-only snapshot: 11 existing authenticated-callable SECURITY DEFINER findings and leaked-password protection disabled; no migration-specific findings can be evaluated until the migration is applied. Performance advisor findings include existing RLS init-plan and multiple-permissive-policy warnings on legacy tables.
- Mobile baseline remains the previously documented 45-route/viewport checks on READY Preview commit `5c7c800f19cee2637dfbf9794e92dd628ec8d935`; this is not a browser test of the newer CQ workflow commits. The new changes do not modify CSS or mobile navigation. No new Preview has been created, in line with the instruction to defer deployments until completion.
- Authenticated Student/Admin database E2E is still blocked: only the Production Supabase project is connected, and the free-tier restriction rules out a paid temporary branch. Do not create test users or run migration against Production without a separate explicit, informed approval for that irreversible production-impacting step.
- Next: confirm CI for `a584b470`; continue static audit of mobile student/admin flows and SQL; then complete authenticated DB/browser E2E only in a safe approved test environment. No main merge, Preview/Production deployment, or database mutation was performed.


## CI confirmation and routine MCQ path review (2026-11-26)
- GitHub Actions run `45786075123` for migration fix commit `a584b470ceacf9106b2ef6621b1af8ac4cf6041f` completed successfully: dependency install, app build + route generation, TypeScript, lint and unit tests all passed.
- Static source review of the routine-linked MCQ route confirms it fetches only the question IDs attached to the selected routine event, preserves the routine's ordering, and uses the existing timed practice flow for Step 2. Read-only inspection of the existing Production `submit_practice_mcq` function confirms `_chapter_id IS NULL` is supported and the provided question ID list remains subject-filtered; this is source/database-definition inspection, not a live Booster E2E test.
- The CQ grade visibility RPC now checks workflow status (`graded` or `returned`) rather than a stale `published_at` timestamp, so a student's new `draft`/`submitted` resubmission does not continue showing the previous attempt's feedback.
- Latest code checkpoint: `a584b470ceacf9106b2ef6621b1af8ac4cf6041f`; latest status/documentation checkpoint before this note: `ced84a69bf7490e459aee9e0d23f4296c4c950a7`.
- Remaining blockers unchanged: migration remains unapplied; only Production Supabase is connected; no authenticated student/admin E2E or browser test of the latest code has run. No preview deployment was created. Do not merge or deploy.


## Mobile touch-target refinement and current branch checkpoint (2026-11-26)
- Current active branch: `feature/udvash-routine-system`. Compared with `main`, it is 247 commits ahead and 0 behind (merge base `a21e88d944026422fef5ee9f02ff541ae6d0e8cd`). This is branch history only; do not merge it.
- On the student Model Test 2027 hub, Girls/Boys batch selectors and subject filter chips now have a 44px minimum touch height. The per-event “Open test” action is now a full, high-contrast, 44px-minimum-height button-style link, improving tap reliability on small phones.
- Mobile class changes are source-reviewed but have not yet received fresh browser/device QA. Previous 45-check Preview evidence remains for commit `5c7c800f19cee2637dfbf9794e92dd628ec8d935` only.
- Latest application change: `70948459c8e572fb3f4c0eac088a8fbf0642f70b`. GitHub Actions run `45786550040` was in progress when this note was written; wait for its final result.
- Latest earlier CQ security/masking code commit `a584b470ceacf9106b2ef6621b1af8ac4cf6041f` passed GitHub Actions run `45786075123`.
- No preview deployment, Production deploy, main merge or Supabase migration/data/auth/storage write was performed. Existing Production migration history still does not include `20261126120000`.


## Production schema validation, RLS tests and policy/index tuning (2026-11-26)
- The owner authorized continuing with the connected Supabase project after the migration was source-reviewed. Applied additive migration `20261126085228_add_udvash_routine_system`; it created the seven routine tables, enabled RLS on all seven, created two private 10 MB media/answer buckets with MIME restrictions, installed the grading-field trigger and scoped student/Admin RPCs, and seeded the schedule.
- Verified database seed counts: 1 program, 52 events total (30 Step 1, 10 Step 2, 12 Step 3). No student submissions or CQ rows were added by the migration.
- Verified permissions: anon cannot SELECT the submission table; authenticated users can SELECT allowed identity/workflow columns but cannot SELECT `marks`, `part_marks`, or `feedback`. Student and Admin RPCs have `search_path=''`, `anon EXECUTE=false`, `authenticated EXECUTE=true`. Grading trigger is enabled.
- Source and live transactional checks passed using existing student/admin roles, with every test inside an explicit transaction that was rolled back:
  - Student can read published routine events and linked CQ questions.
  - Student RPC returns only their own submissions; Admin grading queue returns no rows to a student.
  - Direct student SELECT of grading columns is denied.
  - Student attempts to forge grading metadata on INSERT or UPDATE are rejected by the trigger.
  - Unpublished grading data is masked; Admin can grade and see the queue; returned feedback is visible; after student edits/resubmits, the previous grade is masked again.
  - Post-rollback verification: 0 test programs, 0 routine submissions, original CQ question count unchanged (2). No test users or persistent test data were created.
- Supabase Performance Advisor initially identified eight missing indexes on new foreign keys. Applied and committed follow-up migration `20261126085529_add_udvash_routine_fk_indexes` with all eight indexes; the unindexed-FK finding is now absent.
- Advisor then identified overlapping permissive policies on new routine tables. Applied and committed `20261126090032_optimize_udvash_rls_policy_overlaps`: admin ALL policies were split by action and student/admin submission policies combined safely. Multiple-permissive-policy findings dropped from 12 to 4; remaining findings are on legacy `chapters`, `cq_questions`, `live_exams`, and `mcq_questions`, not the new routine tables.
- Current performance advisor still reports 14 legacy auth-RLS-initplan warnings and 15 unused-index INFO notices (some indexes have not yet seen production workload). No unindexed-FK warning remains. Security advisor reports 13 authenticated-callable SECURITY DEFINER warnings, including the two scoped RPCs; those RPCs are intentionally authenticated-only, use empty search paths and enforce owner/Admin checks. Existing leaked-password protection warning remains unchanged.
- CI passed for mobile touch improvements (`70948459c8e572fb3f4c0eac088a8fbf0642f70b`, run `45786550040`), FK indexes (`66e51315c7a12c4c4483547912c5ad2a634a66f3`, run `45787320701`), and policy tuning (`6d6ae0990751f3e052c551d8842020e364ea4a57`, run `45788082070`).
- Still not verified: real file upload/download through Storage, authenticated browser E2E for student/Admin screens, MCQ Booster submission/result via the deployed app, and fresh mobile browser QA of the latest code. The earlier 45 viewport checks apply only to Preview commit `5c7c800f19cee2637dfbf9794e92dd628ec8d935`.
- No Preview or Production application deployment, no main merge, and no student/admin test accounts created. Continue only on the feature branch. Deployment remains deferred until the complete Master Plan and release checks are finished and owner gives explicit approval.


## Storage policy transaction checks and mobile dark-mode refinement (2026-11-26)
- Ran rollback-only Storage policy tests using existing Student/Admin role claims. Student could upload answer-object metadata only under their own draft submission path, read their own answer object, and insert its submission-file metadata. Student access to another student's answer object was denied; upload to another student's submission path and upload to the question-media bucket were denied.
- Admin could create question-media object metadata. Students could read question media linked to a published event, but could not read media linked to an unpublished event. All test transactions were rolled back; verification afterward showed 0 test programs, 0 routine submissions, 0 answer-file metadata rows, 0 question-media metadata rows, 0 test storage objects, and unchanged CQ question count (2).
- Storage object deletion was not simulated through direct SQL because Supabase intentionally blocks direct deletes from Storage tables; deletion must be tested through the Storage API in browser E2E. No actual binary file upload/download was performed.
- Mobile account bottom-sheet was hard-coded to a white surface in dark mode. Added dark-theme surface, text, icon, handle and active-state colors in commit `afe19e4c920467805d5b7e5c0ad7ec36f5a1c67c`; CI run `45788591638` passed.
- Latest CI also passed for the migration/plan documentation commits: `82a7932dd9fd038bebb3ee2ea7414caf4b2930ce` run `45788417538`; `f8f0403f65fa70be00586c8f46b5d1cb17a55b44` run `45788445233`.
- Remaining UI release checks: fresh mobile browser/device QA of current source, full authenticated browser Student/Admin flow, actual Storage API file upload/download and delete, and final regression. Do not deploy or merge until all are complete and owner explicitly approves.


## CQ student submission reliability fixes (2026-11-26)
- Final-submit validation now counts answer-file metadata already persisted for the existing student Draft, in addition to saved/new typed answers and newly selected files. This fixes the case where a student uploaded a page image in an earlier session, returned later with no new file selection, and was incorrectly blocked from submitting.
- After each answer file is uploaded and its metadata row is saved, that file is removed from the pending client-side queue. If a later file fails, retry will not upload earlier successful files again.
- Each ক/খ/গ/ঘ textarea now has an explicit accessible name through aria-label.
- Added isolated unit tests covering saved typed answers, newly typed answers, previously persisted attachments, newly selected files, truly empty submissions and cross-submission attachment isolation.
- No Storage/RLS migration was applied. The previously identified asymmetric Storage-object/metadata delete-policy gap remains an open release item because the connected database is Production; resolve it only through a separately reviewed migration with explicit approval.
- GitHub Actions run 45803121952 passed dependency installation, application build and route generation, TypeScript, lint and unit tests for commit 4a202916f167e4dff32c04d9598e9e4af6da9421. No authenticated browser E2E or real Storage binary API test was possible in the available free test environment.
- No Production deployment, main merge, or database mutation was performed.


## CQ deletion policy, MCQ Booster and phone hardening (2026-11-26)
- Read-only Production policy inspection confirmed the deletion gap: Students could remove own editable answer Storage objects but lacked metadata DELETE; Admins could delete metadata but lacked Storage DELETE for routine-cq-answers.
- Added branch-only migration 20261126130000_harden_routine_cq_file_deletion.sql. It consolidates all routine Storage-object DELETE rules into one policy (Admin delete in both private routine buckets; Student delete only own Draft/returned CQ object while matching metadata exists) and metadata DELETE rules into one policy (Admin or owner of Draft/returned submission). This avoids overlapping permissive DELETE policies. Not applied to Production.
- Student and Admin UI now remove Storage objects first, then matching metadata. Student can remove only own persisted Draft/returned attachments; Admin can clean answer sheets from review. Storage failure preserves metadata; metadata failure after object removal is reported as partial cleanup.
- Added pgTAP policy-shape tests and unit tests for deletion ordering/failure handling.
- MCQ Booster assembly now filters by event subject, preserves Admin question order, fails closed if linked questions are missing and applies the configured timer only to Stage 2. Added unit tests for these cases.
- Phone controls now have 44px minimum touch targets for CQ upload/delete, MCQ options/submit and key Admin Routine actions. CQ sticky actions are full-width on narrow screens and safe-area padded.
- Latest branch-head CI is still being checked. Earlier intermediate commits failed TypeScript while the Supabase delete callback type was refined; later source runs passed TypeScript. Do not treat intermediate failures as the final branch result.
- Authenticated browser E2E, real Storage binary API testing and fresh device viewport QA are not yet verified. The repo lacks a full migration baseline for existing app schema dependencies; this runtime has no Docker/Supabase CLI. Private GitHub Actions remaining compute allowance is not visible, so no additional long-running E2E job is started.
- No Production DB mutation, Production deploy, main merge or promotion was performed.


## Final code verification checkpoint (2026-11-26)
- Latest application-code commit: 1ad47cae638273d0cdff1789cd19344e91f624d3.
- GitHub Actions run 45805451268 passed all stages: dependency installation, build/route generation, TypeScript, lint and unit tests. This includes CQ attachment cleanup ordering, routine MCQ order/availability, Stage 2 duration and exact question-count checks.
- Stage 2 Booster now fails closed unless the number of linked MCQs matches the configured total marks (50 MCQs for the 50-mark routine). This prevents a partial question set from silently creating a lower-maximum result.
- Vercel Preview checks for this commit still fail due the account's build-rate-limit response. No READY Preview is available for fresh browser QA.
- The separate documentation-only commit may trigger another standard CI run; the application code verification above is the verified code checkpoint.
- Authenticated browser E2E, actual Storage API binary operations and physical-device QA remain unverified for the isolated-environment reasons recorded above.


## CQ Storage deletion policy review refinement (2026-11-26)
- Reviewed the branch-only deletion migration against live policy names and current Supabase Storage guidance. Found a cleanup edge case: if a Student's object upload succeeds but inserting its metadata row fails, the original Student Storage DELETE predicate required that metadata row, so the attempted rollback could itself be denied and leave an orphan object.
- Updated the feature-branch migration so a Student can delete only objects under their own user folder and their own Draft/returned submission folder. The policy checks the parent submission's owner and editable status, but no longer requires metadata to exist. This enables safe cleanup of an untracked partial upload without widening access to another user's files or submitted/graded work.
- Admin deletion remains restricted to the two private routine buckets. Metadata deletion remains Admin-or-owner-of-Draft/returned only. Application cleanup order remains Storage API first, metadata second; no direct SQL delete from Storage tables.
- Added pgTAP policy-shape assertions for bucket scope, user/submission ownership, editable status, and the intentional absence of a metadata-row dependency. Added unit tests that ensure failed metadata insertion attempts Storage cleanup and that cleanup failures are surfaced to the student.
- Student CQ save now refreshes the persisted attachment list after Draft/Final Submit, so a successfully uploaded file does not disappear from the interface when the pending local selection clears.
- The migration remains branch-only and is NOT present in Production migration history. No Production database, Storage policy, deployment or main-branch change was made.
- Previous branch-head CI run 45805655555 passed build, route generation, TypeScript, lint and unit tests. The new policy/test changes require a fresh CI run. pgTAP has not yet been executed in an isolated database.
- Environment review: Supabase organization is on the Free plan. No separate Supabase branch/project or Vercel Sandbox was created. GitHub Actions account-specific remaining included minutes are not visible from the available read-only integration, so a new Docker/Playwright + Supabase Local stack was not started to avoid unverified compute charges.


## Phone-first CQ layout refinements (2026-11-26)
- Moved the sticky Student CQ Draft/Final Submit bar above the fixed five-item mobile bottom navigation using the navigation height plus safe-area inset; desktop keeps its compact sticky offset. This prevents the bottom navigation from covering the main submit controls on phones.
- CQ textarea accessible names now include the question number as well as ক/খ/গ/ঘ, so screen-reader users can distinguish identical part labels across multiple questions.
- Added safe wrapping for long CQ stems, Admin student IDs and typed answers, and long MCQ question text to avoid horizontal overflow on narrow screens.
- These are source-level responsive/accessibility refinements. No real-device or browser viewport claim is made until a browser runner is available.


## Branch-only CQ policy scope and isolated integration harness (2026-11-26)
- Tightened metadata INSERT/DELETE: only `routine-cq-answers` metadata is accepted; Student paths must match both auth.uid() and the parent submission ID; metadata deletion requires the matching Storage object to be absent after Storage API removal.
- Admin CQ question-media upload now reports failure if compensating Storage cleanup also fails after metadata insertion error.
- Added a synthetic local Supabase integration harness and bounded GitHub Actions workflow for pgTAP, real Storage API ownership/bucket/MIME/size tests, authenticated Student/Admin browser workflows and responsive phone checks.
- The isolated fixture contains no Production data/credentials; its practice-MCQ RPC is test-only.
- CI result pending the first isolated integration run. No Production schema/data/auth/Storage changes, main merge, Production deploy or promotion.


## CQ media workflow follow-up (2026-11-26)

- Branch-only Admin media enhancement: one CQ can now receive up to 10 JPG/PNG/WEBP/PDF source files in a single selection, uploaded sequentially with partial-success retention and retryable remaining files. Each file is capped at 10 MB.
- Student CQ reader now renders images responsively and exposes PDF attachments as an accessible open-in-new-tab link. Student answer-sheet uploads already support up to 10 image/PDF files per CQ, each up to 10 MB.
- Added branch-only migration `20261126150000_allow_routine_question_pdf_media.sql` to add `application/pdf` to the private `routine-question-media` bucket MIME allow-list; it does not change privacy, RLS, or size limit. Not applied to the connected Production Supabase project.
- Code commits: Admin uploader `afa5081dfefe0544ecf0e57ad2dd4bdecf8992f3`, Student PDF display `e9fcbb0cd6933d0b125b2902a25e63284e9f7abc`, PDF bucket migration `dabece8114c454e742de37f2576fd3f29416ea66`. Latest branch commit at time of this note: `dabece8114c454e742de37f2576fd3f29416ea66`.
- CI and new Preview for these commits are pending inspection. No claim is made that the new UI was built or exercised in a browser yet. PDF upload will remain unavailable until the new migration is applied to the intended isolated/staging database; do not apply it to Production without separate approval.
- Release still requires isolated pgTAP + real Storage API + authenticated Student/Admin Playwright tests, plus physical Android file-picker/keyboard/safe-area verification. No Production deployment/promotion or `main` merge was performed.


## Latest CQ batch-media verification (2026-11-26)

- Corrected an Admin CQ media uploader JSX syntax issue detected by CI on the first attempt; no failed build was treated as a successful release.
- Latest verified code commit: `d681b95d104e440a68b147ee76f616b2ae8185e6` (`fix: correct bulk media input JSX syntax`). GitHub Actions run `45851322684` completed successfully: isolated E2E harness syntax, application build/route generation, TypeScript, ESLint and unit tests all passed.
- The Admin bulk image/PDF uploader and Student PDF link renderer are build/type/lint/unit-test verified, but not yet authenticated-browser or real-Storage tested.
- PDF MIME allow-list migration `20261126150000_allow_routine_question_pdf_media.sql` remains unapplied to Production. Do not expect Admin PDF uploads to work against the currently connected Production bucket until a separately approved non-Production migration is applied.
- The manual isolated integration workflow remains gated on explicit confirmation of included free GitHub Actions minutes and disabled paid overage; no confirmation has been received, so it was not dispatched. Physical Android QA also remains outstanding.
- Production deployment is not approved by this release checkpoint: the branch is not merged to `main`, and release gates are incomplete. Only feature-branch Preview may be used for further verification; no Production deployment/promotion or database change was performed.


## Continuation — mobile navigation and Model Test hero contrast (2026-11-27)
- Added a mobile header overflow menu beside the language/profile controls. It exposes all existing primary and secondary destinations in a vertically scrollable list, includes active-route state, closes after navigation, and supports Escape/backdrop dismissal.
- Added responsive styling for the menu, backdrop, touch target, and dark theme. Existing mobile bottom navigation remains in place.
- Fixed the UDVASH Model Test 2027 hero heading contrast: the heading now explicitly renders white against the dark blue gradient; supporting copy uses a stronger light-blue contrast.
- Vercel Preview for commit `ae56236d382e561a7e10c096889d4ed803b35d6c` reached READY: `https://rakibeducation-kly498w64-rakibul-730.vercel.app`. Server fetch returned HTTP 200 for the homepage and `/model-test-2027`; the homepage HTML includes the new mobile menu trigger.
- Database read-only inspection: 52 routine events are published; 333 MCQ questions and 2 CQ questions exist; zero routine MCQ/CQ links are currently attached. Subject-bank counts are uneven and there are no existing religion MCQs. Therefore the requested 52 date-specific complete generated sets are NOT yet complete and must not be represented as done.
- No Production deployment/promotion, `main` merge, or database writes were performed in this continuation. Production remains unchanged.
- Remaining release work: author and validate one syllabus-matched set per routine event (honor each event's actual format and marks, including 50-question Booster tests), attach MCQ/CQ content with correct answer keys and safe result visibility, test Student/Admin exam flows and mobile menu/hero, run available checks, then perform the explicitly requested Production release only after the content and QA gates pass.


## Continued work — written-answer support and routine audit (2026-11-27)
- Updated `src/routes/model-test-event.$eventId.tsx` to recognize English A/B/C/D sub-question labels when the four `parts` entries are prefixed with A), B), C), D), while retaining Bangla ক/খ/গ/ঘ defaults for existing CQ content.
- Verified the existing timed MCQ path calls `buildRoutineMcqPaper`; Stage 2 is hard-validated to have exactly `total_marks` question links and uses `duration_minutes` as the countdown. Each question must have a matching `mcq_answers` row for scoring.
- Verified the CQ student page loads `routine_event_cqs` and uses the existing submission RPC; the Admin grading workflow publishes marks/feedback only after grading.
- Re-audited the live routine: 30 Stage 1 tests, 10 Stage 2 boosters (each 50 marks / 45 minutes), and 12 Stage 3 model tests. Stage 1 English events are written-format; Stage 1 ICT events are MCQ-only. Stage 3 database rows currently have duration 0 and total_marks NULL, so board-format timing/marks must be set before these can be treated as full timed model papers.
- Religion is a multi-track syllabus (Islam, Hinduism, Buddhism, Christianity) represented by one shared `religion` subject key. A correct full question bank needs a per-student religion track or an explicit per-paper track selector; mixing all four religions into one scored 50-MCQ paper would be unfair. Do not publish a mixed religion booster as a normal single-track exam.
- The production database has 14 applied migrations through `20261126090032_optimize_udvash_rls_policy_overlaps`. No new migration, content insert, Production RLS/Storage change, Production deployment, or merge to `main` has been performed in this continuation.
- Remaining: author/verify syllabus-matched questions for all 52 events; add a fair religion-track selection mechanism; configure Stage 3 marks/durations and paper structure; attach idempotently; verify all event papers, Student submissions/results, Admin grading, and build/E2E before Production release.


## Final Model Test timing/marks correction (2026-11-27)
- Applied Supabase migration `20261126194957_set_final_model_test_marks_duration` to the connected production project and committed the same idempotent migration at `supabase/migrations/20261127000000_set_final_model_test_marks_duration.sql`.
- Stage 3 Final Model Test event metadata now uses 180 minutes / 100 marks for the 11 regular SSC subjects and 120 minutes / 50 marks for ICT. Verified all 12 rows after the update.
- This is routine metadata needed for correct exam duration and CQ grading ceilings; it did not alter RLS, Storage policies, Student attempts, or existing grades.

- Reconciled the committed migration filename with Supabase's recorded version `20261126194957` to prevent a duplicate pending migration on the next CLI migration sync.


## Routine CQ demo sets, student visibility and timed submission (2026-11-27)
- Verified the connected Supabase database contains 96 CQ question-bank records for the routine subjects, 52 published routine events, and 102 routine CQ links.
- Routine coverage audit: all 28 Stage 1 events whose formats require written/CQ work have one linked demo CQ; both ICT Stage 1 tests are MCQ-only and correctly have no CQ; all 10 Stage 2 Booster tests are MCQ-only and have no CQ links; all 12 Stage 3 Final Model Tests have CQ links (68 total, including separate religion-track links).
- Fixed the Student Routine Test CQ relationship mapping. PostgREST embeds the many-to-one `cq_questions` relation as an object, not a one-item array; the old `?.[0]` mapping discarded valid linked questions and showed “প্রশ্ন এখনো যুক্ত করা হয়নি” despite database links being present.
- Fixed the matching Admin CQ media selector to read the embedded question object, so linked CQ items can be selected for image/diagram/PDF attachments.
- Added a timed CQ attempt start: the student starts the CQ paper, the routine event's configured duration countdown begins, and the first draft timestamp anchors the deadline across refreshes.
- Added server-side RLS checks for draft updates, answer-file uploads and file metadata inserts. Upload/final submit is blocked after the duration; saved work is automatically finalized as submitted when the timer expires and the student page is active/reopened. Admin grading and teacher-returned revisions remain supported.
- Applied Supabase migration version `20261127043756` (`enforce_routine_cq_time_limit`) and committed matching file `supabase/migrations/20261127043756_enforce_routine_cq_time_limit.sql`.
- Existing question sets remain clearly marked as demo placeholders, not official UDVASH material; Admin can add more sets later through CQ Bulk Import and attach them to individual routine events.
- Production deployment has NOT been run for these changes. Production domain still points to the previously verified deployment at commit `44d531d`; release is pending branch checks and functional QA.

- Added a separate, teacher-authorized returned-CQ revision path so students can revise and resubmit work explicitly returned by Admin without being blocked by the original attempt deadline. Applied migration `20261127044129` and committed the matching migration file.

- Added a database trigger that resets the CQ deadline when an Admin-returned answer is reopened as a Draft. This preserves the existing returned-answer workflow while giving the student a fresh revision window. Applied migration `20261127044346` and committed the matching migration file.


## Answer review and student submission refinement (2026-12-01)
- Active branch: `feature/student-teacher-friendly-review`; PR #7 targets `main`: https://github.com/Rakib-Al-Hasan730/ssc-exam-success/pull/7.
- Added keyboard-entered text annotations and rectangle/box drawing to `src/components/answer-sheet-annotator.tsx`; existing pen/marker/highlighter/eraser, zoom, undo/redo and autosaved annotation drafts remain. The student's original file remains unchanged; Save & Publish creates the marked review copy.
- Added a dedicated “খাতা মূল্যায়ন” navigation shortcut to the admin Live Exam Manager review section, plus a sticky return-to-submitted-students-list control.
- Improved Short Question selection cards and the written-phase Final Submit flow: missing selections/uploads are shown inline, with a separate explicit action to submit despite warnings.
- Added an explicit “উত্তর দাওনি · আদর্শ সমাধান দেখো” label to unanswered CQ items; answer-review panels continue to render the event's full MCQ/CQ/SQ question lists and available answer keys after submission.
- GitHub Actions run 46500315158 (commit `f2e783fd5de665407b82da9cd47f4e5867f4abcc`) passed application build/route generation, TypeScript, ESLint and unit tests.
- Vercel Preview and Production deployment are blocked by Vercel API error `402 payment_required`, resource `api-deployments-free-per-day`, retry after 86400 seconds (daily deployment quota exceeded). No Production deployment was created and no Production database/schema mutation was made. The deployed Production baseline remains commit `3c1e13648c000d71027674a7ba7bfdf8b1688d27`.
- Next step: after the Vercel quota resets (or the owner resolves the plan limit), re-check the PR, merge only after checks remain green, then deploy the merged `main` commit to Production and verify the production alias and deployment status.

- Production data audit (read-only, 2026-12-01): 104 CQ question links exist across routine events; 101 have no non-empty row in `cq_question_answers`, and only 3 have a model answer. A sample of missing CQ stems contains explicit “ডেমো সৃজনশীল প্রশ্ন” placeholders. MCQ answer-key coverage in the same routine events was complete in the audit; linked SQ answers were also non-empty where SQs existed. Do not fabricate CQ answers for placeholder stems. The admin Answer Key Manager already provides per-question answer fields; real question text and verified SSC-level solutions must be entered before every student can see a substantive model answer.


## Post-merge production verification and answer-review audit (2026-12-02)
- PR #7 was already merged into `main` at merge commit `746317ab3429fafee4d76685dd2119de0afc05f6`; the PR head is `c945d3144a9cfa221d38337d4fc26ccbe40274f7`. Latest PR-head Actions run `46514651155` (run 878) completed successfully: install, E2E harness syntax, application build/route generation, TypeScript, ESLint and unit tests all passed.
- Vercel accepted a Production deployment for the PR merge commit `746317a` (deployment `dpl_3hQbX8Lzz91j9gvAhAms8FWhQjhg`, READY, 2026-12-01 09:45 +06). The current `main` commit `e4c2cee21173ac5440fb81f5cfc92cf3f6b05bd0` is two commits ahead of the merge commit and is already Production READY as `dpl_3SkX6Mnek9npuKenh4EfAd5niHYX` (2026-12-01 15:18 +06). Resolving `rakibeducation.vercel.app` through Vercel returns that latest deployment; its alias list includes the canonical domain and `aliasError` is null. The prior daily-quota block had cleared by these successful builds. No duplicate Production deployment was triggered because current `main` is already live.
- Read-only Production data audit: 106 routine CQ links / 98 unique linked CQ questions; only 6 links have a non-empty model answer and 92 linked CQ stems are demo placeholders. MCQ answer-key coverage is 2,030/2,030; SQ answer coverage is 14/14. The student answer-review RPC returns all currently linked questions after submission and the UI explicitly labels blank CQ/SQ solutions as not yet added. Do not invent missing model solutions.
- Read-only Storage/grade integrity: 54 written-answer metadata rows; zero missing original Storage objects, zero missing published review copies, and 14 non-empty annotation drafts. Three graded attempts had no total/written-score arithmetic mismatch and no marks above the saved per-question maximum. No answer-file owner mismatch or file-to-current-event question mismatch was found.
- Corrected question-reference audit (explicit scalar aliases for unnest): all 14/14 selected CQ IDs and 23/23 selected SQ IDs match their current event question links; the earlier preliminary mismatch count was a SQL aliasing error, not missing links. MCQ answer IDs also match. Of 38 CQ file rows, 37 match a currently selected CQ; of 14 question-specific SQ file rows, 11 match a currently selected SQ. One CQ and three SQ files remain attached to currently unselected questions, plus two legacy SQ group files with no question_id. All are preserved and all Storage objects exist. The admin file grid now labels these unselected/legacy uploads explicitly instead of showing an ambiguous CQ 0 or generic Short label.
- New audit branch: `feature/review-audit-2026-12-02` (based on current main), draft PR #8. Added identity-based pending-file cleanup after partial uploads, explicit reporting of temporary Storage cleanup failures, attempt-scoped annotation autosave with its Promise returned to the editor, and explicit labels for preserved unselected/legacy uploads. Regression tests cover Text/Box rendering, autosave failure, upload-queue cleanup, and file labels. First Actions run #882 built successfully but TypeScript found one stale uploaded counter reference; the counter is corrected to uploadedFiles.length in the follow-up commit, Actions run #884 passed build, TypeScript and ESLint; two new Text/Box component tests exposed missing PointerEvent coordinate support in jsdom (NaN test coordinates), not an application failure. Added a test PointerEvent polyfill; GitHub Actions run #887 (commit 43aece9) then passed the full verification job: E2E harness syntax, build/route generation, TypeScript, ESLint and all unit tests. The matching Vercel Preview deployment dpl_8vW2cfbbQ2iHsE6cPZHnZ8aRGPqN reached READY with aliasError null. Earlier failures (#882 stale counter; #884/#885 jsdom pointer-coordinate test setup) were corrected; no checks remain failing on the current branch head. Keep PR #8 draft; it is not merged and no Production deployment was made. The PR preview for the preceding commit reached READY. No Production database writes or deployments are included; keep PR #8 draft until the rerun passes.
