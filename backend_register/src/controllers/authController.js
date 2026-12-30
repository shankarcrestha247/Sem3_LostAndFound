import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { validateRegister } from "../utils/validator.js";
import { createUser, findByEmail } from "../models/userModel.js";
import { createToken } from "../utils/token.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import legacyValidation from "../../../backend/validators.js";

const { passwordProblem, validateForgot, validateReset } = legacyValidation;
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role || "user" });
const FORGOT_MESSAGE = "If an account exists for that email, a password reset link has been sent.";
const BAD_LINK = "This reset link is invalid or has expired. Please request a new one.";
const resetAttempts = new Map();

function checkResetRate(email) {
  const now = Date.now();
  const recent = (resetAttempts.get(email) || []).filter((time) => now - time < 15 * 60 * 1000);
  if (recent.length >= 5) {
    resetAttempts.set(email, recent);
    return false;
  }
  recent.push(now);
  resetAttempts.set(email, recent);
  return true;
}

async function findResetUser(token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const result = await pool.query(
    "SELECT * FROM users WHERE reset_token_hash = $1 AND reset_expires > NOW()",
    [hash],
  );
  return result.rows[0] || null;
}

export async function register(req, res) {
  const body = req.body || {};
  const error = validateRegister(body);
  if (error) throw new AppError(error, 400);
  const name = body.name.trim();
  const email = body.email.trim().toLowerCase();
  const passwordError = passwordProblem(body.password);
  if (passwordError) throw new AppError(passwordError, 400);
  if (await findByEmail(email)) throw new AppError("An account with this email already exists.", 409);
  const passwordHash = await bcrypt.hash(body.password, 12);
  const user = await createUser(name, email, passwordHash);
  res.status(201).json({ success: true, message: "Account created successfully.", user: publicUser(user) });
}

export async function login(req, res) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError("Email or password is incorrect.", 401);
  }
  res.json({ success: true, token: createToken(user), user: publicUser(user) });
}

export function me(req, res) {
  res.json({ success: true, user: publicUser(req.user) });
}

export async function forgotPassword(req, res) {
  const body = req.body || {};
  const errors = validateForgot(body);
  if (Object.keys(errors).length) throw new AppError(errors.email, 400);
  const email = body.email.trim().toLowerCase();
  if (!checkResetRate(email)) throw new AppError("Too many requests. Please try again in a few minutes.", 429);

  const user = await findByEmail(email);
  const response = { success: true, message: FORGOT_MESSAGE };
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expires = new Date(Date.now() + 15 * 60 * 1000);
    await pool.query(
      "UPDATE users SET reset_token_hash = $1, reset_expires = $2 WHERE id = $3",
      [tokenHash, expires, user.id],
    );
    const appUrl = (process.env.APP_URL || "http://localhost:5000").replace(/\/$/, "");
    const link = `${appUrl}/login/forgot-password.html?token=${token}`;
    console.log(`[password reset] link for ${email}: ${link}`);
    if (process.env.DEV_RESET_LINK === "true") response.devResetLink = link;
  }
  res.json(response);
}

export async function checkResetLink(req, res) {
  if (!(await findResetUser(req.params.token))) throw new AppError(BAD_LINK, 400);
  res.json({ success: true });
}

export async function resetPassword(req, res) {
  const body = req.body || {};
  const user = await findResetUser(body.token);
  if (!user) throw new AppError(BAD_LINK, 400);
  const errors = validateReset(body);
  if (!errors.newPassword && await bcrypt.compare(body.newPassword, user.password_hash)) {
    errors.newPassword = "New password must be different from your old password.";
  }
  if (Object.keys(errors).length) {
    return res.status(400).json({ success: false, errors });
  }
  const passwordHash = await bcrypt.hash(body.newPassword, 12);
  await pool.query(
    `UPDATE users
     SET password_hash = $1, password_changed_at = NOW(), reset_token_hash = NULL, reset_expires = NULL
     WHERE id = $2`,
    [passwordHash, user.id],
  );
  res.json({ success: true, message: "Your password has been updated. You can now sign in." });
}

export { requireAuth };
