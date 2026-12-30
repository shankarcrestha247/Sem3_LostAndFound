import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";

const COLUMNS = "id, item_id, name, contact, proof, status, created_at";

export async function createClaimsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS claims (
      id SERIAL PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      name VARCHAR(100) NOT NULL,
      contact VARCHAR(255) NOT NULL,
      proof TEXT NOT NULL,
      status VARCHAR(10) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query("ALTER TABLE claims ALTER COLUMN contact TYPE VARCHAR(255)");
  await pool.query("ALTER TABLE claims ADD COLUMN IF NOT EXISTS claimant_email VARCHAR(255) NOT NULL DEFAULT ''");
  await pool.query("ALTER TABLE claims ADD COLUMN IF NOT EXISTS detail_type VARCHAR(80) NOT NULL DEFAULT 'Other'");
  await pool.query("ALTER TABLE claims ADD COLUMN IF NOT EXISTS answer TEXT NOT NULL DEFAULT ''");
  await pool.query("ALTER TABLE claims ADD COLUMN IF NOT EXISTS image TEXT");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_claims_item_id ON claims (item_id)");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_claims_claimant_email ON claims (claimant_email)");
  console.log("Claims table ready");
}

export async function getClaimsByItem(itemId) {
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM claims WHERE item_id = $1 ORDER BY id ASC`,
    [itemId],
  );
  return result.rows;
}

// Saves the claim AND marks the item "pending" (if it was still open).
export async function createClaim(itemId, { name, contact, proof }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const item = await client.query(
      "SELECT type, status FROM items WHERE id = $1 FOR UPDATE",
      [itemId],
    );
    if (!item.rows[0] || item.rows[0].type !== "found") {
      throw new AppError("Found item not found", 404);
    }
    if (item.rows[0].status === "returned") {
      throw new AppError("This item has already been returned", 409);
    }
    const existing = await client.query(
      "SELECT 1 FROM claims WHERE item_id = $1 AND LOWER(claimant_email) = LOWER($2) AND status <> 'declined'",
      [itemId, contact],
    );
    if (existing.rowCount) {
      throw new AppError("You have already submitted a claim for this item", 409);
    }
    const result = await client.query(
      `INSERT INTO claims (item_id, name, contact, proof, claimant_email, detail_type, answer)
       VALUES ($1, $2, $3, $4, $3, 'Other', $4)
       RETURNING ${COLUMNS}`,
      [itemId, name, contact, proof],
    );
    await client.query(
      "UPDATE items SET status = 'pending', updated_at = NOW() WHERE id = $1 AND status = 'open'",
      [itemId],
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
