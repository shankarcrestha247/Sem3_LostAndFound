import pool from "../config/db.js";

const COLUMNS = "id, item_id, name, contact, proof, status, created_at";

export async function createClaimsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS claims (
      id SERIAL PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      name VARCHAR(100) NOT NULL,
      contact VARCHAR(150) NOT NULL,
      proof TEXT NOT NULL,
      status VARCHAR(10) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query("CREATE INDEX IF NOT EXISTS idx_claims_item_id ON claims (item_id)");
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
    const result = await client.query(
      `INSERT INTO claims (item_id, name, contact, proof)
       VALUES ($1, $2, $3, $4)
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
