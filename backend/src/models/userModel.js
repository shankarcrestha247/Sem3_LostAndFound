const db = require('../config/db');
const pool = db.pool || db;
const { toUser } = require('../utils/users');

async function findAll() {
  const { rows } = await pool.query(
    'SELECT to_jsonb(u) AS data FROM users u ORDER BY u.created_at, u.email'
  );
  return rows.map((r) => toUser(r.data));
}

async function setActive(id, isActive) {
  const { rowCount } = await pool.query(
    `UPDATE users u SET is_active = $2
     WHERE COALESCE(to_jsonb(u)->>'id', to_jsonb(u)->>'user_id') = $1`,
    [id, isActive]
  );
  return rowCount > 0;
}

module.exports = {
  findAll,
  setActive,
};
