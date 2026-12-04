import type { Handle } from '@sveltejs/kit/hooks';
import { ensureDemoData } from '#lib/server/bootstrap.js';

export const handle: Handle = async ({ event, resolve }) => {
	const db = event.platform?.env?.DB;
	if (db) await ensureDemoData(db);
	return resolve(event);
};
