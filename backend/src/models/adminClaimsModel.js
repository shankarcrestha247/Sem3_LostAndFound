
const pool = require("../config/db");

// =====================================
// GET ALL CLAIMS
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

// =====================================
// SUBMIT A NEW CLAIM
// =====================================

const createAdminClaim = async ({
    itemId,
    claimant,
    contactEmail,
    phone,
    claimReason,
    proofDetails
}) => {
    const result = await pool.query(
        `INSERT INTO claims
            (item_id, claimant, contact_email, phone,
             claim_reason, proof_details, claim_date, status)
         SELECT id, $2, $3, $4, $5, $6, CURRENT_DATE, 'Pending'
         FROM items
         WHERE id = $1 AND status = 'Open'
         RETURNING id, item_id AS "itemId",
                   claimant, contact_email AS "contactEmail",
                   phone, claim_reason AS "claimReason",
                   proof_details AS "proofDetails",
                   claim_date AS date, status`,
        [itemId, claimant, contactEmail, phone, claimReason, proofDetails]
    );

    if (result.rowCount === 0) {
        const item = await pool.query(
            "SELECT id FROM items WHERE id = $1",
            [itemId]
        );

        if (item.rowCount === 0) {
            throw new Error("Item not found");
        }

        throw new Error("Item is not available for claiming");
    }

    return result.rows[0];
};

// =====================================
// APPROVE OR REJECT CLAIM
// =====================================

const updateAdminClaimStatus = async (claimId, newStatus) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const claimResult = await client.query(
            `SELECT id, item_id, status
             FROM claims
             WHERE id = $1
             FOR UPDATE`,
            [claimId]
        );

        if (claimResult.rowCount === 0) {
            throw new Error("Claim not found");
        }

        const claim = claimResult.rows[0];

        if (claim.status !== "Pending") {
            throw new Error("Claim has already been reviewed");
        }

        const itemResult = await client.query(
            `SELECT id, status
             FROM items
             WHERE id = $1
             FOR UPDATE`,
            [claim.item_id]
        );

        if (itemResult.rowCount === 0) {
            throw new Error("Related item not found");
        }

        if (newStatus === "Approved") {
            if (itemResult.rows[0].status !== "Open") {
                throw new Error("Item is no longer available");
            }

            await client.query(
                "UPDATE items SET status = 'Claimed' WHERE id = $1",
                [claim.item_id]
            );
        }

        await client.query(
            "UPDATE claims SET status = $1 WHERE id = $2",
            [newStatus, claimId]
        );

        await client.query("COMMIT");

        return {
            id: claimId,
            itemId: claim.item_id,
            status: newStatus
        };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};

module.exports = {
    getAllAdminClaims,
    getAdminClaimById,
    createAdminClaim,
    updateAdminClaimStatus
};
