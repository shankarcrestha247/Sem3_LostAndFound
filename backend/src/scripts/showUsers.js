import pool from "../config/db.js";
try {
  const result = await pool.query(
    "SELECT id, name, email, password_hash, role, created_at FROM users ORDER BY id",
  );
  console.table(result.rows);
} finally {
  await pool.end();
}
