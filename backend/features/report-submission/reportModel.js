
const pool = require("../../config/db");

// Create a new report
const createReport = async (report) => {
    const {
        referenceNumber,
        itemName,
        reportType,
        submittedBy
    } = report;

    const result = await pool.query(
        `INSERT INTO reports
        (reference_number, item_name, report_type, submitted_by)
        VALUES ($1, $2, $3, $4)
        RETURNING *`,
        [
            referenceNumber,
            itemName,
            reportType,
            submittedBy || null
        ]
    );

    return result.rows[0];
};

// Get report confirmation by ID
const getReportByReference = async (id) => {
    const result = await pool.query(
        `SELECT
            id,
            reference_number,
            item_name,
            report_type,
            submission_date,
            status,
            submitted_by
         FROM reports
         WHERE id = $1`,
        [id]
    );

    return result.rows[0];
};

module.exports = {
    createReport,
    getReportByReference
};
