import type { LayoutServerLoad } from './$types';
import { currentProfile } from '#lib/server/sessions.js';

export const load: LayoutServerLoad = async ({ cookies, platform }) => {
	const db = platform?.env?.DB;
	if (!db) return { profile: null };
	return { profile: await currentProfile(db, cookies) };
};
