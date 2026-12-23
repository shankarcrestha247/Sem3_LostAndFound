
const pool = require("../config/db");

const {
    getAllItems: fetchAllItems,
    getItemsCount,
    getItemById: fetchItemById,
    createItem: insertItem
} = require("../models/itemModel");

// =====================================
// GET ALL ITEMS
// =====================================

const getAllItems = async (req, res) => {
    try {
        const {
            search,
            category,
            location,
            page = 1,
            limit = 10,
            sort = "newest"
        } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            !Number.isInteger(limitNumber) ||
            pageNumber < 1 ||
            limitNumber < 1 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid page or limit"
            });
        }

        if (!["newest", "oldest"].includes(sort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sorting option"
            });
        }

        const filters = {
            search,
            category,
            location,
            page: pageNumber,
            limit: limitNumber,
            sort
        };

        const items = await fetchAllItems(filters);
        const totalItems = await getItemsCount(filters);

        return res.status(200).json({
            success: true,
            totalItems,
            currentPage: pageNumber,
            totalPages: Math.ceil(totalItems / limitNumber),
            data: items
        });

    } catch (error) {
        console.error("Get items error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve items"
        });
    }
};

// =====================================
// GET ITEM BY ID
// =====================================

const getItemById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await fetchItemById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: item
        });

    } catch (error) {
        console.error("Get item error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve item"
        });
    }
};

// =====================================
// CREATE ITEM
// =====================================

const createItem = async (req, res) => {
    try {
        const {
            name,
            category,
            location,
            date,
            status,
            description,
            image,
            type
        } = req.body;

        // Validate required fields
        if (
            typeof name !== "string" ||
            typeof category !== "string" ||
            typeof location !== "string" ||
            !name.trim() ||
            !category.trim() ||
            !location.trim() ||
            !date
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, category, location and date are required"
            });
        }

        // Validate field lengths
        if (
            name.trim().length > 150 ||
            category.trim().length > 100 ||
            location.trim().length > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more fields exceed the allowed length"
            });
        }

        // Validate date
        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !Number.isFinite(Date.parse(`${date}T00:00:00Z`)) ||
            new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                success: false,
                message: "Date must be a valid YYYY-MM-DD date"
            });
        }

        // Validate status
        const allowedStatuses = ["Open", "Claimed", "Returned"];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item status"
            });
        }

        // Validate optional fields
        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be text"
            });
        }

        if (
            image !== undefined &&
            image !== null &&
            typeof image !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Image must be a valid text path or URL"
            });
        }

        if (
            type !== undefined &&
            type !== null &&
            typeof type !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Type must be text"
            });
        }

        if (
            (description && description.length > 2000) ||
            (image && image.length > 500) ||
            (type && type.trim().length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Description, image or type exceeds the allowed length"
            });
        }

        // Save item in PostgreSQL
        const newItem = await insertItem({
            name: name.trim(),
            category: category.trim(),
            location: location.trim(),
            date,
            status: status || "Open",
            description: description?.trim() || null,
            image: image?.trim() || null,
            type: type?.trim() || "Item"
        });

        return res.status(201).json({
            success: true,
            message: "Item created successfully",
            data: newItem
        });

    } catch (error) {
        console.error("Create item error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create item"
        });
    }
};

// =====================================
// UPDATE ITEM STATUS
// =====================================

const updateItemStatus = async (req, res) => {
    try {
        const itemId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(itemId) || itemId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const allowedStatuses = ["Open", "Claimed", "Returned"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item status"
            });
        }

        const result = await pool.query(
            `UPDATE items
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, itemId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Item status updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update item status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update item status"
        });
    }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    getAllItems,
    getItemById,
    createItem,
    updateItemStatus
};
