
import express from "express";
const router = express.Router();

import {
    getClaims,
    changeClaimStatus
} from "../controllers/legacyClaimStatusController.js";

// Get all claim requests
router.get("/", getClaims);

// Approve or reject a claim
router.patch("/:id/status", changeClaimStatus);

export default router;
