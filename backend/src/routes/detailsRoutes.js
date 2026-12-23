
const express = require("express");
const router = express.Router();

const {
    getItemDetails
} = require("../controllers/detailsController");

// Get complete details of a specific item
router.get("/:id", getItemDetails);

module.exports = router;
