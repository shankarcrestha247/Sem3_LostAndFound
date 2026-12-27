// Builds CSV text that opens correctly in Excel.

// A cell starting with = + - @ (or tab/CR) can run as a formula in Excel, so it gets a leading '
const FORMULA_START = /^[=+\-@\t\r]/;

const cell = (value) => {
    if (value === null || value === undefined) return "";
    let text = String(value);
    if (typeof value !== "number" && FORMULA_START.test(text)) text = `'${text}`;
    if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
    return text;
};

const line = (values) => values.map(cell).join(",");

// columns: [{ header: "Item", key: "name" }, ...]   rows: array of objects
const tableToLines = (columns, rows) => [
    line(columns.map((c) => c.header)),
    ...rows.map((row) => line(columns.map((c) => row[c.key])))
];

const toCsv = (columns, rows) => tableToLines(columns, rows).join("\r\n") + "\r\n";

// Several titled sections in one file (used by the system report)
const sectionsToCsv = (sections) =>
    sections
        .map((s) => [line([s.title]), ...tableToLines(s.columns, s.rows)].join("\r\n"))
        .join("\r\n\r\n") + "\r\n";

// The BOM makes Excel read the file as UTF-8
const withBom = (csv) => "\uFEFF" + csv;

module.exports = { cell, toCsv, sectionsToCsv, withBom };
