const {
    fetchItems, fetchClaims, fetchSystemSummary, logDownload, getRecent, getRecentById
} = require("../models/downloadModel");
const { toCsv, sectionsToCsv, withBom } = require("../utils/csv");
const { REPORTS, parseDownloadQuery } = require("../utils/reportConfig");
const { HttpError, sendError } = require("../utils/httpError");

const ITEM_COLUMNS = [
    { header: "ID", key: "id" },
    { header: "Item Name", key: "name" },
    { header: "Category", key: "category" },
    { header: "Location", key: "location" },
    { header: "Date", key: "date" },
    { header: "Status", key: "status" },
    { header: "Description", key: "description" },
    { header: "Image", key: "image" },
    { header: "Reported On", key: "reportedOn" }
];

const CLAIM_COLUMNS = [
    { header: "Claim ID", key: "id" },
    { header: "Item ID", key: "itemId" },
    { header: "Item Name", key: "itemName" },
    { header: "Category", key: "category" },
    { header: "Claimant", key: "claimant" },
    { header: "Claim Date", key: "claimDate" },
    { header: "Status", key: "status" }
];

const SUMMARY_COLUMNS = [{ header: "Measure", key: "measure" }, { header: "Count", key: "count" }];

// Builds one report's CSV text and the number of data rows in it
const buildReport = async ({ type, startDate, endDate, status }) => {
    const filters = { startDate, endDate, status };

    if (type === "lost" || type === "found") {
        const rows = await fetchItems(type, filters);
        return { csv: toCsv(ITEM_COLUMNS, rows), rowCount: rows.length };
    }

    if (type === "claims") {
        const rows = await fetchClaims(filters);
        return { csv: toCsv(CLAIM_COLUMNS, rows), rowCount: rows.length };
    }

    // system report: summary, then every item, then every claim
    const dates = { startDate, endDate };
    const [summary, items, claims] = await Promise.all([
        fetchSystemSummary(dates), fetchItems("", dates), fetchClaims(dates)
    ]);
    const s = summary;
    const summaryRows = [
        ["Total items", s.items.total], ["Lost items", s.items.lost], ["Found items", s.items.found],
        ["Open items", s.items.open], ["Claimed items", s.items.claimed], ["Returned items", s.items.returned],
        ["Total claims", s.claims.total], ["Pending claims", s.claims.pending],
        ["Approved claims", s.claims.approved], ["Rejected claims", s.claims.rejected]
    ].map(([measure, count]) => ({ measure, count }));

    return {
        csv: sectionsToCsv([
            { title: "SUMMARY", columns: SUMMARY_COLUMNS, rows: summaryRows },
            { title: "ITEMS", columns: ITEM_COLUMNS, rows: items },
            { title: "CLAIMS", columns: CLAIM_COLUMNS, rows: claims }
        ]),
        rowCount: items.length + claims.length
    };
};

const fileName = ({ type, startDate, endDate }) => {
    const stamp = new Date().toISOString().slice(0, 10);
    const range = startDate || endDate ? `_${startDate || "start"}_to_${endDate || "today"}` : "";
    return `${REPORTS[type].slug}${range}_${stamp}.csv`;
};

const sendCsv = (res, values, built) => {
    res.set({
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName(values)}"`,
        "X-Row-Count": String(built.rowCount),
        "Cache-Control": "no-store"
    });
    return res.status(200).send(withBom(built.csv));
};

// GET /api/downloads/types
const types = (req, res) =>
    res.status(200).json({
        success: true,
        data: Object.entries(REPORTS).map(([type, r]) => ({
            type, name: r.name, pill: r.pill, description: r.description, statuses: r.statuses
        }))
    });

// GET /api/downloads/generate?type=&startDate=&endDate=&status=
const generate = async (req, res) => {
    try {
        const { values, errors } = parseDownloadQuery(req.query);
        if (errors) return res.status(400).json({ success: false, errors });

        const built = await buildReport(values);

        await logDownload({
            type: values.type,
            name: REPORTS[values.type].name,
            startDate: values.startDate,
            endDate: values.endDate,
            status: values.status,
            rowCount: built.rowCount
        });

        return sendCsv(res, values, built);
    } catch (error) {
        return sendError(res, error, "Unable to generate the report");
    }
};

// GET /api/downloads/recent?limit=5
const recent = async (req, res) => {
    try {
        const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
        if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
            throw new HttpError(400, "Limit must be a whole number from 1 to 50");
        }
        const rows = await getRecent(limit);
        return res.status(200).json({
            success: true,
            data: rows.map((r) => ({ ...r, typeLabel: REPORTS[r.type] ? REPORTS[r.type].pill : r.type }))
        });
    } catch (error) {
        return sendError(res, error, "Failed to retrieve recent downloads");
    }
};

// GET /api/downloads/recent/:id/file: builds the same report again with fresh data (not logged twice)
const recentFile = async (req, res) => {
    try {
        if (!/^\d+$/.test(req.params.id) || Number(req.params.id) < 1) throw new HttpError(400, "Invalid download ID");

        const row = await getRecentById(req.params.id);
        if (!row || !REPORTS[row.type]) throw new HttpError(404, "Download not found");

        const values = { type: row.type, startDate: row.startDate, endDate: row.endDate, status: row.status };
        return sendCsv(res, values, await buildReport(values));
    } catch (error) {
        return sendError(res, error, "Unable to download the report");
    }
};

module.exports = { types, generate, recent, recentFile };
