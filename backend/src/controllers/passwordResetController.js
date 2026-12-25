const bcrypt = require("bcryptjs");
const { readUsers, writeUsers } = require("../models/passwordResetModel");
const { validateForgot, validateReset } = require("../utils/validators");
const { RESET_TTL_MS, newResetToken, hashToken } = require("../utils/tokens");
const { sendError } = require("../utils/httpError");

// The reset link is built from APP_URL, never from the request's Host header
const appUrl = () => (process.env.APP_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");

const FORGOT_MESSAGE = "If an account exists for that email, a password reset link has been sent.";
const BAD_LINK = "This reset link is invalid or has expired. Please request a new one.";

// Max 5 reset requests per email per 15 minutes (counted for unknown emails too)
const attempts = new Map();
const tooManyRequests = (email) => {
    const now = Date.now();
    const recent = (attempts.get(email) || []).filter((time) => now - time < 15 * 60 * 1000);
    if (recent.length >= 5) { attempts.set(email, recent); return true; }
    recent.push(now);
    attempts.set(email, recent);
    return false;
};

const findByToken = (token, users) => {
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
    const hash = hashToken(token);
    return users.find((u) => u.resetTokenHash === hash && u.resetExpires > Date.now()) || null;
};

// POST /api/auth/forgot-password: same answer whether or not the account exists
const forgotPassword = (req, res) => {
    try {
        const body = req.body || {};
        const errors = validateForgot(body);
        if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

        const email = body.email.trim().toLowerCase();
        if (tooManyRequests(email)) {
            return res.status(429).json({ success: false, message: "Too many requests. Please try again in a few minutes." });
        }

        const response = { success: true, message: FORGOT_MESSAGE };
        const users = readUsers();
        const user = users.find((u) => u.email === email);

        if (user) {
            const token = newResetToken();
            user.resetTokenHash = hashToken(token);
            user.resetExpires = Date.now() + RESET_TTL_MS;
            writeUsers(users);

            const link = `${appUrl()}/login/forgot-password.html?token=${token}`;
            console.log(`[password reset] link for ${email}: ${link}`); // stands in for the email until a mail service is added
            if (process.env.DEV_RESET_LINK === "true") response.devResetLink = link; // tests only
        }

        return res.status(200).json(response);
    } catch (error) {
        return sendError(res, error, "Unable to process the request");
    }
};

// GET /api/auth/reset-password/:token: the page checks the link before showing the form
const checkToken = (req, res) => {
    try {
        if (!findByToken(req.params.token, readUsers())) {
            return res.status(400).json({ success: false, message: BAD_LINK });
        }
        return res.status(200).json({ success: true });
    } catch (error) {
        return sendError(res, error, "Unable to check the link");
    }
};

// POST /api/auth/reset-password
const resetPassword = (req, res) => {
    try {
        const body = req.body || {};
        const users = readUsers();
        const user = findByToken(body.token, users);
        if (!user) return res.status(400).json({ success: false, message: BAD_LINK });

        const errors = validateReset(body);
        if (!errors.newPassword && user.passwordHash && bcrypt.compareSync(body.newPassword, user.passwordHash)) {
            errors.newPassword = "New password must be different from your old password.";
        }
        if (Object.keys(errors).length) return res.status(400).json({ success: false, errors });

        user.passwordHash = bcrypt.hashSync(body.newPassword, 10);
        delete user.resetTokenHash; // a link works only once
        delete user.resetExpires;
        user.passwordChangedAt = new Date().toISOString();
        writeUsers(users);

        return res.status(200).json({ success: true, message: "Your password has been updated. You can now sign in." });
    } catch (error) {
        return sendError(res, error, "Unable to reset the password");
    }
};

module.exports = { forgotPassword, checkToken, resetPassword };
