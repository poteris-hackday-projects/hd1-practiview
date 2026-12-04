import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { currentProfile, readSnapshot } from '#lib/server/sessions.js';

export const GET: RequestHandler = async ({ cookies, params, platform }) => {
	const db = platform?.env?.DB;
	const bucket = platform?.env?.BUCKET;
	if (!db || !bucket) error(500, 'Storage is not available.');
	const profile = await currentProfile(db, cookies);
	if (!profile) error(401, 'Sign in with the demo first.');
	const object = await readSnapshot(db, bucket, profile, params.id);
	const bytes = await object.arrayBuffer();
	return new Response(bytes, {
		headers: { 'content-type': object.httpMetadata?.contentType ?? 'image/webp' }
	});
};
