# PractiView: product spec (hack-day prototype)

> **Hack-day context.** This is built during a hack day on infrastructure the organisers already set up:
> - **Repo:** https://github.com/poteris-hackday-projects/hd1-practiview (public)
> - **Live app:** https://hd1-practiview.poteris.dev (every push to `main` deploys)
> - **Runtime:** Cloudflare, with bindings `DB` (database), `BUCKET` (file storage), `EMAIL` (sending email) and `ASSETS`
> - **AI:** one OpenRouter key with **$25 of credit for the whole project**, including local development
>
> The repo's existing README and config describe how the template works. Where they conflict with this spec, **the template wins**, and the agent should say so.

## 1. Summary

PractiView lets students from under-represented backgrounds practise university admissions interviews (e.g. Cambridge Engineering) with AI interviewers.

Volunteer mentors, usually university students who went through the same interviews, create **AI Assessors** without writing code. An AI Assessor is an AI interviewer agent with:

- a question bank drawn from the mentor's real experience, with guidance, hints and follow-ups
- an instructions field that sets its interviewing style
- an AI avatar (an illustrated avatar with a browser voice for the hack day; a live video avatar is a stretch goal)

Mentors share AI Assessors with their mentees. Mentees then hold practice interviews with an AI Assessor through:

- a talking avatar
- a shared whiteboard the AI Assessor reviews
- buttons for "Done", "A bit stuck…" and a record button for spoken answers

The aim is to feel like a real online interview, while making clear at all times that the interviewer is AI.

## 1a. Naming and wording

- Product name: **PractiView** (always written this way: capital P, capital V, one word).
- The AI interviewer agents are **AI Assessors**. Always write "AI Assessor" in the interface, never just "Assessor", so students can always see it is AI.
- Use British English throughout the interface. "Practice" is the noun and "practise" is the verb: "Practice session", but "Practise with an AI Assessor".
- Repo: `hd1-practiview`.

## 2. Users and roles

| Role | Who | Can do |
|---|---|---|
| Mentor | University student or graduate volunteer | Create, edit, test and share AI Assessors. View sessions of mentees who have chosen to share them. |
| Mentee | School student (often under 18) | Browse AI Assessors shared with them, run practice sessions, review their own feedback, share sessions with their mentor. |
| Admin | Platform owner | Manage users, hide or remove any AI Assessor, view usage. |

Sign-up: email magic link, sent through the `EMAIL` binding (in local dev, emails go to Mailpit). A mentee joins a mentor through an invite code or link the mentor generates.

**Demo login (hack day):** because the live app is public and judged on the day, also provide a "Try the demo" button. It signs in as a seeded demo mentor or demo mentee with made-up data. Demo accounts can't email anyone and are reset by the seed script.

## 3. Mentor features

### 3.1 AI Assessor builder (no-code form, saved as a draft until published)

- **Basics:** name, university (free text plus suggestions, e.g. Cambridge, Oxford, Imperial), subject (e.g. Engineering), interview type (technical, personal statement, general), difficulty (1–3), expected length (10/20/30 min).
- **Instructions:** free text such as "Be friendly but probing. Push for reasoning, not answers. Ask the candidate to sketch before calculating." Give 3 example templates the mentor can start from.
- **Knowledge (question bank):** an ordered list. Each question has:
  - question text (Markdown and LaTeX supported, e.g. `$F = ma$`)
  - optional image (e.g. a diagram)
  - guidance for the AI: what a strong answer covers and common mistakes
  - a hint ladder: hint 1 (nudge), hint 2 (bigger hint), hint 3 (worked step)
  - follow-up questions to ask once the candidate gets there
  - whether it needs the whiteboard
- **Bulk import:** paste a list of questions, and the LLM drafts the guidance, hints and follow-ups for the mentor to edit. Everything the AI generates is marked "AI draft – review" until the mentor edits or approves it.
- **Avatar:** choose from a set of 6–8 illustrated, clearly non-photographic avatars and the browser voices available, and set a display name (e.g. "Ada – AI Assessor"). **Not allowed:** uploading photos or video of real people, or naming an AI Assessor after a real person such as a real admissions tutor. Photoreal live video avatars are a stretch goal (phase 7) and must use the vendor's stock AI avatars.
- **Test mode:** the mentor runs a full practice session as if they were a mentee. Test sessions are labelled and excluded from stats.
- **Share:** publish to (a) specific mentees, (b) everyone linked to this mentor, or (c) a share link. Mentors can unpublish at any time.

