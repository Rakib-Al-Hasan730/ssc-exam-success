# Testing guide

## Automated checks

The GitHub Actions workflow runs, in order:

1. `bun install --frozen-lockfile`
2. `bun run build` (also regenerates the TanStack route tree)
3. `bun run typecheck`
4. `bun run lint` (ESLint rules; legacy Prettier formatting is not enforced)
5. `bun run test`

The current unit tests cover Bangladesh phone normalization and app route matching. They do not connect to production Supabase or create real users.

## Local checks

From the project directory:

```bash
bun install --frozen-lockfile
bun run build
bun run typecheck
bun run lint
bun run test
bun run dev
```

## Supabase staging smoke test

Use a separate staging Supabase project with test-only data. Never run these checks against real student accounts.

- Register Student A and Student B with verified test phone numbers.
- Confirm both accounts receive only the `student` role.
- Bootstrap one verified test admin using the reviewed first-admin script.
- Confirm Student A cannot open the admin route or modify role rows.
- Confirm Student A cannot read Student B's profile, attempts, CQ submissions, or private files.
- Confirm neither student can read `mcq_answers` directly.
- Create and publish a small live exam.
- Start it as Student A, answer several questions, wait for autosave, refresh, and confirm answers return.
- Disconnect the network, change an answer, refresh while offline, reconnect, and confirm the saved answer is restored/synced.
- Change the device clock; confirm the displayed deadline is based on server time and the score is decided by Postgres time.
- Try a second submission; it must return the same completed attempt/result rather than create another result.
- Try to edit a published exam's question, answer key, paper, and settings while an attempt is active; each change must be rejected.
- Upload allowed CQ files; verify files over 10 MB and unsupported MIME types are rejected by Storage.
- Force a CQ submission metadata insert failure and verify uploaded files are cleaned up.

## Before a real exam

Test on at least one low-end Android phone and one desktop browser. Use a separate student account per device. Record the exact exam ID, attempt IDs, browser, network conditions, and expected/actual results. Do not use real student data in automated tests.
