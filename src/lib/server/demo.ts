import { dev } from '$app/env';
import type { Cookies } from '@sveltejs/kit';

const COOKIE = 'practiview_demo';

export const demoIds = ['mentee-sam', 'mentor-demo'] as const;
export type DemoId = (typeof demoIds)[number];

export function readDemo(cookies: Cookies): DemoId | null {
	const value = cookies.get(COOKIE);
	return demoIds.find((id) => id === value) ?? null;
}

export function writeDemo(cookies: Cookies, id: DemoId) {
	cookies.set(COOKIE, id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 60 * 60 * 24 * 7
	});
}

export function clearDemo(cookies: Cookies) {
	cookies.delete(COOKIE, { path: '/' });
}
