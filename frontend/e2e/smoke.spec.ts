import { test, expect } from '@playwright/test';

test('landing page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/EduHub|Vite|React/i);
});

test('sign-in route loads', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page.locator('body')).toContainText(/sign|welcome|eduhub/i);
});