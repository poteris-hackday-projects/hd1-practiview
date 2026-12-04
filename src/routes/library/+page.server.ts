import type { PageServerLoad } from './$types';
import { go } from '#lib/server/go.js';
import { currentProfile, listAssessors, sessionsToday } from '#lib/server/sessions.js';

export const load: PageServerLoad = async ({ cookies, platform }) => {
	const db = platform?.env?.DB;
	if (!db) go('/');
	const profile = await currentProfile(db, cookies);
	if (!profile) go('/');
	const [assessors, used] = await Promise.all([
		listAssessors(db, profile),
		sessionsToday(db, profile.id)
	]);
	return { assessors, used, limit: 2 };
};
