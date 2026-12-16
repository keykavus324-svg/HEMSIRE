const enc = new TextEncoder();
const toBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const fromBase64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function deriveVaultKey(pin: string, salt?: Uint8Array | string) {
  if (pin.length < 8) throw new Error('Kasa PIN/parolası en az 8 karakter olmalıdır.');
  const actualSalt = typeof salt === 'string' ? fromBase64(salt) : salt ?? crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name:'PBKDF2', salt:actualSalt, iterations:310000, hash:'SHA-256' }, material, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
  return { key, salt:toBase64(actualSalt) };
}
export async function encryptVaultText(text: string, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, enc.encode(text));
  return { ciphertext:toBase64(new Uint8Array(cipher)), iv:toBase64(iv), algorithm:'AES-GCM-256' };
}
export async function decryptVaultText(ciphertext: string, iv: string, key: CryptoKey) {
  const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:fromBase64(iv)}, key, fromBase64(ciphertext));
  return new TextDecoder().decode(plain);
}
