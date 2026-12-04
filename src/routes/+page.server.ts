import { redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { clearDemo, writeDemo } from '#lib/server/demo.js';

export const actions: Actions = {
	mentee: async ({ cookies }) => {
		writeDemo(cookies, 'mentee-sam');
		redirect(303, '/library');
	},
	mentor: async ({ cookies }) => {
		writeDemo(cookies, 'mentor-demo');
		redirect(303, '/library');
	},
	signout: async ({ cookies }) => {
		clearDemo(cookies);
		return { signedOut: true };
	}
};
