import { error, type Cookies } from '@sveltejs/kit';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { mockTurn, type InterviewEvent, type Question } from '#lib/interviewer/mock.js';
import { replay, type StoredTurn } from '#lib/interviewer/progress.js';
import { readDemo, type DemoId } from '#lib/server/demo.js';

const DAILY_LIMIT = 2;
const TURN_LIMIT = 40;

export type Profile = {
	id: DemoId;
	role: 'mentor' | 'mentee';
	displayName: string;
};

export type AssessorCard = {
	id: string;
	name: string;
	university: string;
	subject: string;
	interviewType: string;
	difficulty: number;
	durationMin: number;
	avatarId: string;
	mentorName: string;
};

type AssessorDetail = AssessorCard & {
	questions: Question[];
};

export type TurnRow = {
	id: string;
	speaker: 'assessor' | 'candidate';
	text: string;
	action: string | null;
	hintLevel: number | null;
	createdAt: string;
};

export type SnapshotRow = { id: string; createdAt: string };

type SessionRow = {
	id: string;
	assessorId: string;
	menteeId: string;
	isTest: boolean;
	endedAt: string | null;
	safeguardingFlag: boolean;
	durationMin: number;
	assessorName: string;
	avatarId: string;
	voice: string;
};

function todayStart() {
	return new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z';
}

export async function currentProfile(db: D1Database, cookies: Cookies): Promise<Profile | null> {
	const id = readDemo(cookies);
	if (!id) return null;
	const row = await db
		.prepare('SELECT id, role, display_name FROM profiles WHERE id = ?')
		.bind(id)
		.first<{ id: DemoId; role: 'mentor' | 'mentee'; display_name: string }>();
	if (!row) return null;
	return { id: row.id, role: row.role, displayName: row.display_name };
}

export async function sessionsToday(db: D1Database, profileId: string) {
	const row = await db
		.prepare('SELECT COUNT(*) AS n FROM sessions WHERE mentee_id = ? AND started_at >= ?')
		.bind(profileId, todayStart())
		.first<{ n: number }>();
	return row?.n ?? 0;
}

export async function listAssessors(db: D1Database, profile: Profile): Promise<AssessorCard[]> {
	const sql =
		profile.role === 'mentor'
			? `SELECT a.id, a.name, a.university, a.subject, a.interview_type, a.difficulty,
				a.duration_min, a.avatar_id, p.display_name AS mentor_name
			FROM assessors a JOIN profiles p ON p.id = a.mentor_id
			WHERE a.mentor_id = ? ORDER BY a.name`
			: `SELECT a.id, a.name, a.university, a.subject, a.interview_type, a.difficulty,
				a.duration_min, a.avatar_id, p.display_name AS mentor_name
			FROM assessors a JOIN profiles p ON p.id = a.mentor_id
			WHERE a.status = 'published' AND EXISTS (
				SELECT 1 FROM assessor_shares s
				WHERE s.assessor_id = a.id AND (
					(s.scope = 'mentee' AND s.mentee_id = ?)
					OR (s.scope = 'all_mentees' AND EXISTS (
						SELECT 1 FROM mentor_mentee_links l
						WHERE l.mentor_id = a.mentor_id AND l.mentee_id = ?
					))
				)
			)
			ORDER BY a.university, a.name`;
	const binds = profile.role === 'mentor' ? [profile.id] : [profile.id, profile.id];
	const result = await db
		.prepare(sql)
		.bind(...binds)
		.all<{
			id: string;
			name: string;
			university: string;
			subject: string;
			interview_type: string;
			difficulty: number;
			duration_min: number;
			avatar_id: string;
			mentor_name: string;
		}>();
	return result.results.map((row) => ({
		id: row.id,
		name: row.name,
		university: row.university,
		subject: row.subject,
		interviewType: row.interview_type,
		difficulty: row.difficulty,
		durationMin: row.duration_min,
		avatarId: row.avatar_id,
		mentorName: row.mentor_name
	}));
}

