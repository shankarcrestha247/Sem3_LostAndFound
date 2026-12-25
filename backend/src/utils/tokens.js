// Password-reset tokens: the raw token only goes into the emailed link, the file keeps its hash.
const crypto = require("crypto");

const RESET_TTL_MS = 15 * 60 * 1000; // links work for 15 minutes

const newResetToken = () => crypto.randomBytes(32).toString("hex");
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

module.exports = { RESET_TTL_MS, newResetToken, hashToken };
