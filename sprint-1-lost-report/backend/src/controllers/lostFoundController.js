const { createReport, listByKind } = require("../models/lostFoundModel");
const { validateReport, CATEGORIES, t } = require("../utils/validators");
const { removeFile } = require("../middleware/upload");
const { sendError } = require("../utils/httpError");

// Public shape of an item, with a short reference like LF-00012 / FD-00012
const toPublic = (row) => ({
    id: row.id,
    reference: `${/^found/i.test(row.type) ? "FD" : "LF"}-${String(row.id).padStart(5, "0")}`,
    name: row.name,
    category: row.category,
    location: row.location,
    date: row.date,
    status: row.status,
    description: row.description,
    image: row.image,
    type: row.type,
    createdAt: row.created_at
});

// POST /api/lost-found/lost  and  POST /api/lost-found/found
const submit = (kind) => async (req, res) => {
    try {
        const body = req.body || {};
        const errors = validateReport(kind, body);

        if (Object.keys(errors).length) {
            removeFile(req.file);
            return res.status(400).json({ success: false, errors });
        }

        const item = await createReport(kind, {
            name: t(body.itemName),
            category: t(body.category),
            location: t(body.location),
            date: t(body.date),
            description: t(body.description),
            image: req.file ? "/uploads/" + req.file.filename : null,
            contactName: t(body.contactName),
            contactEmail: t(body.contactEmail).toLowerCase(),
            contactPhone: t(body.contactPhone),
            storedAt: t(body.storedAt),
            verificationQuestion: t(body.verificationQuestion)
        });

        return res.status(201).json({
            success: true,
            message: "Report submitted successfully",
            data: toPublic(item)
        });
    } catch (error) {
        removeFile(req.file);
        return sendError(res, error, "Unable to submit report");
    }
};

// GET /api/lost-found/lost  and  GET /api/lost-found/found
const list = (kind) => async (req, res) => {
    try {
        const rows = await listByKind(kind);
        return res.status(200).json({ success: true, data: rows.map(toPublic) });
    } catch (error) {
        return sendError(res, error, "Failed to retrieve items");
    }
};

const categories = (req, res) => res.status(200).json({ success: true, data: CATEGORIES });

module.exports = { submit, list, categories };