async function loadAssessor(db: D1Database, assessorId: string): Promise<AssessorDetail | null> {
	const row = await db
		.prepare(
			`SELECT a.id, a.name, a.university, a.subject, a.interview_type, a.difficulty,
				a.duration_min, a.avatar_id, a.mentor_id, a.status, p.display_name AS mentor_name
			FROM assessors a JOIN profiles p ON p.id = a.mentor_id WHERE a.id = ?`
		)
		.bind(assessorId)
		.first<{
			id: string;
			name: string;
			university: string;
			subject: string;
			interview_type: string;
			difficulty: number;
			duration_min: number;
			avatar_id: string;
			mentor_id: string;
			status: string;
			mentor_name: string;
		}>();
	if (!row) return null;
	const questions = await db
		.prepare(
			`SELECT id, text, hint_1, hint_2, hint_3, follow_ups, uses_whiteboard
			FROM assessor_questions WHERE assessor_id = ? ORDER BY sort_order`
		)
		.bind(assessorId)
		.all<{
			id: string;
			text: string;
			hint_1: string;
			hint_2: string;
			hint_3: string;
			follow_ups: string;
			uses_whiteboard: number;
		}>();
	return {
		id: row.id,
		name: row.name,
		university: row.university,
		subject: row.subject,
		interviewType: row.interview_type,
		difficulty: row.difficulty,
		durationMin: row.duration_min,
		avatarId: row.avatar_id,
		mentorName: row.mentor_name,
		mentorId: row.mentor_id,
		status: row.status,
		questions: questions.results.map((question) => ({
			id: question.id,
			text: question.text,
			hints: [question.hint_1, question.hint_2, question.hint_3],
			followUps: JSON.parse(question.follow_ups) as string[],
			usesWhiteboard: question.uses_whiteboard === 1
		}))
	} as AssessorDetail & { mentorId: string; status: string };
}

export async function assessorFor(
	db: D1Database,
	profile: Profile,
	assessorId: string
): Promise<AssessorCard | null> {
	const allowed = await listAssessors(db, profile);
	return allowed.find((assessor) => assessor.id === assessorId) ?? null;
}

