// The four reports on the Download Report page, and how a download request is validated.
const { isRealDate } = require("./validators");

const ITEM_STATUSES = ["Open", "Claimed", "Returned"];
const CLAIM_STATUSES = ["Pending", "Approved", "Rejected"];

const REPORTS = {
    lost: {
        name: "Lost Items Report",
        pill: "Lost Items",
        slug: "lost-items-report",
        description: "List of all reported lost items with details.",
        statuses: ITEM_STATUSES
    },
    found: {
        name: "Found Items Report",
        pill: "Found Items",
        slug: "found-items-report",
        description: "List of all reported found items with details.",
        statuses: ITEM_STATUSES
    },
    claims: {
        name: "Claims Report",
        pill: "Claims",
        slug: "claims-report",
        description: "Summary of item claims including their status.",
        statuses: CLAIM_STATUSES
    },
    system: {
        name: "System Report",
        pill: "System",
        slug: "system-report",
        description: "Complete report of all items and claims in the system.",
        statuses: []
    }
};

// Turns ?type=&startDate=&endDate=&status= into clean values, or a map of field errors
function parseDownloadQuery(query = {}) {
    const errors = {};
    const type = typeof query.type === "string" ? query.type.trim() : "";
    const startDate = typeof query.startDate === "string" ? query.startDate.trim() : "";
    const endDate = typeof query.endDate === "string" ? query.endDate.trim() : "";
    let status = typeof query.status === "string" ? query.status.trim() : "";
    if (status.toLowerCase() === "all" || status.toLowerCase() === "all status") status = "";

    if (!Object.prototype.hasOwnProperty.call(REPORTS, type)) {
        errors.type = "Please choose a report type";
    }
    if (startDate && !isRealDate(startDate)) errors.startDate = "Start date must be a valid date (YYYY-MM-DD)";
    if (endDate && !isRealDate(endDate)) errors.endDate = "End date must be a valid date (YYYY-MM-DD)";
    if (!errors.startDate && !errors.endDate && startDate && endDate && startDate > endDate) {
        errors.endDate = "End date cannot be before the start date";
    }
    if (status && !errors.type) {
        if (REPORTS[type].statuses.length === 0) errors.status = "The system report cannot be filtered by status";
        else if (!REPORTS[type].statuses.includes(status)) errors.status = `Status must be one of: ${REPORTS[type].statuses.join(", ")}`;
    }

    if (Object.keys(errors).length) return { errors };
    return { values: { type, startDate: startDate || null, endDate: endDate || null, status: status || null } };
}

module.exports = { REPORTS, ITEM_STATUSES, CLAIM_STATUSES, parseDownloadQuery };
