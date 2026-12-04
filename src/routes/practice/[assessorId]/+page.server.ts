import { fail } from '@sveltejs/kit';
import { go } from '#lib/server/go.js';
import type { D1Database } from '@cloudflare/workers-types';
import type { Actions, PageServerLoad } from './$types';
import { assessorFor, currentProfile, startSession } from '#lib/server/sessions.js';

function database(db: D1Database | undefined) {
	if (!db) go('/');
	return db;
}

export const load: PageServerLoad = async ({ cookies, params, platform }) => {
	const db = database(platform?.env?.DB);
	const profile = await currentProfile(db, cookies);
	if (!profile) go('/');
	const assessor = await assessorFor(db, profile, params.assessorId);
	if (!assessor) go('/library');
	return { assessor };
};

export const actions: Actions = {
	start: async ({ cookies, params, platform, request }) => {
		const db = platform?.env?.DB;
		if (!db) return fail(500, { error: 'The database is not available.' });
		const profile = await currentProfile(db, cookies);
		if (!profile) go('/');
		const form = await request.formData();
		if (form.get('acknowledged') !== 'yes') {
			return fail(400, { error: 'Please acknowledge the notice before you start.' });
		}
		const started = await startSession(db, profile, params.assessorId);
		if ('error' in started) return fail(429, { error: started.error });
		go(`/session/${started.sessionId}`);
	}
};
