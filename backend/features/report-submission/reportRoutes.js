
const express = require("express");
const router = express.Router();

const {
    submitReport,
    getReportConfirmation
} = require("./reportController");

// Submit a new report
router.post("/", submitReport);

// Get report confirmation
router.get("/:id", getReportConfirmation);

module.exports = router;
