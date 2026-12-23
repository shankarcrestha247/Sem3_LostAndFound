
const express = require("express");
const router = express.Router();

const {
    getClaims,
    submitClaim,
    changeClaimStatus
} = require("../controllers/claimController");

// Get all claim requests
router.get("/", getClaims);

// Submit a new claim
router.post("/", submitClaim);

// Approve or reject a claim
router.patch("/:id/status", changeClaimStatus);

module.exports = router;
