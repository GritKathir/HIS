import { decryptText, decryptWire, displaySecret, encryptForWire, encryptText } from './hospital-cipher';
import { hospitalLoginBody } from './hospital-login';

const postmanBody =
  'dWM9UFkfS/FzK3wQFiqMlFRqtSMbOd3KTDmdVkHpZPOlpzvVjiq1xMvVRz0M5EO5WjfsG6Rz0MaDMxcvo4GXQfV6mlod3y1vC0m0mhKhwfMKDkSU+KmJik5W8TB4heTT4868XM8HE/1o6n7kKW4sxONQEuTuUDeGoii4zJmIKTIGp3H7RNdG0MHReBguvmEv';

describe('hospital cipher', () => {
  it('returns the same text after encrypt and decrypt', () => {
    const payload = JSON.stringify({ user: 'ssh.omnath', type: 'doctor' });
    const cipher = encryptText(payload);
    expect(cipher.startsWith('{')).toBe(false);
    expect(decryptText(cipher)).toBe(payload);
  });

  it('matches the working Postman provlogn body', () => {
    const cipher = encryptForWire(JSON.stringify(hospitalLoginBody('ssh.omnath', '123654')));
    expect(cipher).toBe(postmanBody);
  });

  it('reads the raw ciphertext used on the wire', () => {
    const payload = JSON.stringify({ flag: 'true', user_id: '718' });
    const wire = encryptForWire(payload);
    expect(wire.startsWith('"')).toBe(false);
    expect(decryptWire(wire)).toBe(payload);
    expect(decryptWire(JSON.stringify(wire))).toBe(payload);
  });

  it('shows the hospital patient fields in plain text', () => {
    expect(displaySecret('gruRv+Tky5sEqucVXicEvA==')).toBe('RAJAN');
    expect(displaySecret('fEGVd2q6JqDCgIp+spr8GQ==')).toBe('');
    expect(displaySecret('FpLTEWc1z45ornxRuA7JzdbyIn/WQg7L+okEDOxhA28=')).toBe('S/O MARUTHACHALAM');
    expect(displaySecret('NnVN3tgAK7RCnq2Y4WPnCA==')).toBe('Male');
    expect(displaySecret('TDRAY6zVNc62LE5kKW75oQ==')).toBe('999410720');
    expect(displaySecret('Hb99YlhqE34x26dWHGeTww==')).toBe('KG CHAVADI');
    expect(displaySecret('VbXyp8PC7MkHuOQFzuSGDA==')).toBe('641008');
    expect(displaySecret('Iyer')).toBe('Iyer');
  });

  it('returns an empty string when the ciphertext is blank', () => {
    expect(decryptText('')).toBe('');
    expect(decryptText(undefined)).toBe('');
  });
});
