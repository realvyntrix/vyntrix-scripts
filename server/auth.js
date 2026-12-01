import crypto from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;

export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8 || value.length > 200) return 'Password must be between 8 and 200 characters.';
  return null;
}

export async function hashPassword(password) {
  const error = validatePassword(password);
  if (error) throw Object.assign(new Error(error), { statusCode: 400 });
  const salt = crypto.randomBytes(16);
  const derived = await new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }, (err, key) => err ? reject(err) : resolve(key)));
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

export async function verifyPassword(password, encoded) {
  try {
    const [, n, r, p, saltText, hashText] = String(encoded || '').split('$');
    if (!n || !r || !p || !saltText || !hashText) return false;
    const derived = await new Promise((resolve, reject) => crypto.scrypt(password, Buffer.from(saltText, 'base64url'), 64, { N: Number(n), r: Number(r), p: Number(p) }, (err, key) => err ? reject(err) : resolve(key)));
    const expected = Buffer.from(hashText, 'base64url');
    return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function safeName(value, fallback = 'Member') {
  const name = String(value || '').trim().replace(/[<>]/g, '').slice(0, 80);
  return name || fallback;
}

export function ownerEmail() {
  return normalizeEmail(process.env.VYNTRIX_OWNER_EMAIL || 'goofyahhbruh@gmail.com');
}

export function ownerUsername() {
  return normalizeUsername(process.env.VYNTRIX_OWNER_USERNAME || 'vyntrix');
}
