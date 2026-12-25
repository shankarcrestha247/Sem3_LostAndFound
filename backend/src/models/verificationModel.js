const pool = require("../config/db");
const { HttpError } = require("../utils/httpError");

// The finder's private question, only for found items that are still open
const getQuestion = async (itemId) => {
    const result = await pool.query(
        `SELECT i.id, i.name, i.status, p.verification_question
         FROM items i
         LEFT JOIN item_private p ON p.item_id = i.id
         WHERE i.id = $1 AND i.type ILIKE 'found%'`,
        [itemId]
    );
    return result.rows[0] || null;
};

// Saves a claim in the team's claims table: the detail type goes in claim_reason and
// the answer in proof_details, so the existing admin claims page shows them as they are.
const createClaim = async ({ itemId, claimantEmail, detailType, answer, proofImage }) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const itemResult = await client.query(
            `SELECT i.id, i.status, p.reporter_email
             FROM items i
             LEFT JOIN item_private p ON p.item_id = i.id
             WHERE i.id = $1 AND i.type ILIKE 'found%'
             FOR UPDATE OF i`,
            [itemId]
        );

        if (itemResult.rowCount === 0) throw new HttpError(404, "Found item not found");

        const item = itemResult.rows[0];

        if (item.status !== "Open") throw new HttpError(409, "This item is no longer available");

        if (item.reporter_email && item.reporter_email.toLowerCase() === claimantEmail) {
            throw new HttpError(400, "Please check your details", {
                claimantEmail: "You cannot claim an item you reported yourself"
            });
        }

        const duplicate = await client.query(
            `SELECT 1 FROM claims
             WHERE item_id = $1 AND LOWER(contact_email) = $2 AND status <> 'Rejected'`,
            [itemId, claimantEmail]
        );

        if (duplicate.rowCount > 0) throw new HttpError(409, "You have already submitted a claim for this item");

        const result = await client.query(
            `INSERT INTO claims
                (item_id, claimant, contact_email, claim_reason, proof_details, proof_image, claim_date, status)
             VALUES ($1, $2, $2, $3, $4, $5, CURRENT_DATE, 'Pending')
             RETURNING id, item_id AS "itemId", claim_date AS date, status`,
            [itemId, claimantEmail, detailType, answer, proofImage || null]
        );

        await client.query("COMMIT");
        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

module.exports = { getQuestion, createClaim };
