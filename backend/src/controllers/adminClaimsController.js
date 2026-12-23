
const {
    getAllAdminClaims,
    getAdminClaimById
} = require("../models/adminClaimsModel");

// =====================================
// GET ALL CLAIMS FOR ADMIN DASHBOARD
// =====================================

const getAdminClaims = async (req, res) => {
    try {
        const claims = await getAllAdminClaims();

        return res.status(200).json({
            success: true,
            totalClaims: claims.length,
            data: claims
        });

    } catch (error) {
        console.error("Get admin claims error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve admin claims"
        });
    }
};

// =====================================
// GET INDIVIDUAL CLAIM DETAILS
// =====================================

const getAdminClaimDetails = async (req, res) => {
    try {
        const claimId = Number(req.params.id);

        if (!Number.isInteger(claimId) || claimId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        const claim = await getAdminClaimById(claimId);

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: claim
        });

    } catch (error) {
        console.error("Get admin claim details error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve claim details"
        });
    }
};

module.exports = {
    getAdminClaims,
    getAdminClaimDetails
};
