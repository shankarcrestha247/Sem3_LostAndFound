import "dotenv/config";
import pool from "../config/db.js";

// Usage:  npm run make-admin -- someone@example.com
// The person must already have an account (register first, then run this).
async function makeAdmin() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || "").trim().toLowerCase();

  try {
    if (!email) {
      throw new Error("Tell me which email, like this:  npm run make-admin -- someone@example.com");
    }

    // makes sure the users table has a "role" column (it does in most projects)
    await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user'");

    const result = await pool.query(
      "UPDATE users SET role = 'admin' WHERE email = $1 RETURNING id, name, email, role",
      [email],
    );
    if (!result.rows[0]) {
      throw new Error(`No account found for ${email}. Register it on the register page first, then run this again.`);
    }
    const user = result.rows[0];
    console.log(`Done! ${user.name} (${user.email}) is now an admin. Log in with this account to open the dashboard.`);
  } catch (error) {
    console.error("Could not make admin:", error.message);
  } finally {
    await pool.end();
  }
}

makeAdmin();
