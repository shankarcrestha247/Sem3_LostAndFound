
const express = require("express");

const router = express.Router();

const {
    getAllItems,
    getItemById,
    createItem
} = require("../controllers/itemController");

// GET all items
router.get("/", getAllItems);

// GET item by ID
router.get("/:id", getItemById);

// POST a new item
router.post("/", createItem);

module.exports = router;