### 3.2 Mentor dashboard

- A list of the mentor's AI Assessors, with session counts.
- Mentee sessions the mentee has chosen to share: transcript, whiteboard snapshots and feedback report.

## 4. Mentee features

### 4.1 Library

- Grid of AI Assessors available to the mentee, filterable by university, subject, interview type and difficulty.
- Each card shows the avatar thumbnail, name, university and subject, length, and which mentor made it.

### 4.2 Pre-session check

- Camera is optional (only the avatar is on video). Mic and speaker test.
- A clear notice: "You're talking to an AI interviewer created by your mentor. It can make mistakes. Your audio is converted to text and is not stored as audio." Must be acknowledged before starting.

### 4.3 Interview session (core screen)

Layout: the avatar video tile on the left (about a third of the width), the whiteboard on the right (about two thirds), and a control bar along the bottom.

Controls:

- **Record (mic button):** press to start, press again to stop. Audio is transcribed and sent to the AI Assessor as the candidate's answer. Also allow push-to-talk with the space bar.
- **Done:** "I've finished writing on the whiteboard." Snapshot the whiteboard as an image (resized as in 5.4) and send it to the LLM with the current question's turns. The AI Assessor responds by voice.
- **A bit stuck…:** the AI Assessor gives the next hint on the ladder. Hints are counted.
- **Skip question**, and **End interview**.
- A small "AI interviewer" label is always visible on the avatar tile.
- A live captions panel, which can be collapsed, shows what the AI Assessor says.

Session flow:

1. The AI Assessor greets the candidate and asks a warm-up question.
2. It works through the question bank in order (or picks 3–5 if the bank is long and time is short).
3. For each question:
   1. It asks the question and shows any question image on the whiteboard background.
   2. It listens to spoken answers and reviews whiteboard snapshots on "Done".
   3. It asks follow-ups when the reasoning is sound.
   4. It gives hints from the ladder when asked, or after about 60 seconds of silence (configurable).
4. It ends politely when the time runs out or the questions are finished.

Whiteboard: freehand pen, eraser, straight line, text and undo, plus a clear-page button. Each "Done" press saves a snapshot to the session.

### 4.4 Feedback report (generated after the session)

- Per question: what went well, what to improve, hints used, and a short model approach based on the mentor's guidance.
- Overall: communication, reasoning out loud, use of the whiteboard, and response to hints, each rated 1–4 with a one-line comment.
- Full transcript and whiteboard snapshots.
- A "Share with my mentor" toggle, off by default.

## 5. AI behaviour

### 5.1 Interviewer system prompt (template, filled per AI Assessor)

```
You are {{assessor_name}}, an AI Assessor for {{university}} {{subject}} admissions practice.
You are an AI. If asked, say so plainly. Never claim to be a real person or to represent the university.

Style instructions from the mentor:
{{mentor_instructions}}

Your job: run a realistic practice interview. Assess the candidate's reasoning, not just final answers.
Rules:
- Ask one question at a time. Keep spoken turns short (under 60 words) – this is a conversation.
- Never give the full answer. When the candidate asks for help, give ONLY the next hint in the ladder for the current question.
- Encourage thinking aloud. If they go quiet, prompt gently.
- When reviewing a whiteboard image, comment specifically on what is drawn or written (diagrams, equations, steps). If it is illegible, say so kindly and ask them to explain verbally.
- Stay on admissions interview topics. If the candidate raises anything personal, distressing, or a safeguarding concern, respond kindly, do not counsel, suggest they speak to their mentor or a trusted adult, and set the flag safeguarding_concern=true in your tool output.
- Be encouraging and respectful. Never comment on the candidate's appearance, accent, background or school.

Current question ({{question_index}} of {{question_total}}):
{{question_text}}
Guidance for you (hidden from candidate): {{guidance}}
Hints used so far: {{hints_used}} of 3. Next hint: {{next_hint}}
Follow-ups available: {{follow_ups}}
```

