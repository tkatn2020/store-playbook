// 관리자 비밀번호 확인과 GitHub 열쇠 암호화. 브라우저와 node 의 WebCrypto 를 같이 쓴다.
// 비밀번호 원문은 어디에도 저장하지 않고, PBKDF2 로 늘린 값만 비교한다.

const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();

export function bytesToB64(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
}

export function b64ToBytes(b64) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function baseKey(password) {
  return subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
}

export async function passwordHash(password, saltB64, iterations) {
  const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64ToBytes(saltB64), iterations }, await baseKey(password), 256);
  return bytesToB64(bits);
}

export async function verifyPassword(password, check) {
  if (typeof password !== 'string' || password === '') return false;
  return (await passwordHash(password, check.salt, check.iterations)) === check.hash;
}

async function aesKey(password, salt, iterations) {
  return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, await baseKey(password),
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptToken(token, password, iterations = 600000) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const data = await subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(password, salt, iterations), enc.encode(token));
  return { v: 1, iterations, salt: bytesToB64(salt), iv: bytesToB64(iv), data: bytesToB64(data) };
}

// 비밀번호가 틀리면 AES-GCM 인증이 실패해 예외가 난다.
export async function decryptToken(blob, password) {
  const key = await aesKey(password, b64ToBytes(blob.salt), blob.iterations);
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(blob.iv) }, key, b64ToBytes(blob.data));
  return new TextDecoder().decode(plain);
}
