import pool from "../config/db.js";
import { verifyToken } from "../utils/token.js";

export async function requireAuth(req, res, next) {
  try {
    const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
    const claims = match ? verifyToken(match[1]) : null;
    if (!claims) return res.status(401).json({ success: false, message: "Please sign in again." });
    const result = await pool.query(
      "SELECT id, name, email, role FROM users WHERE id = $1 AND email = $2",
      [claims.id, claims.email],
    );
    if (!result.rows[0]) return res.status(401).json({ success: false, message: "Please sign in again." });
    req.user = result.rows[0];
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Administrator access required." });
  }
  next();
}
