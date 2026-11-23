import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps an in-app path', () => {
    expect(safeReturnUrl('/tabs/profile')).toBe('/tabs/profile');
  });

  it('rejects external and sign-in loops', () => {
    expect(safeReturnUrl('https://example.com')).toBe('/tabs/dashboard');
    expect(safeReturnUrl('//example.com')).toBe('/tabs/dashboard');
    expect(safeReturnUrl('/login')).toBe('/tabs/dashboard');
    expect(safeReturnUrl(null)).toBe('/tabs/dashboard');
  });
});
