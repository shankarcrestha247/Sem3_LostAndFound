import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { AppError } from "../utils/AppError.js";
import { validateRegister, validateLogin } from "../utils/validator.js";
import {
  signToken,
  COOKIE_NAME,
  cookieOptions,
  clearCookieOptions,
} from "../utils/token.js";
import {
  createUser,
  findByEmail,
  findById,
  savePasswordResetToken,
  findPasswordResetToken,
  updatePasswordAndDeleteResetTokens,
} from "../models/userModel.js";
import { sendPasswordResetEmail } from "../utils/mail.js";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const hashResetToken = (token) => createHash("sha256").update(token).digest("hex");

export async function register(req, res) {
  const error = validateRegister(req.body);
  if (error) {
    throw new AppError(error, 400);
  }
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const existing = await findByEmail(email);
  if (existing) {
    throw new AppError("Email already registered", 409);
  }
  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const user = await createUser(name, email, passwordHash);
  res.status(201).json({ message: "Registered successfully", user });
}

export async function login(req, res) {
  const error = validateLogin(req.body);
  if (error) {
    throw new AppError(error, 400);
  }
  const email = req.body.email.trim().toLowerCase();
  const user = await findByEmail(email);
  const passwordMatches = user
    ? await bcrypt.compare(req.body.password, user.password_hash)
    : false;
  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }
  const token = signToken(user.id);
  res.cookie(COOKIE_NAME, token, cookieOptions);
  res.json({
    message: "Logged in successfully",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
}
export async function me(req, res) {
  const user = await findById(req.userId);
  if (!user) {
    throw new AppError("User no longer exists", 401);
  }
  res.json({ user });
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, clearCookieOptions);
  res.json({ message: "Logged out successfully" });
}

export async function requestPasswordReset(req, res) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Enter a valid email address", 400);
  }

  const user = await findByEmail(email);
  if (user) {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await savePasswordResetToken(user.id, hashResetToken(token), expiresAt);
    const clientUrl = process.env.CLIENT_URL;
    if (!clientUrl) throw new AppError("Password reset email is not configured", 503);
    const resetUrl = new URL(`/reset-password?token=${encodeURIComponent(token)}`, clientUrl).toString();
    try {
      await sendPasswordResetEmail({ email: user.email, resetUrl });
    } catch (error) {
      console.error("Could not send password reset email", error);
      throw new AppError("Could not send the reset email. Please try again later.", 503);
    }
  }

  res.json({ message: "If an account exists for that email, a password reset link has been sent." });
}

export async function resetPassword(req, res) {
  const { token, password } = req.body ?? {};
  if (typeof token !== "string" || !token || typeof password !== "string") {
    throw new AppError("A valid reset token and new password are required", 400);
  }
  if (password.length < 8 || password.length > 72) {
    throw new AppError("Password must be between 8 and 72 characters", 400);
  }

  const reset = await findPasswordResetToken(hashResetToken(token));
  if (!reset) throw new AppError("This password reset link is invalid or has expired", 400);

  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await updatePasswordAndDeleteResetTokens(reset.user_id, passwordHash);
  if (!updated) throw new AppError("This password reset link is invalid or has expired", 400);
  res.json({ message: "Password updated. You can now log in with your new password." });
}
