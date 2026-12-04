-- Initial PractiView schema for D1 (SQLite).
-- `sort_order` is the spec's question `order` column: ORDER is awkward to quote in every query.
-- `follow_ups` and `report_json` are JSON text.
-- Booleans are integers 0 or 1.

CREATE TABLE profiles (
	id TEXT PRIMARY KEY,
	role TEXT NOT NULL CHECK (role IN ('mentor', 'mentee', 'admin')),
	display_name TEXT NOT NULL,
	created_at TEXT NOT NULL
);

CREATE TABLE mentor_mentee_links (
	mentor_id TEXT NOT NULL REFERENCES profiles (id),
	mentee_id TEXT NOT NULL REFERENCES profiles (id),
	created_at TEXT NOT NULL,
	PRIMARY KEY (mentor_id, mentee_id),
	CHECK (mentor_id <> mentee_id)
);

CREATE TABLE invite_codes (
	code TEXT PRIMARY KEY,
	mentor_id TEXT NOT NULL REFERENCES profiles (id),
	expires_at TEXT
);

CREATE TABLE assessors (
	id TEXT PRIMARY KEY,
	mentor_id TEXT NOT NULL REFERENCES profiles (id),
	name TEXT NOT NULL,
	university TEXT NOT NULL,
	subject TEXT NOT NULL,
	interview_type TEXT NOT NULL CHECK (interview_type IN ('technical', 'personal_statement', 'general')),
	difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
	duration_min INTEGER NOT NULL CHECK (duration_min IN (10, 20, 30)),
	instructions TEXT NOT NULL,
	avatar_provider TEXT NOT NULL,
	avatar_id TEXT NOT NULL,
	voice_id TEXT NOT NULL,
	status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
	created_at TEXT NOT NULL
);

CREATE INDEX assessors_mentor_id ON assessors (mentor_id);

CREATE TABLE assessor_questions (
	id TEXT PRIMARY KEY,
	assessor_id TEXT NOT NULL REFERENCES assessors (id),
	sort_order INTEGER NOT NULL,
	text TEXT NOT NULL,
	image_url TEXT,
	guidance TEXT NOT NULL,
	hint_1 TEXT NOT NULL,
	hint_2 TEXT NOT NULL,
	hint_3 TEXT NOT NULL,
	follow_ups TEXT NOT NULL,
	uses_whiteboard INTEGER NOT NULL CHECK (uses_whiteboard IN (0, 1)),
	ai_drafted INTEGER NOT NULL CHECK (ai_drafted IN (0, 1)),
	UNIQUE (assessor_id, sort_order)
);

CREATE INDEX assessor_questions_assessor_id ON assessor_questions (assessor_id);

CREATE TABLE assessor_shares (
	id TEXT PRIMARY KEY,
	assessor_id TEXT NOT NULL REFERENCES assessors (id),
	scope TEXT NOT NULL CHECK (scope IN ('mentee', 'all_mentees', 'link')),
	mentee_id TEXT REFERENCES profiles (id),
	link_token TEXT,
	CHECK (
		(scope = 'mentee' AND mentee_id IS NOT NULL AND link_token IS NULL)
		OR (scope = 'all_mentees' AND mentee_id IS NULL AND link_token IS NULL)
		OR (scope = 'link' AND mentee_id IS NULL AND link_token IS NOT NULL)
	)
);

CREATE INDEX assessor_shares_assessor_id ON assessor_shares (assessor_id);

CREATE TABLE sessions (
	id TEXT PRIMARY KEY,
	assessor_id TEXT NOT NULL REFERENCES assessors (id),
	mentee_id TEXT NOT NULL REFERENCES profiles (id),
	is_test INTEGER NOT NULL CHECK (is_test IN (0, 1)),
	started_at TEXT NOT NULL,
	ended_at TEXT,
	shared_with_mentor INTEGER NOT NULL CHECK (shared_with_mentor IN (0, 1)),
	safeguarding_flag INTEGER NOT NULL CHECK (safeguarding_flag IN (0, 1))
);

CREATE INDEX sessions_assessor_id ON sessions (assessor_id);
CREATE INDEX sessions_mentee_id ON sessions (mentee_id);

CREATE TABLE session_turns (
	id TEXT PRIMARY KEY,
	session_id TEXT NOT NULL REFERENCES sessions (id),
	speaker TEXT NOT NULL CHECK (speaker IN ('assessor', 'candidate')),
	text TEXT NOT NULL,
	action TEXT,
	hint_level INTEGER,
	created_at TEXT NOT NULL
);

CREATE INDEX session_turns_session_id ON session_turns (session_id);

CREATE TABLE whiteboard_snapshots (
	id TEXT PRIMARY KEY,
	session_id TEXT NOT NULL REFERENCES sessions (id),
	question_id TEXT NOT NULL REFERENCES assessor_questions (id),
	image_url TEXT NOT NULL,
	created_at TEXT NOT NULL
);

CREATE INDEX whiteboard_snapshots_session_id ON whiteboard_snapshots (session_id);

CREATE TABLE feedback_reports (
	session_id TEXT PRIMARY KEY REFERENCES sessions (id),
	report_json TEXT NOT NULL,
	created_at TEXT NOT NULL
);
