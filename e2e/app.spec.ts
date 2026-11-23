import { expect, test } from '@playwright/test';

import { decryptWire, encryptForWire } from '../src/app/core/auth/hospital-cipher';

const loginResponse = {
  flag: 'true',
  user_id: '718',
  first_name: 'OMANN',
  last_name: 'QURESHI',
  role: 'Senior doctor',
  licence_code: 'SHC03',
  session_time_out: '30',
  profile_image: '/gritrest/images/doc/default.jpg',
  qualifications: ['MD., DM (Cardiology), FACC, FESC'],
  specializations: [
    { spl_id: '3', spl_name: 'Cardiology' },
    { spl_id: '28', spl_name: 'Oncology' },
  ],
  voice_enabled: '1',
  is_doc_assessment: '1',
  is_doc_rx_req: '1',
  inpat_req: '1',
  diag_centre_name: 'Unify diagnosis',
  pharmacies: [{ pharmacy_name: 'Unify pharmacy' }],
  hospitals: [
    {
      hptl_clinic_id: '222',
      hptl_name: 'Unify health hospital',
      pat_ident_prefix: 'SSH',
    },
  ],
  both_modules: [
    { module_id: '1', description: 'inpatient', create: '1', edit: '1', view: '1', delete: '1', print: '1' },
  ],
};

test('a doctor signs in through the hospital user service', async ({ page }) => {
  await page.route('**/usercontroller/provlogn', async (route) => {
    const body = JSON.parse(decryptWire(route.request().postData() ?? '')) as {
      email: boolean;
      user: string;
      type: string;
      flag: string;
      user_type: string;
    };
    expect(body.email).toBe(false);
    expect(body.user).toBe('ssh.omnath');
    expect(body.type).toBe('doctor');
    expect(body.flag).toBe('web');
    expect(body.user_type).toBe('userid');
    await route.fulfill({
      contentType: 'text/plain',
      body: encryptForWire(JSON.stringify(loginResponse)),
    });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Fill user id' }).click();
  await page.getByLabel('Password').fill('secret');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('heading', { name: 'Patient list' })).toBeVisible();
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'OMANN QURESHI' })).toBeVisible();
  await expect(page.getByText('Unify health hospital')).toBeVisible();
  await expect(page.getByText('Cardiology')).toBeVisible();
});
