// Password hashing and reset-token helpers (built-in crypto, no extra packages).
// The login story can reuse hashPassword / verifyPassword.
const crypto = require('crypto');

const RESET_TTL_MS = 15 * 60 * 1000; // reset links work for 15 minutes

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

module.exports = { RESET_TTL_MS, hashPassword, verifyPassword, newResetToken, hashToken };
