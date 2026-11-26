# UDVASH Routine System — Release QA Checklist

## CQ attachment deletion

| Actor | Storage object | Metadata |
|---|---|---|
| Student, own Draft/returned | Own matching answer object only | Own row while submission is Draft/returned |
| Student, submitted/graded or other user | Denied | Denied |
| Admin | Routine question media and CQ answer objects | Routine CQ attachment metadata |
| Anonymous | Denied | Denied |

Required sequence: (1) remove object using authenticated Storage API; (2) stop if Storage errors; (3) delete exact metadata row scoped by file ID and submission ID only after Storage success; (4) if metadata cleanup fails, report partial cleanup and retry metadata only.

The Student Storage policy requires matching metadata to exist during object deletion. The feature migration is branch-only and must not be applied to Production without separate release approval.

## MCQ Booster
- [ ] Stage 2 loads only linked MCQs for the event subject.
- [ ] Questions retain Admin-configured order.
- [ ] Missing linked MCQ fails closed.
- [ ] Exactly 50 MCQs are linked for the 50-mark Booster; an incomplete paper is rejected.
- [ ] Timer uses configured 45-minute Stage 2 duration.
- [ ] Answers remain selected while navigating and scrolling.
- [ ] Manual submit confirms and creates one result.
- [ ] Timer expiry submits once and routes to result.
- [ ] Result contains only linked questions and does not expose answer keys early.

## Phone-first checks

Test widths 320, 360, 375, 390, 412 and 430 CSS px on Android Chrome and desktop, in light/dark themes.
- [ ] No horizontal overflow; filters and cards wrap.
- [ ] Bengali CQ prompts and long answers wrap; keyboard does not hide the active field.
- [ ] File picker opens; invalid MIME/over-10MB files are rejected.
- [ ] Student can delete only own Draft/returned attachments.
- [ ] Sticky Draft/Final buttons remain above safe area and do not cover content.
- [ ] Admin schedule, filters, import, MCQ linking, file review/delete and grading are touch-usable.
- [ ] Dark-mode surfaces, borders, labels, errors and selected states remain readable.
- [ ] Key touch controls are at least 44px high.

## Accessibility and regression
- [ ] CQ textareas, file controls and delete buttons have accessible names.
- [ ] Keyboard navigation and focus indicators work on Student/Admin flows.
- [ ] Authenticated axe scan has no serious/critical violations.
- [ ] Existing Practice, Live Exams, Results, CQ, authentication and navigation remain unchanged.

## Test environment
Supabase Local Development provides isolated Postgres, Auth and Storage without hosted-project charges, but requires the Supabase CLI and a Docker-compatible runtime. A reviewed/scrubbed baseline schema is needed because current migrations do not fully bootstrap existing application dependencies.

The repository is private. Do not assume GitHub-hosted runners are free beyond the account's included compute allowance. Do not start long-running E2E until a no-charge allowance is confirmed. Do not use paid Vercel Sandbox or create a paid Supabase project/branch.


## Latest automated verification
Application code commit 1ad47cae638273d0cdff1789cd19344e91f624d3 passed GitHub Actions run 45805451268: build/route generation, TypeScript, lint and unit tests. This is not authenticated browser or real Storage API E2E evidence.
