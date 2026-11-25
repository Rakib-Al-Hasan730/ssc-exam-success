# RAKIB'S EDUCATION — Mobile-first Premium UI Audit and Phase-1 Plan

Audited at commit e00b8ff. No data, auth, migration, or live-exam behaviour changes are in scope.

## 1. What already exists (keep and reuse)
- Navy/blue/cyan token palette in `src/styles.css`, with a `.dark` theme and `prefers-reduced-motion` blocks.
- Bengali-aware font stack (Plus Jakarta Sans + Hind Siliguri / Noto Sans Bengali), a language toggle, and an EN/BN `t()` helper.
- A sticky glass header, scroll progress bar, back-to-top button, mobile bottom tab bar, a mobile account sheet with a focus trap and Escape-to-close, and a footer.
- Shared `card`, `btn`, `btnLight` and `input` class constants, plus a `meta()` head helper on routes.
- Skeleton shimmer, page-enter and progress keyframes, and per-subject card theming (light and dark).
- Exam flows (MCQ practice, timed, live autosave, CQ upload, result) all work. Answers stay hidden server-side until the student submits. This is a hard constraint.

## 2. Defects and inconsistencies found
Critical (visible on phones):
1. **The mobile bottom bar overflows.** Its CSS grid has 5 columns (`repeat(5,…)`) but it renders 6 items (Home, Practice, Subjects, Progress, Live, Leaderboard). The 6th wraps or squeezes. This is worst at 320–360px.
2. **Duplicate desktop nav.** There are about 10 links, and three of them (Progress, Results, Profile) all go to `/dashboard`, so several can highlight as "active" at once. The bar also crowds the 768–1100px range.
3. **Tiny text.** 20+ uses of `text-[9px]`/`text-[10px]`/`text-[11px]` across the header, index, mcq, subjects.chapters and live-exams. Bengali glyphs below about 12px are hard to read on budget Android screens.

High (consistency and maintainability):
4. **`styles.css` is 7,627 lines.** It has about 2,750 `!important`, 177 `@media` blocks, and about 96 repeated `:root`/`.dark` sections. Later patches override earlier ones (for example, `.mobile-bottom-nav` is defined 3 times). This causes unpredictable cascades and a heavy CSS payload.
5. **Hardcoded colour utilities in components** (`text-white`, `bg-sky-*`, `emerald-*`, `cyan-*`): about 85 uses, with the most in index (24), mcq (15), subjects/chapters, result and dashboard. These bypass tokens and weaken dark mode.
6. **58 blur/backdrop-filter rules.** Stacked blur is expensive on low-end GPUs and causes scroll jank.
7. **Inline shadows like `shadow-[0_8px_30px…rgba]`** in the header and dropdown. These should be tokens such as `--shadow-soft`/`--shadow-elevated`.

Medium (UX gaps):
8. **The exam page has no compact sticky timer and progress bar on mobile.** The question palette needs a bottom sheet on phones.
9. **Mixed navigation patterns.** There are two separate account UIs (a desktop dropdown and a mobile sheet), and logged-out users see an account icon instead of a clear Login button below `sm`.
10. **Touch targets.** The language toggle (`py-2 text-[11px]`) and palette buttons fall under 44px.
11. **Fonts.** The root loads Inter as well as Plus Jakarta Sans, 5 weights each. Inter is almost unused, so this is extra font weight.
12. **The 404 and error pages** use plain styling that doesn't match the brand.

Low:
13. **Head metadata.** Exam, result and admin routes need checking for unique titles and descriptions.
14. **Contrast.** Light text on glass needs a contrast check (for example, `text-white/88` over the cyan orb in `PageTitle`).

## 3. Design decisions
- Glass is used only for the header, bottom nav, sheets and the hero badge. Content cards are solid surfaces with a 1px hairline and a soft two-layer shadow. There is at most one blur layer on screen, and below 768px and under reduced motion we fall back to near-opaque backgrounds.
- "Shine" is a static top-edge highlight (an inset 1px gradient). The sweep animation only runs on hover-capable devices.
- Type scale: minimum 12px for labels, 14px for body on mobile and 15–16px for Bengali body text. Bengali gets line-height 1.7.
- One radius scale (12 / 16 / 20) and one shadow scale (soft, raised, overlay) as tokens.
- Motion is 150–220ms ease-out on transform/opacity only.

## 4. Phased plan

### Phase 1 (this implementation): mobile shell and design foundation
1. **Tokens:** add the radius, shadow, glass-surface, shine and type-scale tokens to the first `:root`/`.dark` block. Map the existing palette to them, with no colour changes.
2. **Bottom nav:** reduce it to 5 items (Home, Practice, Live, Subjects, Progress) and move Leaderboard into the account sheet and the dashboard. Fix the grid, keep 44px+ targets, keep the safe-area inset and the active indicator. Collapse the 3 duplicate bottom-nav rules into one.
3. **Desktop nav:** remove the duplicate `/dashboard` entries and keep Home, Practice, Live, Subjects, Leaderboard, Progress and Help. Put Admin in the account menu only. Make the link list scroll or condense between 768 and 1100px.
4. **Header:** make the language toggle a 44px pill, show a visible Login button on mobile when logged out, and replace the inline shadows with tokens.
5. **Small text:** replace every 9–11px size with the 12px minimum token in the shell, home, subjects, chapters, live-exams and the MCQ page.
6. **Blur budget:** reduce blur on mobile (header and sheet only) and remove decorative blur orbs below 768px.
7. **Fonts:** drop Inter, and keep Plus Jakarta Sans at 400–800 plus Hind Siliguri.
8. **Error pages:** restyle 404 and error to match the brand. Text only; the behaviour stays the same.
9. **Verification:** Playwright screenshots at 320/360/375/390/430, 768 and 1280 in EN and BN, signed in as a test user. Covers home, subjects, exams, live-exams, an MCQ attempt, result and dashboard. Checks: no horizontal overflow, no console errors, tests, typecheck and build.

### Phase 2: page polish
- Hard-coded colours on index, mcq, result, dashboard and subjects swapped for tokens.
- MCQ/live exam: sticky compact timer and progress bar, a bottom-sheet question palette, and larger option rows. The visual layer only; submission, autosave and answer-hiding logic stay the same.
- Result: a clearer score ring, and a review list using tokens.
- Login and register: the forms restyled and readable; the sign-in logic stays the same.

### Phase 3: CSS consolidation and admin
- Gradually merge the repeated `:root`/`.dark` and override blocks in `styles.css` and remove `!important` chains, page by page with screenshot comparison.
- Admin: responsive table-to-card layout on mobile and consistent form controls.
- Contrast audit (WCAG AA) on all glass and gradient surfaces, plus a dark-mode pass.

## Out of scope
Database, migrations, generated files, auth logic, exam scoring, answer visibility, publishing and deployment.

## Technical notes
- Files touched in Phase 1: `src/styles.css`, `src/components/site-shell.tsx`, `src/routes/__root.tsx` (fonts and error/404 markup), and className-only edits in `index.tsx`, `subjects*.tsx`, `live-exams.tsx` and `exam/mcq.tsx`.
- The existing tests in `src/test/app-routing.test.tsx` and `student-auth.test.ts` must keep passing. Add one test that the bottom nav renders exactly 5 links.
