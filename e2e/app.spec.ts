import { expect, test } from '@playwright/test';

test('a doctor can open a patient and the registration flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();

  await page.getByRole('button', { name: 'Fill demonstration account' }).click();
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('heading', { name: 'Patient list' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Register patient' })).toBeVisible();
  await expect(page.getByText('Meera Iyer')).toBeVisible();

  await page.getByText('Meera Iyer').click();
  await expect(page.getByText('Potassium 6.1. Repeat lab is due this hour.')).toBeVisible();
});
