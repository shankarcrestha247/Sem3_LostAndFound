
const {
    getAllClaims,
    createClaim,
    updateClaimStatus
} = require("../models/claimModel");

// Get all claims
const getClaims = async (req, res) => {
    try {
        const claims = await getAllClaims();

        res.status(200).json({
            success: true,
            message: "Claims retrieved successfully",
            data: claims
        });

    } catch (error) {
        console.error("Get claims error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve claims"
        });
    }
};

// Submit a new claim
const submitClaim = async (req, res) => {
    try {
        const itemId = Number(req.body.itemId);
        const claimant = req.body.claimant?.trim();

        if (!Number.isInteger(itemId) || itemId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid item ID is required"
            });
        }

        if (!claimant || claimant.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Claimant name is required and must not exceed 100 characters"
            });
        }

        const claim = await createClaim(itemId, claimant);

        return res.status(201).json({
            success: true,
            message: "Claim submitted successfully",
            data: claim
        });

    } catch (error) {
        console.error("Submit claim error:", error.message);

        if (error.message === "Item not found") {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        if (error.message === "This item is no longer available") {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to submit claim"
        });
    }
};

// Approve or reject a claim
const changeClaimStatus = async (req, res) => {
    try {
        const claimId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(claimId) || claimId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Approved or Rejected"
            });
        }

        const updatedClaim = await updateClaimStatus(
            claimId,
            status
        );

        return res.status(200).json({
            success: true,
            message: `Claim ${status.toLowerCase()} successfully`,
            data: updatedClaim
        });

    } catch (error) {
        console.error("Update claim error:", error.message);

        if (
            error.message === "Claim not found" ||
            error.message === "Related item not found"
        ) {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        if (
            error.message === "This claim has already been processed" ||
            error.message === "This item is no longer available" ||
            error.message === "Another claim is already approved"
        ) {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update claim status"
        });
    }
};

module.exports = {
    getClaims,
    submitClaim,
    changeClaimStatus
};
