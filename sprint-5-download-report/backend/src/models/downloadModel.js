const pool = require("../config/db");

// ---------- Filters ----------
// Builds "AND col >= $1 AND col <= $2 [AND status = $3]" and its values
const buildFilters = ({ startDate, endDate, status }, dateColumn, statusColumn, startAt = 1) => {
    const clauses = [];
    const values = [];
    const add = (sql, value) => { values.push(value); clauses.push(sql.replace("?", `$${startAt + values.length - 1}`)); };

    if (startDate) add(`${dateColumn} >= ?::date`, startDate);
    if (endDate) add(`${dateColumn} <= ?::date`, endDate);
    if (status && statusColumn) add(`${statusColumn} = ?`, status);

    return { where: clauses.length ? " AND " + clauses.join(" AND ") : "", values };
};

// ---------- Report data ----------
// Lost or found items (public details only: no contact details, no private question)
const fetchItems = async (kind, filters) => {
    const { where, values } = buildFilters(filters, "date", "status", 2);
    const result = await pool.query(
        `SELECT id, name, category, location,
                to_char(date, 'YYYY-MM-DD') AS date,
                status, description, image,
                to_char(created_at, 'YYYY-MM-DD HH24:MI') AS "reportedOn"
         FROM items
         WHERE type ILIKE $1${where}
         ORDER BY date DESC, id DESC`,
        [`${kind}%`, ...values]
    );
    return result.rows;
};

// Claims with their item (no claimant email, phone or proof details)
const fetchClaims = async (filters) => {
    const { where, values } = buildFilters(filters, "c.claim_date", "c.status");
    const result = await pool.query(
        `SELECT c.id, c.item_id AS "itemId", i.name AS "itemName", i.category,
                c.claimant, to_char(c.claim_date, 'YYYY-MM-DD') AS "claimDate", c.status
         FROM claims c
         INNER JOIN items i ON i.id = c.item_id
         WHERE 1=1${where}
         ORDER BY c.claim_date DESC, c.id DESC`,
        values
    );
    return result.rows;
};

// Totals for the top of the system report
const fetchSystemSummary = async ({ startDate, endDate }) => {
    const itemFilter = buildFilters({ startDate, endDate }, "date", null);
    const claimFilter = buildFilters({ startDate, endDate }, "claim_date", null);

    const items = await pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE type ILIKE 'lost%')::int  AS lost,
                COUNT(*) FILTER (WHERE type ILIKE 'found%')::int AS found,
                COUNT(*) FILTER (WHERE status = 'Open')::int     AS open,
                COUNT(*) FILTER (WHERE status = 'Claimed')::int  AS claimed,
                COUNT(*) FILTER (WHERE status = 'Returned')::int AS returned
         FROM items WHERE 1=1${itemFilter.where}`,
        itemFilter.values
    );
    const claims = await pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status = 'Pending')::int  AS pending,
                COUNT(*) FILTER (WHERE status = 'Approved')::int AS approved,
                COUNT(*) FILTER (WHERE status = 'Rejected')::int AS rejected
         FROM claims WHERE 1=1${claimFilter.where}`,
        claimFilter.values
    );
    return { items: items.rows[0], claims: claims.rows[0] };
};

// ---------- Download log ("Recent Downloads") ----------
const logDownload = async ({ type, name, startDate, endDate, status, rowCount }) => {
    const result = await pool.query(
        `INSERT INTO report_downloads (report_type, report_name, start_date, end_date, status_filter, row_count)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [type, name, startDate, endDate, status, rowCount]
    );
    return result.rows[0].id;
};

const RECENT_COLUMNS = `id, report_type AS type, report_name AS name,
    to_char(start_date, 'YYYY-MM-DD') AS "startDate",
    to_char(end_date, 'YYYY-MM-DD') AS "endDate",
    status_filter AS status, row_count AS "rowCount", generated_at AS "generatedAt"`;

const getRecent = async (limit) => {
    const result = await pool.query(
        `SELECT ${RECENT_COLUMNS} FROM report_downloads ORDER BY generated_at DESC, id DESC LIMIT $1`,
        [limit]
    );
    return result.rows;
};

const getRecentById = async (id) => {
    const result = await pool.query(`SELECT ${RECENT_COLUMNS} FROM report_downloads WHERE id = $1`, [id]);
    return result.rows[0] || null;
};

module.exports = { fetchItems, fetchClaims, fetchSystemSummary, logDownload, getRecent, getRecentById };
