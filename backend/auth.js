// Password hashing and reset-token helpers (built-in crypto, no extra packages).
// The login story can reuse hashPassword / verifyPassword.
const crypto = require('crypto');

const RESET_TTL_MS = 15 * 60 * 1000; // reset links work for 15 minutes
const AUTH_TTL_SECONDS = 60 * 60 * 12;
const AUTH_SECRET = process.env.JWT_SECRET || 'local-development-secret-change-before-deploying';

function hashPassword(password) {
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, passwordSalt, 64).toString('hex');
  return { passwordSalt, passwordHash };
}

function verifyPassword(password, user) {
  if (!user || !user.passwordHash || !user.passwordSalt) return false;
  const stored = Buffer.from(user.passwordHash, 'hex');
  const attempt = crypto.scryptSync(password, user.passwordSalt, 64);
  return stored.length === attempt.length && crypto.timingSafeEqual(stored, attempt);
}

// The raw token goes only into the emailed link; the database keeps just its hash
const newResetToken = () => crypto.randomBytes(32).toString('hex');
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function createAuthToken(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + AUTH_TTL_SECONDS,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readAuthToken(token) {
  if (typeof token !== 'string') return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest();
  let received;
  try { received = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.id || !data.email || !Number.isFinite(data.exp) || data.exp <= Date.now() / 1000) return null;
    return data;
  } catch { return null; }
}

module.exports = { RESET_TTL_MS, hashPassword, verifyPassword, newResetToken, hashToken, createAuthToken, readAuthToken };
