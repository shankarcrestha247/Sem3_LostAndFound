const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseDownloadQuery, REPORTS } = require("../../src/utils/reportConfig");

test("valid queries give clean values (empty fields become null)", () => {
    assert.deepEqual(parseDownloadQuery({ type: "lost" }).values, { type: "lost", startDate: null, endDate: null, status: null });
    assert.deepEqual(
        parseDownloadQuery({ type: " claims ", startDate: "2025-01-01", endDate: "2025-01-31", status: "Approved" }).values,
        { type: "claims", startDate: "2025-01-01", endDate: "2025-01-31", status: "Approved" }
    );
});

test('"All Status" and "all" mean no status filter, even for the system report', () => {
    assert.equal(parseDownloadQuery({ type: "lost", status: "All Status" }).values.status, null);
    assert.equal(parseDownloadQuery({ type: "system", status: "all" }).values.status, null);
});

test("same start and end date is allowed", () => {
    assert.ok(parseDownloadQuery({ type: "lost", startDate: "2025-01-01", endDate: "2025-01-01" }).values);
});

test("rejects missing or unknown type, including prototype names", () => {
    for (const type of [undefined, "", "nope", "constructor", "__proto__", ["lost"]]) {
        assert.ok(parseDownloadQuery({ type }).errors.type, String(type));
    }
});

test("rejects impossible dates and reversed ranges", () => {
    assert.ok(parseDownloadQuery({ type: "lost", startDate: "2025-02-30" }).errors.startDate);
    assert.ok(parseDownloadQuery({ type: "lost", endDate: "01/02/2025" }).errors.endDate);
    assert.ok(parseDownloadQuery({ type: "lost", startDate: "2025-03-01", endDate: "2025-02-01" }).errors.endDate);
});

test("status must belong to the report type", () => {
    assert.ok(parseDownloadQuery({ type: "lost", status: "Approved" }).errors.status);
    assert.ok(parseDownloadQuery({ type: "claims", status: "Claimed" }).errors.status);
    assert.ok(parseDownloadQuery({ type: "system", status: "Open" }).errors.status);
    assert.ok(parseDownloadQuery({ type: "found", status: "Returned" }).values);
});

test("all four reports have names, descriptions and file slugs", () => {
    assert.deepEqual(Object.keys(REPORTS), ["lost", "found", "claims", "system"]);
    for (const r of Object.values(REPORTS)) assert.ok(r.name && r.description && r.slug && r.pill);
});
