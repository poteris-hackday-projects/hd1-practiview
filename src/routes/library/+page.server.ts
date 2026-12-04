import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { currentProfile, listAssessors, sessionsToday } from '#lib/server/sessions.js';

export const load: PageServerLoad = async ({ cookies, platform }) => {
	const db = platform?.env?.DB;
	if (!db) redirect(303, '/');
	const profile = await currentProfile(db, cookies);
	if (!profile) redirect(303, '/');
	const [assessors, used] = await Promise.all([
		listAssessors(db, profile),
		sessionsToday(db, profile.id)
	]);
	return { assessors, used, limit: 2 };
};
