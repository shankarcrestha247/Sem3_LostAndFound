import pool from "../config/db.js";
import { buildWhere, getOrderBy } from "../utils/itemHelpers.js";

// Columns we send back (date is formatted as plain YYYY-MM-DD text)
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  //"type" means lost/found, and "status" means open / pending / returned.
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

  await pool.query("ALTER TABLE items DROP CONSTRAINT IF EXISTS items_type_check");
  await pool.query("ALTER TABLE items ADD CONSTRAINT items_type_check CHECK (type IN ('lost', 'found'))");
  await pool.query("ALTER TABLE items DROP CONSTRAINT IF EXISTS items_status_check");
  await pool.query("ALTER TABLE items ADD CONSTRAINT items_status_check CHECK (status IN ('open', 'pending', 'returned'))");

  await pool.query("CREATE INDEX IF NOT EXISTS idx_items_type_status ON items (type, status)");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_items_item_date ON items (item_date)");
  console.log("Items table ready");
}

export async function createItem({ title, description, category, type, status, location, date, image = null }) {
  const result = await pool.query(
    `INSERT INTO items (title, description, category, type, status, location, item_date, image)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${COLUMNS}`,
    [title, description, category, type, status, location, date, image],
  );
  return result.rows[0];
}

// Replaces the whole listing with the edited values. Returns undefined if the id doesn't exist.
export async function updateItem(id, { title, description, category, type, status, location, date, image, removeImage = false }) {
  const result = await pool.query(
    `UPDATE items
     SET title = $1, description = $2, category = $3, type = $4, status = $5,
         location = $6, item_date = $7,
         image = CASE WHEN $8 THEN NULL WHEN $9::text IS NOT NULL THEN $9::text ELSE image END,
         updated_at = NOW()
     WHERE id = $10
     RETURNING ${COLUMNS}`,
    [title, description, category, type, status, location, date, removeImage, image ?? null, id],
  );
  return result.rows[0];
}

// Returns the deleted row's id, or undefined if the id doesn't exist.
// Claims on that item are deleted automatically (ON DELETE CASCADE).
export async function deleteItem(id) {
  const result = await pool.query("DELETE FROM items WHERE id = $1 RETURNING id", [id]);
  return result.rows[0];
}

export async function findItemById(id) {
  const result = await pool.query(
    "SELECT id, type, status, image FROM items WHERE id = $1",
    [id],
  );
  return result.rows[0];
}

// The main search: applies whichever filters were given, sorts, and paginates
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
