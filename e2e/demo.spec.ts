import { execSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

test.beforeAll(() => {
	execSync(
		'pnpm.cmd exec wrangler d1 execute hd1-practiview --local --command "DELETE FROM whiteboard_snapshots; DELETE FROM session_turns; DELETE FROM sessions;"',
		{ stdio: 'inherit' }
	);
});

test('demo mentee can practise with the mock AI Assessor', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Try the demo' }).click();
	await expect(page.getByRole('heading', { name: 'AI Assessors shared with you' })).toBeVisible();
	await page.getByRole('link', { name: 'Practise' }).first().click();
	await expect(page.getByText('AI interviewer created by your mentor')).toBeVisible();
	await page.getByRole('checkbox', { name: 'I understand I am talking to an AI Assessor.' }).check();
	await page.getByRole('button', { name: 'Start practice session' }).click();
	await expect(page.getByText('AI Assessor', { exact: true })).toBeVisible();
	await page.getByLabel('Type your answer').fill('I enjoy working out why a result is true.');
	await page.getByRole('button', { name: 'Send answer' }).click();
	await expect(page.getByText('Sketch speed against time', { exact: false })).toBeVisible();
	await page.getByRole('button', { name: 'A bit stuck…' }).click();
	await expect(page.getByText('Speed is how fast it moves', { exact: false })).toBeVisible();
	await page.getByRole('button', { name: 'End' }).click();
	await expect(page.getByRole('heading', { name: 'Practice session ended' })).toBeVisible();
});
