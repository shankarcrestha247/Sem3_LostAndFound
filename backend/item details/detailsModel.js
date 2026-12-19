
const pool = require("../config/db");

// =====================================
// GET ITEM DETAILS BY ID
// =====================================

const getItemDetailsById = async (id) => {

    const result = await pool.query(
        `SELECT
            id,
            name,
            category,
            location,
            date,
            status,
            description,
            image,
            type,
            created_at
        FROM items
        WHERE id = $1`,
        [id]
    );

    return result.rows[0];
};

// =====================================
// EXPORT MODEL
// =====================================

module.exports = {
    getItemDetailsById
};
