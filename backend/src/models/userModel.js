const db = require('../config/db');
const pool = db.pool || db;
const { toUser } = require('../utils/users');

async function findAll() {
  const { rows } = await pool.query(
    'SELECT to_jsonb(u) AS data FROM users u ORDER BY u.created_at, u.email'
  );
  return rows.map((r) => toUser(r.data));
}

module.exports = {
  findAll,
};
