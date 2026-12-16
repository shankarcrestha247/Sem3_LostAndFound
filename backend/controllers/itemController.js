
const itemModel = require("../models/itemModel");

// GET all items with search and filters
const getAllItems = async (req, res) => {
    try {
        const { search, category, location } = req.query;

        const items = await itemModel.getAllItems({
            search,
            category,
            location
        });

        res.status(200).json({
            success: true,
            message: "Items retrieved successfully",
            count: items.length,
            data: items
        });

    } catch (error) {
        console.error("Get items error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve items"
        });
    }
};

// GET item by ID
const getItemById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await itemModel.getItemById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Item retrieved successfully",
            data: item
        });

    } catch (error) {
        console.error("Get item error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve item"
        });
    }
};

// POST a new item
const createItem = async (req, res) => {
    try {
        const { name, category, location, date, status } = req.body;

        if (
            typeof name !== "string" || !name.trim() ||
            typeof category !== "string" || !category.trim() ||
            typeof location !== "string" || !location.trim() ||
            typeof date !== "string" || !date.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, category, location and date"
            });
        }

        const newItem = await itemModel.createItem({
            name: name.trim(),
            category: category.trim(),
            location: location.trim(),
            date: date.trim(),
            status: typeof status === "string" && status.trim()
                ? status.trim()
                : "Open"
        });

        res.status(201).json({
            success: true,
            message: "Item submitted successfully",
            data: newItem
        });

    } catch (error) {
        console.error("Create item error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create item"
        });
    }
};

module.exports = {
    getAllItems,
    getItemById,
    createItem
};
