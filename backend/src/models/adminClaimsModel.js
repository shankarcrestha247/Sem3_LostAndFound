
const pool = require("../config/db");

// =====================================
// GET ALL CLAIMS FOR ADMIN DASHBOARD
// =====================================

const getAllAdminClaims = async () => {
    const result = await pool.query(
        `SELECT
            c.id,
            c.item_id AS "itemId",
            i.name AS "itemName",
            i.category AS "itemCategory",
            c.claimant,
            c.contact_email AS "contactEmail",
            c.phone,
            c.claim_reason AS "claimReason",
            c.proof_details AS "proofDetails",
            c.claim_date AS date,
            c.status
         FROM claims c
         INNER JOIN items i ON c.item_id = i.id
         ORDER BY c.claim_date DESC, c.id DESC`
    );

    return result.rows;
};

// =====================================
// GET CLAIM DETAILS BY ID
// =====================================

const getAdminClaimById = async (claimId) => {
    const result = await pool.query(
        `SELECT
            c.id,
            c.item_id AS "itemId",
            i.name AS "itemName",
            i.category AS "itemCategory",
            i.location AS "itemLocation",
            c.claimant,
            c.contact_email AS "contactEmail",
            c.phone,
            c.claim_reason AS "claimReason",
            c.proof_details AS "proofDetails",
            c.claim_date AS date,
            c.status
         FROM claims c
         INNER JOIN items i ON c.item_id = i.id
         WHERE c.id = $1`,
        [claimId]
    );

    return result.rows[0] || null;
};

module.exports = {
    getAllAdminClaims,
    getAdminClaimById
};
