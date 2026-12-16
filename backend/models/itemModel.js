
const pool = require("../config/db");

// Get all items with search and filters
const getAllItems = async (filters = {}) => {
    const { search, category, location } = filters;

    let query = "SELECT * FROM items WHERE 1=1";
    const values = [];

    if (search) {
        values.push(`%${search}%`);
        query += ` AND name ILIKE $${values.length}`;
    }

    if (category) {
        values.push(category);
        query += ` AND category ILIKE $${values.length}`;
    }

    if (location) {
        values.push(location);
        query += ` AND location ILIKE $${values.length}`;
    }

    query += " ORDER BY id DESC";

    const result = await pool.query(query, values);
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