async function insertTurn(
	db: D1Database,
	sessionId: string,
	speaker: 'assessor' | 'candidate',
	text: string,
	action: string | null,
	hintLevel: number | null
) {
	const id = crypto.randomUUID();
	await db
		.prepare(
			`INSERT INTO session_turns (id, session_id, speaker, text, action, hint_level, created_at)
			VALUES (?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(id, sessionId, speaker, text, action, hintLevel, new Date().toISOString())
		.run();
	return id;
}

export async function startSession(db: D1Database, profile: Profile, assessorId: string) {
	const used = await sessionsToday(db, profile.id);
	if (used >= DAILY_LIMIT) {
		return { error: 'This demo account has used its two practice sessions for today.' as const };
	}
	const assessor = await loadAssessor(db, assessorId);
	const allowed = await assessorFor(db, profile, assessorId);
	if (!assessor || !allowed) error(404, 'That AI Assessor is not available.');
	const sessionId = crypto.randomUUID();
	const isTest = profile.role === 'mentor' ? 1 : 0;
	await db
		.prepare(
			`INSERT INTO sessions (
				id, assessor_id, mentee_id, is_test, started_at, ended_at, shared_with_mentor, safeguarding_flag
			) VALUES (?, ?, ?, ?, ?, NULL, 0, 0)`
		)
		.bind(sessionId, assessorId, profile.id, isTest, new Date().toISOString())
		.run();
	const opening = mockTurn(assessor.name, assessor.questions, replay([]), 'start');
	await insertTurn(db, sessionId, 'assessor', opening.say, opening.action, opening.hint_level_used);
	return { sessionId };
}

async function loadQuestions(db: D1Database, assessorId: string) {
	const assessor = await loadAssessor(db, assessorId);
	if (!assessor) error(404, 'That AI Assessor is not available.');
	return assessor;
}

export async function loadRoom(db: D1Database, profile: Profile, sessionId: string) {
	const session = await db
		.prepare(
			`SELECT s.id, s.assessor_id, s.mentee_id, s.is_test, s.ended_at, s.safeguarding_flag,
				a.duration_min, a.name AS assessor_name, a.avatar_id, a.voice_id
			FROM sessions s JOIN assessors a ON a.id = s.assessor_id
			WHERE s.id = ? AND s.mentee_id = ?`
		)
		.bind(sessionId, profile.id)
		.first<{
			id: string;
			assessor_id: string;
			mentee_id: string;
			is_test: number;
			ended_at: string | null;
			safeguarding_flag: number;
			duration_min: number;
			assessor_name: string;
			avatar_id: string;
			voice_id: string;
		}>();
	if (!session) error(404, 'That practice session was not found.');
	const assessor = await loadQuestions(db, session.assessor_id);
	const turnsResult = await db
		.prepare(
			`SELECT id, speaker, text, action, hint_level, created_at
			FROM session_turns WHERE session_id = ? ORDER BY created_at`
		)
		.bind(sessionId)
		.all<{
			id: string;
			speaker: 'assessor' | 'candidate';
			text: string;
			action: string | null;
			hint_level: number | null;
			created_at: string;
		}>();
	const snapshots = await db
		.prepare(
			`SELECT id, created_at FROM whiteboard_snapshots WHERE session_id = ? ORDER BY created_at`
		)
		.bind(sessionId)
		.all<{ id: string; created_at: string }>();
	const turns: TurnRow[] = turnsResult.results.map((turn) => ({
		id: turn.id,
		speaker: turn.speaker,
		text: turn.text,
		action: turn.action,
		hintLevel: turn.hint_level,
		createdAt: turn.created_at
	}));
	const progress = replay(
		turns.map((turn) => ({ speaker: turn.speaker, action: turn.action, hintLevel: turn.hintLevel }))
	);
	const question =
		progress.phase === 'question' ? (assessor.questions[progress.questionIndex] ?? null) : null;
	const room: SessionRow = {
		id: session.id,
		assessorId: session.assessor_id,
		menteeId: session.mentee_id,
		isTest: session.is_test === 1,
		endedAt: session.ended_at,
		safeguardingFlag: session.safeguarding_flag === 1,
		durationMin: session.duration_min,
		assessorName: session.assessor_name,
		avatarId: session.avatar_id,
		voice: session.voice_id
	};
	return {
		session: room,
		question,
		progress,
		turns,
		snapshots: snapshots.results.map((shot) => ({ id: shot.id, createdAt: shot.created_at })),
		questionCount: assessor.questions.length
	};
}

export async function applyEvent(
	db: D1Database,
	profile: Profile,
	sessionId: string,
	event: InterviewEvent,
	candidateText = ''
) {
	const room = await loadRoom(db, profile, sessionId);
	if (room.session.endedAt || room.progress.phase === 'ended') {
		return { error: 'This practice session has ended.' as const };
	}
	if (event === 'answer') {
		const text = candidateText.trim();
		if (!text) return { error: 'Type or record an answer first.' as const };
		await insertTurn(db, sessionId, 'candidate', text, null, null);
	}
	const latest = await loadRoom(db, profile, sessionId);
	const assessor = await loadQuestions(db, latest.session.assessorId);
	const assessorTurns = latest.turns.filter((turn) => turn.speaker === 'assessor').length;
	const turn =
		assessorTurns >= TURN_LIMIT
			? {
					say: 'We have reached the turn limit for this practice session, so we will stop here.',
					action: 'end' as const,
					hint_level_used: latest.progress.hintsUsed,
					safeguarding_concern: false
				}
			: mockTurn(
					assessor.name,
					assessor.questions,
					latest.progress,
					event,
					candidateText
				);
	await insertTurn(db, sessionId, 'assessor', turn.say, turn.action, turn.hint_level_used);
	if (turn.safeguarding_concern) {
		await db.prepare('UPDATE sessions SET safeguarding_flag = 1 WHERE id = ?').bind(sessionId).run();
	}
	if (turn.action === 'end') {
		await db
			.prepare('UPDATE sessions SET ended_at = ? WHERE id = ?')
			.bind(new Date().toISOString(), sessionId)
			.run();
	}
	return { ok: true as const };
}

export async function saveSnapshot(
	db: D1Database,
	bucket: R2Bucket,
	profile: Profile,
	sessionId: string,
	bytes: ArrayBuffer,
	contentType: string
) {
	const room = await loadRoom(db, profile, sessionId);
	if (room.session.endedAt) return { error: 'This practice session has ended.' as const };
	const questionId = room.question?.id ?? (await loadQuestions(db, room.session.assessorId)).questions[0]?.id;
	if (!questionId) error(400, 'This AI Assessor has no questions.');
	const id = crypto.randomUUID();
	const key = `snapshots/${id}.webp`;
	await bucket.put(key, bytes, { httpMetadata: { contentType } });
	await db
		.prepare(
			`INSERT INTO whiteboard_snapshots (id, session_id, question_id, image_url, created_at)
			VALUES (?, ?, ?, ?, ?)`
		)
		.bind(id, sessionId, questionId, key, new Date().toISOString())
		.run();
	await applyEvent(db, profile, sessionId, 'whiteboard');
	return { ok: true as const };
}

export async function readSnapshot(db: D1Database, bucket: R2Bucket, profile: Profile, snapshotId: string) {
	const row = await db
		.prepare(
			`SELECT w.image_url FROM whiteboard_snapshots w
			JOIN sessions s ON s.id = w.session_id
			WHERE w.id = ? AND s.mentee_id = ?`
		)
		.bind(snapshotId, profile.id)
		.first<{ image_url: string }>();
	if (!row) error(404, 'That snapshot was not found.');
	const object = await bucket.get(row.image_url);
	if (!object) error(404, 'That snapshot was not found.');
	return object;
}
