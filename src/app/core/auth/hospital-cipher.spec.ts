import { decryptText, decryptWire, encryptForWire, encryptText } from './hospital-cipher';

describe('hospital cipher', () => {
  it('returns the same text after encrypt and decrypt', () => {
    const payload = JSON.stringify({ user: 'ssh.omnath', type: 'doctor' });
    const cipher = encryptText(payload);
    expect(cipher.startsWith('{')).toBe(false);
    expect(decryptText(cipher)).toBe(payload);
  });

  it('reads the raw ciphertext used on the wire', () => {
    const payload = JSON.stringify({ flag: 'true', user_id: '718' });
    const wire = encryptForWire(payload);
    expect(wire.startsWith('"')).toBe(false);
    expect(decryptWire(wire)).toBe(payload);
    expect(decryptWire(JSON.stringify(wire))).toBe(payload);
  });

  it('returns an empty string when the ciphertext is blank', () => {
    expect(decryptText('')).toBe('');
    expect(decryptText(undefined)).toBe('');
  });
});
