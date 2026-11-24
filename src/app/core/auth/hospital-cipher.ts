import * as CryptoJS from 'crypto-js';

const key = CryptoJS.enc.Utf8.parse('23251B659CBB6E293F6CB59373120398');
const iv = CryptoJS.enc.Utf8.parse('F8FA505BDD36EFBD');

/** AES-CBC ciphertext, returned as the base64 text the hospital service expects. */
export function encryptText(text: string): string {
  return CryptoJS.AES.encrypt(text, key, { iv }).toString();
}

/** Raw Base64 ciphertext. provlogn expects this as the text/plain body, without extra quotes. */
export function encryptForWire(text: string): string {
  return encryptText(text);
}

/** Accepts a quoted ciphertext, a raw ciphertext, or plaintext JSON. */
export function decryptWire(body: string | null | undefined): string {
  const trimmed = body?.trim() ?? '';
  if (!trimmed) {
    return '';
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return trimmed;
  }
  let cipher = trimmed;
  if (trimmed.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === 'string') {
        cipher = parsed;
      }
    } catch {
      cipher = trimmed.slice(1, -1);
    }
  }
  return decryptText(cipher);
}

/** Shows a hospital field in plain text. Ciphertext is decrypted; an empty secret stays blank. */
export function displaySecret(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed || !isHospitalCipher(trimmed)) {
    return trimmed;
  }
  return decryptText(trimmed).replaceAll('\u0000', '').trim();
}

function isHospitalCipher(value: string): boolean {
  return value.length >= 16 && value.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(value);
}

export function decryptText(text: string | null | undefined): string {
  if (text === undefined || text === null || text === '') {
    return '';
  }
  try {
    const decrypt = CryptoJS.AES.decrypt(text.toString(), key, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    return decrypt.toString(CryptoJS.enc.Utf8);
  } catch {
    return '';
  }
}
