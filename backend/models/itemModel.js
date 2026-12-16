
const pool = require("../config/db");

// Get all items
const getAllItems = async () => {
    const result = await pool.query(
        "SELECT * FROM items ORDER BY id DESC"
    );

    return result.rows;
};

// Get one item by ID
const getItemById = async (id) => {
    const result = await pool.query(
        "SELECT * FROM items WHERE id = $1",
        [id]
    );

    return result.rows[0];
};

// Create a new item
const createItem = async (item) => {
    const { name, category, location, date, status } = item;

    const result = await pool.query(
        `INSERT INTO items (name, category, location, date, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [name, category, location, date, status || "Open"]
    );

    return result.rows[0];
};

module.exports = {
    getAllItems,
    getItemById,
    createItem
};
