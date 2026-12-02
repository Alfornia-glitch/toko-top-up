import { expect, test } from '@playwright/test';

test('home renders the SPA shell', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('body')).toBeVisible();
});

test('help routes serve the SPA shell', async ({ page }) => {
	for (const path of ['/help', '/help/shipping']) {
		const response = await page.goto(path);
		expect(response?.status(), path).toBe(200);
		await expect(page.locator('body')).toBeVisible();
	}
});
