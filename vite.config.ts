import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	ssr: {
		optimizeDeps: {
			exclude: ['@sveltejs/kit', '@sveltejs/kit/internal']
		}
	},
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts']
	}
});
