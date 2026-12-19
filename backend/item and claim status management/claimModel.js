
const pool = require("../config/db");

// Get all claims with their related item details
const getAllClaims = async () => {
    const result = await pool.query(
        `SELECT
            c.id,
            c.item_id AS "itemId",
            c.claimant,
            i.name AS "itemName",
            c.claim_date AS date,
            c.status
         FROM claims c
         INNER JOIN items i ON c.item_id = i.id
         ORDER BY c.claim_date DESC, c.id DESC`
    );

    return result.rows;
};

// Create a new claim
const createClaim = async (itemId, claimant) => {

    const itemResult = await pool.query(
        `SELECT id, status
         FROM items
         WHERE id = $1`,
        [itemId]
    );

    if (itemResult.rows.length === 0) {
        throw new Error("Item not found");
    }

    if (itemResult.rows[0].status !== "Open") {
        throw new Error("This item is no longer available");
    }

    const result = await pool.query(
        `INSERT INTO claims
            (item_id, claimant, claim_date, status)
         VALUES ($1, $2, CURRENT_DATE, 'Pending')
         RETURNING id, item_id AS "itemId",
                   claimant, claim_date AS date, status`,
        [itemId, claimant]
    );

    return result.rows[0];
};

// Update claim status
const updateClaimStatus = async (claimId, newStatus) => {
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

        if (claimResult.rows.length === 0) {
            throw new Error("Claim not found");
        }

        const claim = claimResult.rows[0];

        if (claim.status !== "Pending") {
            throw new Error("This claim has already been processed");
        }

        const itemResult = await client.query(
            `SELECT id, status
             FROM items
             WHERE id = $1
             FOR UPDATE`,
            [claim.item_id]
        );

        if (itemResult.rows.length === 0) {
            throw new Error("Related item not found");
        }

        const item = itemResult.rows[0];

        if (newStatus === "Approved") {
            if (item.status !== "Open") {
                throw new Error("This item is no longer available");
            }

            const approvedResult = await client.query(
                `SELECT id FROM claims
                 WHERE item_id = $1
                 AND status = 'Approved'
                 AND id <> $2`,
                [claim.item_id, claimId]
            );

            if (approvedResult.rows.length > 0) {
                throw new Error("Another claim is already approved");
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
    getAllClaims,
    createClaim,
    updateClaimStatus
};
