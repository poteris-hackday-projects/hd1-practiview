# PractiView on the hack-day template

PractiView is the SvelteKit app in this repository. It runs as a Cloudflare Worker. This note is the map from the product spec (`SPEC.md`) onto the template. Where the spec and the template disagree, the template is what the code follows.

## Runtime

- SvelteKit 5, Vite, and `@sveltejs/adapter-cloudflare`.
- Worker name `hd1-practiview`. `workers_dev` stays `false`.
- Live site: https://hd1-practiview.poteris.dev, on every push to `main`.
- The deploy workflow builds the app and runs `wrangler deploy`. It does not apply database migrations or the seed. Those are local commands below. Applying them to the live database is a separate step for the owner, after a merge.

## Bindings

App code reaches Cloudflare through `event.platform.env`:

| Binding | Service | PractiView use |
| --- | --- | --- |
| `DB` | D1 database `hd1-practiview` (SQLite) | Profiles, AI Assessors, questions, sessions, turns, feedback |
| `BUCKET` | R2 bucket `hd1-practiview` | Question images and whiteboard snapshots |
| `EMAIL` | Send only as `hd1-practiview@poteris.dev` | Magic-link mail on the live Worker |
| `ASSETS` | Built static files | The SvelteKit site |

`pnpm dev` starts Vite on http://localhost:5173. The Cloudflare adapter opens Wrangler's platform proxy, so that process uses the local D1 database, R2 bucket and email binding under `.wrangler/`. `pnpm preview` builds and runs Wrangler on http://localhost:8787. Neither command writes to the live database.

The spec text that points `pnpm dev` at port 8787 is out of date. Port 5173 is the dev server. Port 8787 is the preview server.

## Settings and secrets

Plain settings are committed. `wrangler.jsonc` `vars` holds `OPENROUTER_MODEL` for the live Worker. `.env.development` holds laptop values: `SITE_URL`, `SMTP_URL`, and `OPENROUTER_MODEL`.

Secrets, including `OPENROUTER_API_KEY`, are read only in server code from `$app/env/private` (`src/env.ts`). On a laptop they live in `.env.development.local`, which git ignores. They are never printed or committed.

`OPENROUTER_MODEL` stays `openrouter/auto` until a later phase chooses a model that accepts images. That change is a commit to `wrangler.jsonc` and needs the owner's approval, because the Wrangler file is otherwise left alone.

## Database

Migrations live in `migrations/`. Local commands apply them only to the local database:

```sh
pnpm db:migrate:local
pnpm db:seed:local
```

`0001_initial.sql` is the spec's initial tables, adapted for SQLite:

- The question order column is `sort_order`.
- `follow_ups` and `report_json` are JSON text.
- Flags such as `uses_whiteboard` are integers `0` or `1`.

`scripts/seed.sql` is idempotent (`INSERT OR IGNORE` on fixed ids). It inserts made-up data only:

- Mentor Jordan Adeyemi (`mentor-demo`)
- Mentees Sam Okonkwo (`mentee-sam`) and Priya Shah (`mentee-priya`), both linked to Jordan
- Ada – AI Assessor, Cambridge Engineering (`assessor-cam-eng`)
- Noor – AI Assessor, Imperial Mechanical Engineering (`assessor-imp-mech`)
- Four invented questions on each assessor

There is no `db:*:remote` script. That avoids a package script that could write to the live database by mistake.

The deploy workflow still does not run migrations. On each new Worker isolate, the first request runs `CREATE TABLE IF NOT EXISTS` and the idempotent seed, including share rows, through the `DB` binding. Later requests in that isolate skip the work. This is how the live demo gets its tables without a change to the deploy workflow. It does not alter columns that already exist.

## Files

Whiteboard snapshots and question images go in `BUCKET`. Session audio is not stored. The browser transcribes speech and speaks the AI Assessor's lines.

## Email

Two different mechanisms exist in the template:

- On the live Worker, mail is sent with the `EMAIL` binding, from `hd1-practiview@poteris.dev` only.
- On a laptop, Mailpit receives SMTP at `smtp://localhost:1025`. Read it at http://localhost:8025. Start Mailpit with `npx mailpit`.

Magic links in a later phase will use `EMAIL` when that binding can send, and SMTP to Mailpit when `SMTP_URL` is set. The local email binding does not deliver into Mailpit by itself.

## AI

`src/lib/server/llm.ts` is the template's single OpenRouter call. A later phase wraps it in an `LLMProvider`. `MockLLMProvider` is the default for local development and tests, so the shared OpenRouter credit is not spent by accident. The real key is for a deliberate check of model behaviour.

The interviewer returns JSON (`say`, `action`, `hint_level_used`, `safeguarding_concern`), checked with zod, once that phase exists. Whiteboard images are resized before they are sent. Token use is logged. If OpenRouter fails, the session falls back to the mock and shows a notice.

Every screen that shows an interviewer says "AI Assessor".

## What Phase 1 adds

The home page replaces the Plain English example with demo sign-in. Sam Okonkwo sees the shared AI Assessors. A practice session uses an illustrated avatar, browser speech, a whiteboard, and `MockLLMProvider`. Turns are stored in D1 and whiteboard snapshots in R2. OpenRouter is not called. Bindings, `wrangler.jsonc`, and the deploy workflow are unchanged.

## Later phases

1. Core session on the demo seed, with the static avatar, whiteboard, and mock interviewer. This is the first feature that must be live.
2. OpenRouter for the interviewer and whiteboard review, plus the budget limits.
3. No-code AI Assessor builder, test mode, publish and share.
4. Mentee library and feedback report.
5. Magic-link accounts, roles, invite codes, and access checks.
6. Safeguarding flag, account deletion, accessibility, screenshots, and the demo script.
7. Stretch: a live video avatar that still uses our interviewer for the words.
