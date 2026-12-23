
const {
    getAllAdminClaims,
    getAdminClaimById,
    createAdminClaim,
    updateAdminClaimStatus
} = require("../models/adminClaimsModel");

// =====================================
// GET ALL CLAIMS
// =====================================

const getAdminClaims = async (req, res, next) => {
    try {
        const claims = await getAllAdminClaims();

        res.status(200).json({
            success: true,
            totalClaims: claims.length,
            data: claims
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// GET CLAIM DETAILS
// =====================================

const getAdminClaimDetails = async (req, res, next) => {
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

        res.status(200).json({
            success: true,
            data: claim
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// SUBMIT A NEW CLAIM
// =====================================

const submitAdminClaim = async (req, res, next) => {
    try {
        const {
            itemId,
            claimant,
            contactEmail,
            phone,
            claimReason,
            proofDetails
        } = req.body;

        if (
            !itemId ||
            !claimant?.trim() ||
            !contactEmail?.trim() ||
            !phone?.trim() ||
            !claimReason?.trim() ||
            !proofDetails?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required claim details"
            });
        }

        const parsedItemId = Number(itemId);

        if (!Number.isInteger(parsedItemId) || parsedItemId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const claim = await createAdminClaim({
            itemId: parsedItemId,
            claimant: claimant.trim(),
            contactEmail: contactEmail.trim(),
            phone: phone.trim(),
            claimReason: claimReason.trim(),
            proofDetails: proofDetails.trim()
        });

        res.status(201).json({
            success: true,
            message: "Claim submitted successfully",
            data: claim
        });
    } catch (error) {
        if (error.message === "Item not found") {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        if (error.message === "Item is not available for claiming") {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
};

// =====================================
// APPROVE OR REJECT CLAIM
// =====================================

const updateClaimStatus = async (req, res, next) => {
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

        const updatedClaim = await updateAdminClaimStatus(
            claimId,
            status
        );

        res.status(200).json({
            success: true,
            message: `Claim ${status.toLowerCase()} successfully`,
            data: updatedClaim
        });
    } catch (error) {
        if (error.message === "Claim not found") {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        if (
            error.message === "Claim has already been reviewed" ||
            error.message === "Item is no longer available"
        ) {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
};

module.exports = {
    getAdminClaims,
    getAdminClaimDetails,
    submitAdminClaim,
    updateClaimStatus
};
