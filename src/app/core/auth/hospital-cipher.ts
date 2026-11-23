import * as CryptoJS from 'crypto-js';

const key = CryptoJS.enc.Utf8.parse('23251B659CBB6E293F6CB59373120398');
const iv = CryptoJS.enc.Utf8.parse('F8FA505BDD36EFBD');

/** AES-CBC ciphertext, returned as the base64 text the hospital service expects. */
export function encryptText(text: string): string {
  return CryptoJS.AES.encrypt(text, key, { iv }).toString();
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
