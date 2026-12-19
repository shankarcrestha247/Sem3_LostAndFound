
const pool = require("../../config/db");

// =====================================
// GET ALL ITEMS
// With search, filters, pagination and sorting
// =====================================

const getAllItems = async (filters = {}) => {
    const {
        search,
        category,
        location,
        page = 1,
        limit = 10,
        sort = "newest"
    } = filters;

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

    if (sort === "oldest") {
        query += " ORDER BY date ASC, id ASC";
    } else {
        query += " ORDER BY date DESC, id DESC";
    }

    const offset = (page - 1) * limit;

    values.push(limit);
    query += ` LIMIT $${values.length}`;

    values.push(offset);
    query += ` OFFSET $${values.length}`;

    const result = await pool.query(query, values);

    return result.rows;
};

// =====================================
// COUNT TOTAL ITEMS
// =====================================

const getItemsCount = async (filters = {}) => {
    const { search, category, location } = filters;

    let query = "SELECT COUNT(*) FROM items WHERE 1=1";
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

    const result = await pool.query(query, values);

    return Number(result.rows[0].count);
};

// =====================================
// GET ITEM BY ID
// =====================================

const getItemById = async (id) => {
    const result = await pool.query(
        "SELECT * FROM items WHERE id = $1",
        [id]
    );

    return result.rows[0];
};

// =====================================
// CREATE NEW ITEM
// =====================================

const createItem = async (item) => {
    const {
        name,
        category,
        location,
        date,
        status,
        description,
        image,
        type
    } = item;

    const result = await pool.query(
        `INSERT INTO items
        (
            name,
            category,
            location,
            date,
            status,
            description,
            image,
            type
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
        [
            name,
            category,
            location,
            date,
            status || "Open",
            description || null,
            image || null,
            type || "Item"
        ]
    );

    return result.rows[0];
};

// =====================================
// EXPORT FUNCTIONS
// =====================================

module.exports = {
    getAllItems,
    getItemsCount,
    getItemById,
    createItem
};
