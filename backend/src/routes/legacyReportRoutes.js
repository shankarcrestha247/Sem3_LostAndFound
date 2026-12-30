
import express from "express";
const router = express.Router();

import {
    submitReport,
    getReportConfirmation
} from "../controllers/legacyReportController.js";

// Submit a new report
router.post("/", submitReport);

// Get report confirmation
router.get("/:id", getReportConfirmation);

export default router;
