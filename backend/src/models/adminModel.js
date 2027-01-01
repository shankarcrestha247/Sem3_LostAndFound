import pool from "../config/db.js";

export async function getStats() {
  const users = await pool.query("SELECT COUNT(*)::int AS n FROM users");
  const items = await pool.query("SELECT type, status, COUNT(*)::int AS n FROM items GROUP BY type, status");
  const claims = await pool.query("SELECT status, COUNT(*)::int AS n FROM claims GROUP BY status");

  const itemStats = { total: 0, lost: 0, found: 0, open: 0, pending: 0, returned: 0 };
  for (const row of items.rows) {
    itemStats.total += row.n;
    itemStats[row.type] += row.n;
    itemStats[row.status] += row.n;
  }

  const claimStats = { total: 0, pending: 0, approved: 0, verified: 0, rejected: 0, declined: 0 };
  for (const row of claims.rows) {
    claimStats.total += row.n;
    claimStats[row.status] += row.n;
  }

  const recent = await pool.query(
    `SELECT id, title, category, type, status, location,
            to_char(item_date, 'YYYY-MM-DD') AS date, created_at
     FROM items
     ORDER BY created_at DESC, id DESC
     LIMIT 5`,
  );

  return { users: users.rows[0].n, items: itemStats, claims: claimStats, recentItems: recent.rows };
}
