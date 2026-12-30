import pool from "../config/db.js";
import { buildWhere, getOrderBy } from "../utils/itemHelpers.js";

const COLUMNS = `
  id, title, description, category, type, status, location,
  to_char(item_date, 'YYYY-MM-DD') AS date,
  image, created_at
`;

export async function createItemsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS items (
      id SERIAL PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category VARCHAR(50) NOT NULL,
      type VARCHAR(10) NOT NULL,
      status VARCHAR(10) NOT NULL DEFAULT 'open',
      location VARCHAR(150) NOT NULL,
      item_date DATE NOT NULL,
      image TEXT,
      reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      contact_name VARCHAR(100) NOT NULL DEFAULT '',
      contact_email VARCHAR(255) NOT NULL DEFAULT '',
      contact_phone VARCHAR(50) NOT NULL DEFAULT '',
      stored_at VARCHAR(100) NOT NULL DEFAULT '',
      verification_question VARCHAR(150),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  //  "type" means lost,found, and "status" means open / pending / returned.
  const columns = await pool.query(
    "SELECT column_name FROM information_schema.columns WHERE table_name = 'items'",
  );
  const names = columns.rows.map((row) => row.column_name);
  if (!names.includes("type")) {
    await pool.query("ALTER TABLE items DROP CONSTRAINT IF EXISTS items_status_check");
    await pool.query("ALTER TABLE items RENAME COLUMN status TO type");
  }
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS status VARCHAR(10) NOT NULL DEFAULT 'open'");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS image TEXT");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS contact_name VARCHAR(100) NOT NULL DEFAULT ''");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255) NOT NULL DEFAULT ''");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(50) NOT NULL DEFAULT ''");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS stored_at VARCHAR(100) NOT NULL DEFAULT ''");
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS verification_question VARCHAR(150)");

  await pool.query("ALTER TABLE items DROP CONSTRAINT IF EXISTS items_type_check");
  await pool.query("ALTER TABLE items ADD CONSTRAINT items_type_check CHECK (type IN ('lost', 'found'))");
  await pool.query("ALTER TABLE items DROP CONSTRAINT IF EXISTS items_status_check");
  await pool.query("ALTER TABLE items ADD CONSTRAINT items_status_check CHECK (status IN ('open', 'pending', 'returned'))");

  await pool.query("CREATE INDEX IF NOT EXISTS idx_items_type_status ON items (type, status)");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_items_item_date ON items (item_date)");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_items_reporter_id ON items (reporter_id)");
  console.log("Items table ready");
}

export async function createItem({
  title, description, category, type, status = "open", location, date, image = null,
  reporterId = null, contactName = "", contactEmail = "",
}) {
  const result = await pool.query(
    `INSERT INTO items
     (title, description, category, type, status, location, item_date, image, reporter_id, contact_name, contact_email)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING ${COLUMNS}`,
    [title, description, category, type, status, location, date, image, reporterId, contactName, contactEmail],
  );
  return result.rows[0];
}

export async function updateItem(id, ownerId, { title, description, category, type, status, location, date, image }) {
  const result = await pool.query(
    `UPDATE items
     SET title = $1, description = $2, category = $3, type = $4, status = $5,
         location = $6, item_date = $7, image = $8, updated_at = NOW()
     WHERE id = $9 AND reporter_id = $10
     RETURNING ${COLUMNS}`,
    [title, description, category, type, status, location, date, image, id, ownerId],
  );
  return result.rows[0];
}

export async function deleteItem(id, ownerId) {
  const result = await pool.query("DELETE FROM items WHERE id = $1 AND reporter_id = $2 RETURNING id, image", [id, ownerId]);
  return result.rows[0];
}

export async function findItemById(id) {
  const result = await pool.query(
    "SELECT id, type, status, reporter_id, contact_email, image FROM items WHERE id = $1",
    [id],
  );
  return result.rows[0];
}

export async function findItemDetails(id) {
  const result = await pool.query(`SELECT ${COLUMNS} FROM items WHERE id = $1`, [id]);
  return result.rows[0];
}

export async function searchItems(filters) {
  const { whereClause, values } = buildWhere(filters);
  const offset = (filters.page - 1) * filters.limit;

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM items ${whereClause}`,
    values,
  );

  const itemsResult = await pool.query(
    `SELECT ${COLUMNS} FROM items
     ${whereClause}
     ORDER BY ${getOrderBy(filters.sort)}
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, filters.limit, offset],
  );

  return { items: itemsResult.rows, total: countResult.rows[0].total };
}

export async function getCategories() {
  const result = await pool.query(
    "SELECT DISTINCT category FROM items ORDER BY category ASC",
  );
  return result.rows.map((row) => row.category);
}
