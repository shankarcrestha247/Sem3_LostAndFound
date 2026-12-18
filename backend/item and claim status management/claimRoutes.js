
const express = require("express");
const router = express.Router();

const {
    getClaims,
    changeClaimStatus
} = require("./claimController");

// Get all claim requests
router.get("/", getClaims);

// Approve or reject a claim
router.patch("/:id/status", changeClaimStatus);

module.exports = router;
