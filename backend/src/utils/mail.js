import nodemailer from "nodemailer";

export async function sendPasswordResetEmail({ email, resetUrl }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) {
    throw new Error("Password reset email is not configured (SMTP settings are required)");
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: SMTP_FROM,
    to: email,
    subject: "Reset your CampusHub password",
    text: `Use this link to reset your CampusHub password. It expires in 30 minutes:\n\n${resetUrl}\n\nIf you did not request a reset, you can ignore this email.`,
    html: `<p>Use the link below to reset your CampusHub password. It expires in 30 minutes.</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request a reset, you can ignore this email.</p>`,
  });
}
