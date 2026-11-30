# UDVASH Routine System — Release QA Checklist

## CQ attachment deletion and ownership
| Actor | Storage object | Metadata |
|---|---|---|
| Student, own Draft/returned | Only their own uploaded object, with matching \`owner_id\`, user folder and submission folder | Own row while Draft/returned, only after object removal |
| Student, submitted/graded or another user | Denied | Denied |
| Admin | Routine question-media and CQ answer objects | Routine CQ attachment metadata, only after object removal |
| Anonymous | Denied | Denied |

Deletion sequence: authenticated Storage API remove first; stop on Storage error; delete the exact metadata row only after Storage confirms removal. If metadata cleanup fails, report partial cleanup and retry metadata only. A student may remove an untracked partial upload only when \`owner_id = auth.uid()::text\`, the user folder matches, and the parent submission is Draft/returned. No SQL DELETE is used against \`storage.objects\`.

The owner_id hardening migration is feature-branch-only. It is not applied to Production.

## MCQ Booster
- [ ] Stage 2 loads only linked MCQs for the event subject and preserves Admin order.
- [ ] Incomplete 50-mark paper fails closed; Booster is exactly 50 MCQs and 45 minutes.
- [ ] Manual submit confirms and creates one result.
- [ ] Timer expiry submits once and routes to result.
- [ ] Answer keys remain hidden before submission.
- [ ] Local E2E runs a read-only copy of current Production \`submit_practice_mcq\` against synthetic local tables.

## Phone-first
Playwright viewport checks: 320, 360, 375, 390, 412 and 430 CSS px, light and dark themes. These do not replace physical Android Chrome testing.
- [ ] Student routine, CQ, MCQ Booster and Admin pages have no horizontal overflow.
- [ ] Sticky Draft/Final controls remain reachable above the safe area.
- [ ] Bengali prompts/answers wrap; file picker and keyboard do not obscure controls.
- [ ] Main touch controls are at least 44px high.
- [ ] Dark surfaces, borders, selected states, errors and text remain readable.
- [ ] Physical Android keyboard, safe-area and touch test completed.

## Accessibility and regression
- [ ] CQ textareas and file/delete controls have accessible names.
- [ ] Authenticated Student and Admin pages have no critical axe violations.
- [ ] Keyboard navigation and focus visibility work.
- [ ] Existing Practice, Live Exams, Results, CQ, auth and navigation regressions checked.

## Isolated test environment
The CI fixture under \`.ci/supabase-routine\` is a separate local Supabase project using synthetic users and generated data. It copies exact branch migrations; it does not link to Production and uses no Production credentials. Supabase CLI v3.4.0 runs local Docker services only. GitHub Actions is manual-only with a required confirmation that included free minutes remain and paid overage is disabled. No paid Vercel Sandbox or hosted Supabase branch is used.

## Verification state
Standard app CI and isolated integration are separate. Build/typecheck/lint/unit success does not prove authenticated browser or real Storage API tests passed. Record exact workflow run IDs; never mark pending checks as passed.