### 5.2 Structured output

On each turn the LLM returns JSON:

```json
{
  "say": "text the avatar speaks",
  "action": "continue | give_hint | next_question | end",
  "hint_level_used": 0,
  "safeguarding_concern": false
}
```

Validate it with a schema (zod). If the JSON is invalid, retry once, then fall back to a safe holding line.

### 5.3 Models and services (all via the hack-day setup)

- **LLM: OpenRouter.** Use its OpenAI-compatible API, called from **server code only** with the project's OpenRouter key (a secret; find its exact variable name in the README or the Environment page). The model comes from the plain setting `OPENROUTER_MODEL`, which must be a model that accepts images, for whiteboard review. Wrap it in an `LLMProvider` interface, with a `MockLLMProvider` that returns scripted responses.
- **Speech-to-text:** the browser's built-in speech recognition (Web Speech API) where available, with a typed-answer box as the fallback. This costs nothing and needs no key. Note in the pre-session notice that some browsers process speech on their provider's servers. Behind a `TranscriptionProvider` interface.
- **Avatar voice and face:** an `AvatarProvider` interface.
  - `StaticAvatarProvider` (the hack-day default): an illustrated, clearly non-photographic avatar with a simple speaking animation, voiced by the browser's speech synthesis. Free.
  - `LiveAvatarProvider` (stretch goal only): a real-time video avatar such as HeyGen LiveAvatar or Tavus, in avatar-only mode so **our** LLM decides what is said. It needs its own vendor key as an extra secret, and is **not** paid for by the $25 OpenRouter credit.

### 5.4 Budget guardrails ($25 total, shared with local development)

- `MockLLMProvider` is the **default in local development**. Use the real key locally only when testing AI behaviour on purpose.
- Before sending, resize whiteboard snapshots to a maximum of 1024 px on the longest side, as JPEG or WebP.
- Send only the current question's turns plus a short running summary, never the full transcript every turn.
- Cap the output at about 300 tokens per interviewer turn and 1,500 for the feedback report.
- Limits: 40 interviewer turns per session and 5 sessions per user per day. Demo accounts get 2 sessions per day.
- Log the token usage of every LLM call to the database, and show the running total spend on an admin page.
- If the OpenRouter call fails or credit runs out, switch to the mock with a visible notice instead of crashing.

## 6. Safety, privacy and safeguarding (requirements, not extras)

- Mentees may be under 18. Follow the principles of the UK ICO Age Appropriate Design Code: collect as little data as possible, privacy settings on by default, no tracking or ads.
- Store transcripts and whiteboard images (in `BUCKET`) only. **Do not store any audio.**
- Sessions are private to the mentee unless they share them.
- The AI nature of the interviewer is disclosed before the session and labelled throughout it. No real-person likenesses.
- A safeguarding flag (from 5.1) notifies the admin, not the mentor directly, and shows the student a short message about speaking to a trusted adult.
- Users can delete their account and all their data. Admins can remove any AI Assessor.
- Rate limits per user per day on sessions and minutes, to control AI costs.
- **The hack-day app uses fake demo data only.** The repo and live URL are public, so no real student uses it on the day.
- Before any pilot with real students, ZeroGravity (or whichever partner charity) must review and approve the safeguarding and data handling.

## 7. Tech stack

**Use the stack the hack-day template already provides.** Read the repo's README, `package.json`, Wrangler config, `.env.development` and the build settings before choosing anything. The fixed parts are:

- **Package manager: pnpm.** The app runs locally with `pnpm dev` at http://localhost:8787. `pnpm preview` runs a production-like build.
- **Hosting:** Cloudflare, deployed automatically on every push to `main`.
- **Database:** the `DB` binding (check the template for which database it is; if it is Cloudflare D1, it is SQLite). It runs locally through Wrangler. Write migrations as files in the repo.
- **Files:** the `BUCKET` binding, for whiteboard images and question images.
- **Email:** the `EMAIL` binding for magic links (Mailpit locally, set up through `SMTP_URL`).
- **Plain settings** (`OPENROUTER_MODEL`, `SITE_URL`, `SMTP_URL`) are changed by committing changes to config, not as secrets.
- **Secrets** (the OpenRouter key and any added later) are read in **server code only**. Locally they live in `.env.development.local`, which is gitignored and must never be committed.

