
const express = require("express");
const router = express.Router();

const {
    getAdminClaims,
    getAdminClaimDetails
} = require("../controllers/adminClaimsController");

// Get all claims for admin dashboard
router.get("/", getAdminClaims);

// Get individual claim details
router.get("/:id", getAdminClaimDetails);

module.exports = router;
