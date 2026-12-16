// Sıfır-Bilgi (Zero-Knowledge) AES-256-GCM Şifreleme
// --------------------------------------------------
// - Kasa Şifresi (PIN) ASLA veritabanına yazılmaz; yalnızca RAM'de (bellekte) tutulur.
// - Her kayıt için rastgele 16 baytlık tuz (salt) üretilir; PIN + tuz ile PBKDF2
//   (SHA-256, 210.000 tur) üzerinden AES-256-GCM anahtarı türetilir.
// - Şifreli metin formatı: {"v":1,"s":<tuz b64>,"i":<iv b64>,"d":<şifreli veri b64>}
//   Tuz ve IV gizli değildir; anahtar olmadan hiçbir şekilde okunamaz.

const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

async function deriveKey(pin, salt) {
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/** Metni PIN ile şifreler; veritabanına yazılacak JSON string döner. */
export async function encryptSecret(pin, plainText) {
  if (!pin) throw new Error('Kasa şifresi (PIN) gerekli.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pin, salt);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plainText));
  return JSON.stringify({ v: 1, s: b64(salt.buffer), i: b64(iv.buffer), d: b64(cipher) });
}

/** PIN ile şifreli JSON payload'ı çözer; yanlış PIN'de hata fırlatır. */
export async function decryptSecret(pin, payload) {
  if (!pin) throw new Error('Kasa şifresi (PIN) gerekli.');
  let obj;
  try {
    obj = JSON.parse(payload);
  } catch {
    throw new Error('Şifreli kayıt biçimi geçersiz.');
  }
  if (!obj || obj.v !== 1) throw new Error('Desteklenmeyen şifreleme sürümü.');
  const salt = unb64(obj.s);
  const iv = unb64(obj.i);
  const data = unb64(obj.d);
  const key = await deriveKey(pin, salt);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return dec.decode(plain);
  } catch {
    throw new Error('Kasa şifresi hatalı veya kayıt bozulmuş.');
  }
}

export function isEncryptedPayload(s) {
  if (typeof s !== 'string' || !s.startsWith('{')) return false;
  try {
    const o = JSON.parse(s);
    return o && o.v === 1 && o.s && o.i && o.d;
  } catch {
    return false;
  }
}

/** Rastgele kayıt kimliği üretir (BSV-xxxxxx, RND-xxxxxx vb. için). */
export function randomId(prefix) {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${n}`;
}

export function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
