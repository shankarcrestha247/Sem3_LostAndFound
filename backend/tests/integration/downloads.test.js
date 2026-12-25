const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { pool, resetDatabase, startServer, shutdown } = require("../helpers/db");
const { postForm, getJson } = require("../helpers/http");

let server, base;

const insertItem = (name, type, date, status = "Open", extra = {}) =>
    pool.query(
        `INSERT INTO items (name, category, location, date, status, description, image, type)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [name, extra.category || "Bags", extra.location || "Ratnapark", date, status, extra.description || "A description", extra.image || null, type]
    ).then((r) => r.rows[0].id);

const insertClaim = (itemId, claimant, date, status = "Pending") =>
    pool.query(
        `INSERT INTO claims (item_id, claimant, contact_email, claim_reason, proof_details, claim_date, status)
         VALUES ($1, $2, 'secret@example.com', 'secret reason', 'secret proof', $3, $4)`,
        [itemId, claimant, date, status]
    );

before(async () => {
    await resetDatabase();
    ({ server, base } = await startServer());

    await insertItem("Black purse", "Lost Item", "2025-01-05", "Open");
    await insertItem("Red scarf", "Lost Item", "2025-01-15", "Claimed");
    await insertItem("Keys, with \"tag\"", "Lost Item", "2025-02-01", "Returned", { description: "Line one\nLine two" });
    await insertItem("=HYPERLINK(\"http://x\")", "Lost Item", "2025-03-01", "Open");
    const f1 = await insertItem("Blue umbrella", "Found Item", "2025-01-10", "Open");
    const f2 = await insertItem("Laptop bag", "Found Item", "2025-01-20", "Claimed");
    await insertClaim(f1, "ana@example.com", "2025-01-12", "Pending");
    await insertClaim(f2, "ben@example.com", "2025-01-22", "Approved");
    await insertClaim(f2, "cy@example.com", "2025-02-02", "Rejected");
});
after(() => shutdown(server));

// downloads a report and returns its parts
async function download(query) {
    const res = await fetch(`${base}/api/downloads/generate?${new URLSearchParams(query)}`);
    const bytes = Buffer.from(await res.arrayBuffer()); // raw bytes: fetch().text() would hide the BOM
    const text = bytes.toString("utf8");
    return { res, bytes, text, lines: text.replace(/^\uFEFF/, "").trim().split("\r\n") };
}

test("types: the four reports with their statuses", async () => {
    const { body } = await getJson(base, "/api/downloads/types");
    assert.deepEqual(body.data.map((t) => t.type), ["lost", "found", "claims", "system"]);
    assert.deepEqual(body.data.find((t) => t.type === "claims").statuses, ["Pending", "Approved", "Rejected"]);
});

test("generate: bad requests -> 400 with field errors, and nothing is logged", async () => {
    const bad = [
        [{}, "type"], [{ type: "nope" }, "type"],
        [{ type: "lost", startDate: "2025-13-01" }, "startDate"], [{ type: "lost", endDate: "yesterday" }, "endDate"],
        [{ type: "lost", startDate: "2025-02-01", endDate: "2025-01-01" }, "endDate"],
        [{ type: "lost", status: "Pending" }, "status"], [{ type: "claims", status: "Open" }, "status"],
        [{ type: "system", status: "Open" }, "status"]
    ];
    for (const [query, field] of bad) {
        const res = await fetch(`${base}/api/downloads/generate?${new URLSearchParams(query)}`);
        const body = await res.json();
        assert.equal(res.status, 400, JSON.stringify(query));
        assert.ok(body.errors[field], `${field} for ${JSON.stringify(query)}`);
    }
    const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM report_downloads");
    assert.equal(rows[0].n, 0);
});

test("lost report: CSV file with BOM, header, only lost items, newest first", async () => {
    const { res, bytes, text, lines } = await download({ type: "lost" });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /text\/csv/);
    assert.match(res.headers.get("content-disposition"), /^attachment; filename="lost-items-report_\d{4}-\d{2}-\d{2}\.csv"$/);
    assert.equal(res.headers.get("x-row-count"), "4");
    assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], "starts with a UTF-8 BOM so Excel reads it correctly");
    assert.equal(lines[0], "ID,Item Name,Category,Location,Date,Status,Description,Image,Reported On");
    assert.ok(lines[1].includes("2025-03-01") && lines[lines.length - 1].includes("Black purse"));
    assert.ok(!text.includes("Blue umbrella"), "found items are not in the lost report");
});

test("found report: only found items", async () => {
    const { res, text } = await download({ type: "found" });
    assert.equal(res.headers.get("x-row-count"), "2");
    assert.ok(text.includes("Blue umbrella") && text.includes("Laptop bag") && !text.includes("Black purse"));
});

test("date range is inclusive and status filter works (alone and together)", async () => {
    let r = await download({ type: "lost", startDate: "2025-01-15", endDate: "2025-02-01" });
    assert.equal(r.res.headers.get("x-row-count"), "2");
    assert.ok(r.text.includes("Red scarf") && r.text.includes("Keys"));
    assert.match(r.res.headers.get("content-disposition"), /_2025-01-15_to_2025-02-01_/);

    r = await download({ type: "lost", startDate: "2025-02-01" });
    assert.equal(r.res.headers.get("x-row-count"), "2");

    r = await download({ type: "lost", endDate: "2025-01-05" });
    assert.equal(r.res.headers.get("x-row-count"), "1");

    r = await download({ type: "lost", status: "Open" });
    assert.equal(r.res.headers.get("x-row-count"), "2");

    r = await download({ type: "lost", status: "Open", startDate: "2025-02-01" });
    assert.equal(r.res.headers.get("x-row-count"), "1");
    assert.ok(r.text.includes("HYPERLINK"));

    r = await download({ type: "lost", status: "Open", startDate: "2030-01-01" });
    assert.equal(r.res.status, 200);
    assert.equal(r.res.headers.get("x-row-count"), "0");
    assert.equal(r.lines.length, 1, "header row only when nothing matches");
});

test("CSV escaping: commas, quotes, line breaks, and formula-looking text", async () => {
    const { text } = await download({ type: "lost" });
    assert.ok(text.includes('"Keys, with ""tag"""'), "comma and quotes escaped");
    assert.ok(text.includes('"Line one\nLine two"'), "line break kept inside quotes");
    assert.ok(text.includes("\"'=HYPERLINK(\"\"http://x\"\")\""), "a leading = is neutralised so Excel cannot run it");
});

test("claims report: joined with the item, status filter, and no private claim details", async () => {
    let r = await download({ type: "claims" });
    assert.equal(r.lines[0], "Claim ID,Item ID,Item Name,Category,Claimant,Claim Date,Status");
    assert.equal(r.res.headers.get("x-row-count"), "3");
    assert.ok(r.text.includes("Laptop bag") && r.text.includes("Blue umbrella"));
    assert.ok(!r.text.includes("secret"), "no email, reason or proof in the report");

    r = await download({ type: "claims", status: "Approved" });
    assert.equal(r.res.headers.get("x-row-count"), "1");
    assert.ok(r.text.includes("ben@example.com"));

    r = await download({ type: "claims", startDate: "2025-02-01" });
    assert.equal(r.res.headers.get("x-row-count"), "1");
});

test("system report: summary, items and claims sections", async () => {
    const { text, res } = await download({ type: "system" });
    assert.ok(text.includes("SUMMARY") && text.includes("ITEMS") && text.includes("CLAIMS"));
    for (const row of ["Total items,6", "Lost items,4", "Found items,2", "Open items,3", "Claimed items,2", "Returned items,1",
        "Total claims,3", "Pending claims,1", "Approved claims,1", "Rejected claims,1"]) {
        assert.ok(text.includes(row), row);
    }
    assert.equal(res.headers.get("x-row-count"), "9");

    const ranged = await download({ type: "system", startDate: "2025-01-01", endDate: "2025-01-31" });
    assert.ok(ranged.text.includes("Total items,4") && ranged.text.includes("Total claims,2"));
});

test("reports never contain contact details or the private verification question", async () => {
    await postForm(base, "/api/lost-found/found", {
        itemName: "Private test item", category: "Keys", location: "Gate", date: "2025-03-10",
        description: "Item reported through the real form", contactName: "Reporter", contactEmail: "reporter.private@example.com",
        contactPhone: "9811111111", storedAt: "Hidden shelf", verificationQuestion: "What colour is the keyring?"
    });
    for (const type of ["found", "system"]) {
        const { text } = await download({ type });
        assert.ok(text.includes("Private test item"));
        for (const secret of ["reporter.private", "9811111111", "Hidden shelf", "keyring"]) {
            assert.ok(!text.includes(secret), `${type} report must not contain "${secret}"`);
        }
    }
});

test("recent downloads: every generate is logged with its filters, newest first", async () => {
    await pool.query("TRUNCATE report_downloads RESTART IDENTITY");
    await download({ type: "lost", startDate: "2025-01-01", endDate: "2025-01-31", status: "Open" });
    await download({ type: "claims" });

    const { body } = await getJson(base, "/api/downloads/recent");
    assert.equal(body.data.length, 2);
    assert.equal(body.data[0].type, "claims");
    assert.equal(body.data[0].typeLabel, "Claims");
    assert.equal(body.data[0].name, "Claims Report");
    assert.equal(body.data[0].startDate, null);
    assert.equal(body.data[1].startDate, "2025-01-01");
    assert.equal(body.data[1].endDate, "2025-01-31");
    assert.equal(body.data[1].status, "Open");
    assert.equal(body.data[1].rowCount, 1);
    assert.ok(!Number.isNaN(Date.parse(body.data[1].generatedAt)));

    assert.equal((await getJson(base, "/api/downloads/recent?limit=1")).body.data.length, 1);
    for (const bad of ["0", "51", "abc", "1.5"]) {
        assert.equal((await getJson(base, `/api/downloads/recent?limit=${bad}`)).status, 400, bad);
    }
});

test("recent file: builds the same report again, is not logged twice, and refuses bad ids", async () => {
    await pool.query("TRUNCATE report_downloads RESTART IDENTITY");
    const first = await download({ type: "lost", status: "Open" });
    const { body } = await getJson(base, "/api/downloads/recent");

    const res = await fetch(`${base}/api/downloads/recent/${body.data[0].id}/file`);
    assert.equal(res.status, 200);
    assert.equal(Buffer.from(await res.arrayBuffer()).toString("utf8"), first.text);
    assert.equal((await getJson(base, "/api/downloads/recent")).body.data.length, 1, "no new log row");

    assert.equal((await fetch(`${base}/api/downloads/recent/9999/file`)).status, 404);
    assert.equal((await fetch(`${base}/api/downloads/recent/abc/file`)).status, 400);
});
