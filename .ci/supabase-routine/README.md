# Local UDVASH integration fixture

This folder is used only by the manually triggered GitHub Actions integration workflow. It is copied into a separate local Supabase project under \`.ci/supabase-routine/supabase\`.

- Synthetic local Auth users and generated CQ/MCQ fixtures only.
- Exact feature-branch UDVASH migrations are copied into the local project.
- The local prerequisite migration contains a read-only copy of the current Production \`submit_practice_mcq\` definition plus minimal supporting tables; it never changes the hosted RPC.
- No \`supabase link\`, remote flag, Production secret, Production data, hosted Supabase branch or paid Vercel Sandbox is used.
- GitHub runner usage is manually gated because the private repository's remaining included free minutes are not visible to the integration. Do not enable paid overage.
- Browser tests cover Student Draft/Final Submit with a persisted attachment, Admin review/delete/grading/publication, Booster manual/timer result, axe critical checks and 320–430px light/dark layout.
- Storage API tests exercise binary upload/download/delete, cross-user access, Draft/Submitted states, metadata ordering, MIME and size limits.
