import { fail, redirect } from '@sveltejs/kit';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import type { Actions, PageServerLoad } from './$types';
import { applyEvent, currentProfile, loadRoom, saveSnapshot } from '#lib/server/sessions.js';

type Platform = { env?: { DB?: D1Database; BUCKET?: R2Bucket } } | undefined;

export const load: PageServerLoad = async ({ cookies, params, platform }) => {
	const db = platform?.env?.DB;
	if (!db) redirect(303, '/');
	const profile = await currentProfile(db, cookies);
	if (!profile) redirect(303, '/');
	return loadRoom(db, profile, params.sessionId);
};

async function event(
	cookies: Parameters<typeof currentProfile>[1],
	platform: Platform,
	sessionId: string,
	name: 'answer' | 'hint' | 'skip' | 'silence' | 'end',
	text = ''
) {
	const db = platform?.env?.DB;
	if (!db) return fail(500, { error: 'The database is not available.' });
	const profile = await currentProfile(db, cookies);
	if (!profile) redirect(303, '/');
	const result = await applyEvent(db, profile, sessionId, name, text);
	if ('error' in result) return fail(400, { error: result.error });
	return { ok: true };
}

export const actions: Actions = {
	answer: async ({ cookies, params, platform, request }) => {
		const text = String((await request.formData()).get('text') ?? '');
		return event(cookies, platform, params.sessionId, 'answer', text);
	},
	hint: async ({ cookies, params, platform }) => event(cookies, platform, params.sessionId, 'hint'),
	skip: async ({ cookies, params, platform }) => event(cookies, platform, params.sessionId, 'skip'),
	silence: async ({ cookies, params, platform }) => event(cookies, platform, params.sessionId, 'silence'),
	end: async ({ cookies, params, platform }) => event(cookies, platform, params.sessionId, 'end'),
	done: async ({ cookies, params, platform, request }) => {
		const db = platform?.env?.DB;
		const bucket = platform?.env?.BUCKET;
		if (!db || !bucket) return fail(500, { error: 'Storage is not available.' });
		const profile = await currentProfile(db, cookies);
		if (!profile) redirect(303, '/');
		const file = (await request.formData()).get('snapshot');
		if (!(file instanceof File)) return fail(400, { error: 'The whiteboard snapshot was missing.' });
		if (file.size > 1_500_000) return fail(400, { error: 'That snapshot is too large.' });
		const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
		const saved = await saveSnapshot(db, bucket, profile, params.sessionId, await file.arrayBuffer(), type);
		if ('error' in saved) return fail(400, { error: saved.error });
		return { ok: true };
	}
};
