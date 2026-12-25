const { getQuestion, createClaim } = require("../models/verificationModel");
const { validateClaim, DETAIL_TYPES, t } = require("../utils/validators");
const { removeFile } = require("../middleware/upload");
const { HttpError, sendError } = require("../utils/httpError");

const checkId = (id) => {
    if (!/^\d+$/.test(id) || Number(id) < 1) throw new HttpError(400, "Invalid item ID");
};

// GET /api/verification/found/:id/question
const question = async (req, res) => {
    try {
        checkId(req.params.id);
        const row = await getQuestion(req.params.id);

        if (!row) throw new HttpError(404, "Found item not found");
        if (row.status !== "Open") throw new HttpError(409, "This item is no longer available");

        return res.status(200).json({
            success: true,
            data: {
                id: row.id,
                itemName: row.name,
                question: row.verification_question || "Describe a unique detail of this item"
            }
        });
    } catch (error) {
        return sendError(res, error, "Failed to load the verification question");
    }
};

// POST /api/verification/found/:id/claims
const submitClaim = async (req, res) => {
    try {
        checkId(req.params.id);
        const body = req.body || {};
        const errors = validateClaim(body);

        if (Object.keys(errors).length) {
            removeFile(req.file);
            return res.status(400).json({ success: false, errors });
        }

        const claim = await createClaim({
            itemId: req.params.id,
            claimantEmail: t(body.claimantEmail).toLowerCase(),
            detailType: t(body.detailType),
            answer: t(body.answer),
            proofImage: req.file ? "/uploads/" + req.file.filename : null
        });

        return res.status(201).json({
            success: true,
            message: "Claim submitted successfully",
            data: { id: claim.id, itemId: claim.itemId, status: claim.status }
        });
    } catch (error) {
        removeFile(req.file);
        return sendError(res, error, "Unable to submit claim");
    }
};

const detailTypes = (req, res) => res.status(200).json({ success: true, data: DETAIL_TYPES });

module.exports = { question, submitClaim, detailTypes };
