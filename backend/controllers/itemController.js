
const itemModel = require("../models/itemModel");

// GET all items with search, filters, pagination and sorting
const getAllItems = async (req, res) => {
    try {
        const {
            search,
            category,
            location,
            page = "1",
            limit = "10",
            sort = "newest"
        } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            pageNumber < 1 ||
            !Number.isInteger(limitNumber) ||
            limitNumber < 1 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Page must be positive and limit must be between 1 and 100"
            });
        }

        if (!["newest", "oldest"].includes(sort)) {
            return res.status(400).json({
                success: false,
                message: "Sort must be newest or oldest"
            });
        }

        const filters = {
            search,
            category,
            location
        };

        const items = await itemModel.getAllItems({
            ...filters,
            page: pageNumber,
            limit: limitNumber,
            sort
        });

        const totalItems = await itemModel.getItemsCount(filters);
        const totalPages = Math.ceil(totalItems / limitNumber);

        return res.status(200).json({
            success: true,
            message: "Items retrieved successfully",
            pagination: {
                totalItems,
                totalPages,
                currentPage: pageNumber,
                limit: limitNumber,
                returned: items.length,
                hasNextPage: pageNumber < totalPages,
                hasPreviousPage: pageNumber > 1
            },
            data: items
        });

    } catch (error) {
        console.error("Get items error:", error.message);

        return res.status(500).json({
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

        return res.status(200).json({
            success: true,
            message: "Item retrieved successfully",
            data: item
        });

    } catch (error) {
        console.error("Get item error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve item"
        });
    }
};

// POST a new item
const createItem = async (req, res) => {
    try {
        const { name, category, location, date, status } = req.body;

        // Validate required fields
        if (
            typeof name !== "string" || !name.trim() ||
            typeof category !== "string" || !category.trim() ||
            typeof location !== "string" || !location.trim() ||
            typeof date !== "string" || !date.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, category, location and date are required"
            });
        }

        // Validate maximum lengths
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
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;
        const parsedDate = new Date(`${date}T00:00:00.000Z`);

        if (
            !datePattern.test(date) ||
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid date in YYYY-MM-DD format"
            });
        }

        // Validate status
        const allowedStatuses = ["Open", "Claimed", "Returned"];
        const itemStatus = status === undefined || status === ""
            ? "Open"
            : status;

        if (
            typeof itemStatus !== "string" ||
            !allowedStatuses.includes(itemStatus.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Status must be Open, Claimed or Returned"
            });
        }

        // Create item
        const newItem = await itemModel.createItem({
            name: name.trim(),
            category: category.trim(),
            location: location.trim(),
            date,
            status: itemStatus.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Item submitted successfully",
            data: newItem
        });

    } catch (error) {
        console.error("Create item error:", error.message);

        return res.status(500).json({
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