Within that template, prefer:

- TypeScript in strict mode
- **tldraw** (or Excalidraw) for the whiteboard, exporting an image on "Done"
- **zod** for validating all inputs and all LLM output
- **Vitest** for unit tests and one **Playwright** happy-path test for the core session

Do not add Supabase, Vercel, Firebase or any other hosting or database service. If the template has no access-control layer, enforce who-can-see-what in server code on every request, and test it.

## 8. Data model (initial; adapt the types to the `DB` database)

- `profiles` (id, role, display_name, created_at)
- `mentor_mentee_links` (mentor_id, mentee_id, created_at)
- `invite_codes` (code, mentor_id, expires_at)
- `assessors` (id, mentor_id, name, university, subject, interview_type, difficulty, duration_min, instructions, avatar_provider, avatar_id, voice_id, status [draft/published], created_at)
- `assessor_questions` (id, assessor_id, order, text, image_url, guidance, hint_1, hint_2, hint_3, follow_ups[], uses_whiteboard, ai_drafted)
- `assessor_shares` (assessor_id, scope [mentee/all_mentees/link], mentee_id nullable, link_token nullable)
- `sessions` (id, assessor_id, mentee_id, is_test, started_at, ended_at, shared_with_mentor, safeguarding_flag)
- `session_turns` (id, session_id, speaker [assessor/candidate], text, action, hint_level, created_at)
- `whiteboard_snapshots` (id, session_id, question_id, image_url, created_at)
- `feedback_reports` (session_id, json, created_at)

## 9. Out of scope for the hack day

- Real student data and real pilots
- Payments, mobile apps and multiple languages
- Mentor custom avatars cloned from their own face or voice
- The avatar watching the mentee's webcam
- Analytics beyond the token and cost log

## 10. Build phases (hack day: smallest demo first, then layer on)

Each phase ends with a working app, a pull request, and a check on the live URL after merging.

0. **Understand the template (no feature code).** Read the README and config, run `pnpm dev`, and confirm the database, bucket and email work locally. Write a short `docs/architecture.md` describing how PractiView maps onto the template. Add a seed script with 1 demo mentor, 2 demo mentees and 2 AI Assessors ("Cambridge – Engineering", "Imperial – Mechanical Engineering"), each with 4 made-up questions.
1. **Core session, all mocks (the demo spine).** Use the demo login and the session screen with `StaticAvatarProvider`, the whiteboard, Record (Web Speech), the typed-answer fallback, Done, A bit stuck…, Skip and End. Run the interviewer loop with structured output using `MockLLMProvider`. **This must be merged and live before anything else.**
2. **Real AI via OpenRouter.** Switch the interviewer loop and whiteboard review to OpenRouter, with every item in the budget guardrails (5.4) and the cost log.
3. **AI Assessor builder.** The no-code form, question bank with hint ladder, AI-drafted bulk import, test mode, publish and share.
4. **Mentee library and feedback report.** Filters, the post-session report, and "Share with my mentor".
5. **Accounts.** Magic link through `EMAIL`, roles, invite codes, and access checks with tests.
6. **Safety and polish.** Disclosure screens, the safeguarding flag flow, account deletion, an accessibility pass, a README with screenshots, and a 2-minute demo script in `docs/demo.md`.
7. **Stretch: live video avatar.** Add `LiveAvatarProvider` for one vendor, falling back to the static avatar.

If time runs short, stop after any phase: everything merged is already live and demoable.

## 11. Acceptance criteria for the hack-day demo

- On https://hd1-practiview.poteris.dev, a judge can click "Try the demo" and finish a short practice session with an AI Assessor. The session uses the whiteboard, a hint and a spoken or typed answer, and ends with feedback.
- A demo mentor can create and test a new AI Assessor in under 5 minutes without writing code.
- The app runs locally with `pnpm dev` and **no OpenRouter key**, using the mocks.
- Total OpenRouter spend is visible on the admin page and stays well under $25.
- Nothing secret is in the public repo, and CI and deploy are green.
