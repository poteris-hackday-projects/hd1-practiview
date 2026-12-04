import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: 'e2e',
	timeout: 60_000,
	use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5173' },
	webServer: {
		command: 'pnpm.cmd dev',
		url: 'http://localhost:5173',
		reuseExistingServer: true,
		timeout: 120_000
	}
});
