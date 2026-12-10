import pool from "../config/db.js";
try {
  await pool.query("DROP TABLE IF EXISTS users");
  console.log("users table dropped. Restart the server to create it again.");
} finally {
  await pool.end();
}
