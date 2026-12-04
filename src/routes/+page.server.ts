import type { Actions } from './$types';
import { clearDemo, writeDemo } from '#lib/server/demo.js';
import { go } from '#lib/server/go.js';

export const actions: Actions = {
	mentee: async ({ cookies }) => {
		writeDemo(cookies, 'mentee-sam');
		go('/library');
	},
	mentor: async ({ cookies }) => {
		writeDemo(cookies, 'mentor-demo');
		go('/library');
	},
	signout: async ({ cookies }) => {
		clearDemo(cookies);
		return { signedOut: true };
	}
};
