# Changelog

## Unreleased

### Phase 1

- Replace the starter page with demo sign-in, a library of shared AI Assessors, the pre-session notice, and a mock practice session.
- Store turns in D1 and whiteboard snapshots in R2.
- Create the live database schema and demo seed on first request, because deploy does not apply migrations.

### Phase 0

- Document how PractiView maps onto the hack-day template (`docs/architecture.md`).
- Add the initial D1 schema and an idempotent local seed: one demo mentor, two demo mentees, and two AI Assessors with four made-up questions each.
