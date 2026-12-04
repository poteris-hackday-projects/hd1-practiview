# AGENTS.md: working rules for any coding agent in this repo

This repository builds **PractiView**, an AI interview practice platform, during a hack day. The product spec is in `SPEC.md`. The hack-day template's own README explains how the repo, local dev and deploys work.

**Read both before any task.** If they conflict, the template's README and config win for anything technical; flag the conflict to the owner.

## Hack-day facts

- The repo is **public**: https://github.com/poteris-hackday-projects/hd1-practiview
- **Every push to `main` deploys** to https://hd1-practiview.poteris.dev
- Only the owner (Sarkis-Paul) can push to or merge into `main`. Everyone else, including you, works on branches and opens pull requests.
- The runtime is Cloudflare, with bindings `DB`, `BUCKET`, `EMAIL` and `ASSETS`. Use the template's stack; don't add other hosting or database services.
- Run locally with `pnpm dev` (http://localhost:8787). Emails go to Mailpit locally.
- OpenRouter is the only LLM. There is **$25 of credit for the whole project, local dev included.**

## How to work

1. **Plan before you build.** For each phase in SPEC.md section 10, use plan mode, list the files you'll touch, and wait for approval.
2. **One branch per phase:** `phase-<n>-<short-name>`, e.g. `phase-1-core-session`. Never commit directly to `main`.
3. **End every phase the same way:**
   - run lint, type-check and tests, and fix any failures
   - check that `pnpm preview` works
   - update `CHANGELOG.md` and keep `README.md` accurate
   - commit on the phase branch, **but don't push**. The owner uses GitHub Desktop to publish branches and open pull requests.
   - write a pull request title and description (summary plus test steps) in your reply, ready for the owner to paste
   - stop and wait while the owner publishes, opens the pull request, reviews and merges
   - if the owner later says you may push and open pull requests yourself (e.g. with the `gh` CLI), do that instead
4. After the owner merges, they pull `main` in GitHub Desktop. Start each new phase branch from the updated `main`, and check that the deploy succeeded and the live URL works before starting the next phase.
5. **Phase 1 (the core demo session) must be merged and live before any other feature.** After that, every merge must leave the live app demoable.
6. **Ask, don't guess.** If the spec or template is unclear, ask.

## Hard rules

- **No secrets anywhere in git.** Secrets are read in server code only. Locally they live in `.env.development.local`, which is gitignored: never commit it, print it, or copy its values into code, logs, tests or pull requests.
- **Do not change** the bindings (`DB`, `BUCKET`, `EMAIL`, `ASSETS`), deploy workflow, or Cloudflare and Wrangler config unless the owner asks.
- **Protect the $25 budget.** Use `MockLLMProvider` by default in local dev and tests. Never call OpenRouter in automated tests or loops. Follow SPEC.md section 5.4.
- **Fake data only.** Seed and demo data are made up. No real student data, ever; the repo and app are public.
- **Safeguarding is a requirement** (SPEC.md section 6) in every phase. Users may be under 18.
- **AI is always disclosed.** Every interface element showing an interviewer says "AI Assessor".
- **British English** in the interface: "practise" (verb), "practice" (noun).

## Conventions

- pnpm, TypeScript in strict mode, zod for all validation and LLM output
- Database changes as migration files in the repo, plus an idempotent seed script
- Vitest for unit tests; one Playwright happy path for the core session
- Small, focused files; nothing over about 300 lines without a good reason
