
const express = require("express");
const router = express.Router();

const {
    getAdminClaims,
    getAdminClaimDetails,
    submitAdminClaim,
    updateClaimStatus
} = require("../controllers/adminClaimsController");

// Get all claims for the admin dashboard
router.get("/", getAdminClaims);

// Submit a new claim
router.post("/", submitAdminClaim);

// Approve or reject a claim
router.patch("/:id/status", updateClaimStatus);

// Get individual claim details
router.get("/:id", getAdminClaimDetails);

module.exports = router;
