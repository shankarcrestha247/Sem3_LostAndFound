const pool = require("../config/db");

const TYPE_LABEL = { lost: "Lost Item", found: "Found Item" };

// Columns that are safe to show to everyone (never contact details or the private question)
const PUBLIC_COLUMNS = `id, name, category, location,
    to_char(date, 'YYYY-MM-DD') AS date,
    status, description, image, type, created_at`;

// Saves the item in the team's items table and the private details beside it
const createReport = async (kind, data) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const itemResult = await client.query(
            `INSERT INTO items (name, category, location, date, status, description, image, type)
             VALUES ($1, $2, $3, $4, 'Open', $5, $6, $7)
             RETURNING ${PUBLIC_COLUMNS}`,
            [data.name, data.category, data.location, data.date, data.description, data.image || null, TYPE_LABEL[kind]]
        );
        const item = itemResult.rows[0];

        await client.query(
            `INSERT INTO item_private
                (item_id, reporter_name, reporter_email, reporter_phone, stored_at, verification_question)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                item.id,
                data.contactName,
                data.contactEmail,
                data.contactPhone || null,
                kind === "found" ? data.storedAt || null : null,
                kind === "found" ? data.verificationQuestion : null
            ]
        );

        await client.query("COMMIT");
        return item;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const listByKind = async (kind) => {
    const result = await pool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM items
         WHERE type ILIKE $1
         ORDER BY date DESC, id DESC`,
        [`${kind}%`]
    );
    return result.rows;
};

module.exports = { createReport, listByKind };
