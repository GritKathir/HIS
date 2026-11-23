import { expect, test } from '@playwright/test';

test('staff can open the ward board', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();

  await page.getByRole('button', { name: 'Fill demonstration account' }).click();
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('heading', { name: 'Ward board' })).toBeVisible();
  await expect(page.getByText('Meera Iyer')).toBeVisible();

  await page.getByText('Meera Iyer').click();
  await expect(page.getByRole('heading', { name: 'Meera Iyer' })).toBeVisible();
  await expect(page.getByText('Potassium 6.1. Repeat lab is due this hour.')).toBeVisible();
});
