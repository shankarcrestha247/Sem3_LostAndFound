
const express = require("express");
const router = express.Router();

const {
    getAllItems,
    getItemById,
    createItem,
    updateItemStatus
} = require("../controllers/itemController");

router.get("/", getAllItems);
router.get("/:id", getItemById);
router.post("/", createItem);
router.patch("/:id/status", updateItemStatus);

module.exports = router;
