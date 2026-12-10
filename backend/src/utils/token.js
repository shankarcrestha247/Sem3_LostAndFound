import jwt from "jsonwebtoken";
export const COOKIE_NAME = "token";
const baseOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
export const cookieOptions = {
  ...baseOptions,
  maxAge: 24 * 60 * 60 * 1000,
};
export const clearCookieOptions = baseOptions;
export function signToken(userId) {
   const secret = process.env.JWT_SECRET || process.env.JWT_SCRECT;
  return jwt.sign({ id: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || process.env.JTW_EXPIRES_IN || "1d",
  });
}
export function verifyToken(token) {
  const secret = process.env.JWT_SECRET || process.env.JWT_SCRECT;
  return jwt.verify(token, secret);
}