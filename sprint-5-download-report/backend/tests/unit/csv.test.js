const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cell, toCsv, sectionsToCsv, withBom } = require("../../src/utils/csv");

test("cell: plain text, null, numbers", () => {
    assert.equal(cell("hello"), "hello");
    assert.equal(cell(null), "");
    assert.equal(cell(undefined), "");
    assert.equal(cell(42), "42");
    assert.equal(cell(-5), "-5", "numbers are never prefixed");
});

test("cell: quotes values with commas, quotes and line breaks", () => {
    assert.equal(cell("a,b"), '"a,b"');
    assert.equal(cell('say "hi"'), '"say ""hi"""');
    assert.equal(cell("one\ntwo"), '"one\ntwo"');
    assert.equal(cell("one\r\ntwo"), '"one\r\ntwo"');
});

test("cell: neutralises spreadsheet formulas", () => {
    for (const start of ["=1+1", "+1", "-1+1", "@SUM(A1)"]) assert.equal(cell(start), `'${start}`);
    assert.equal(cell("=A,B"), "\"'=A,B\"");
    assert.equal(cell("a=b"), "a=b", "only a leading character matters");
});

test("toCsv: header row, CRLF endings, ordered by the column list", () => {
    const csv = toCsv([{ header: "Name", key: "n" }, { header: "Qty", key: "q" }], [{ q: 2, n: "pen" }, { n: "ink" }]);
    assert.equal(csv, "Name,Qty\r\npen,2\r\nink,\r\n");
});

test("toCsv: no rows gives just the header", () => {
    assert.equal(toCsv([{ header: "A", key: "a" }], []), "A\r\n");
});

test("sectionsToCsv: titled sections separated by a blank line", () => {
    const csv = sectionsToCsv([
        { title: "ONE", columns: [{ header: "A", key: "a" }], rows: [{ a: 1 }] },
        { title: "TWO", columns: [{ header: "B", key: "b" }], rows: [] }
    ]);
    assert.equal(csv, "ONE\r\nA\r\n1\r\n\r\nTWO\r\nB\r\n");
});

test("withBom adds the UTF-8 marker", () => {
    assert.equal(withBom("x"), "\uFEFFx");
});
