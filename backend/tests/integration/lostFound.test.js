const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { pool, resetDatabase, startServer, shutdown } = require("../helpers/db");
const { png, textFile, postForm, getJson } = require("../helpers/http");

let server, base;
before(async () => { await resetDatabase(); ({ server, base } = await startServer()); });
after(() => shutdown(server));
beforeEach(() => pool.query("TRUNCATE item_private, claims, items RESTART IDENTITY CASCADE"));

const lost = { itemName: "Black handbag", category: "Bags", location: "Ratnapark", date: "2026-12-01", description: "Black leather handbag with two buckles", contactName: "Pranik", contactEmail: "p@example.com", contactPhone: "9800000000" };
const found = { ...lost, itemName: "Blue umbrella", category: "Accessories", description: "Blue folding umbrella found on the bench", storedAt: "Security desk", verificationQuestion: "Where is the scratch mark?", contactEmail: "finder@example.com" };

test("lost report: valid -> 201, saved in items as a Lost Item with a reference", async () => {
    const { status, body } = await postForm(base, "/api/lost-found/lost", lost);
    assert.equal(status, 201);
    assert.equal(body.success, true);
    assert.match(body.data.reference, /^LF-\d{5}$/);
    assert.equal(body.data.status, "Open");
    assert.equal(body.data.date, "2026-12-01");
    const { rows } = await pool.query("SELECT name, type, status FROM items WHERE id = $1", [body.data.id]);
    assert.deepEqual(rows[0], { name: "Black handbag", type: "Lost Item", status: "Open" });
});

test("lost report: each bad field -> 400 with a message for that field", async () => {
    const cases = [
        [{ itemName: "" }, "itemName"], [{ category: "Nope" }, "category"], [{ location: "" }, "location"],
        [{ date: "2999-01-01" }, "date"], [{ date: "2026-02-30" }, "date"], [{ description: "short" }, "description"],
        [{ contactName: "" }, "contactName"], [{ contactEmail: "bad" }, "contactEmail"], [{ contactPhone: "abc" }, "contactPhone"],
        [{ itemName: "x".repeat(151) }, "itemName"]
    ];
    for (const [override, field] of cases) {
        const { status, body } = await postForm(base, "/api/lost-found/lost", { ...lost, ...override });
        assert.equal(status, 400, field);
        assert.ok(body.errors[field], field);
    }
    const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM items");
    assert.equal(rows[0].n, 0, "nothing saved after failed submissions");
});

test("lost report: image upload accepted, non-image rejected", async () => {
    let r = await postForm(base, "/api/lost-found/lost", lost, png());
    assert.equal(r.status, 201);
    assert.match(r.body.data.image, /^\/uploads\/.+\.png$/);
    const img = await fetch(base + r.body.data.image);
    assert.equal(img.status, 200);

    r = await postForm(base, "/api/lost-found/lost", lost, textFile());
    assert.equal(r.status, 400);
    assert.ok(r.body.errors.image);
});

test("found report: needs the private question, keeps storedAt private", async () => {
    let r = await postForm(base, "/api/lost-found/found", { ...found, verificationQuestion: "" });
    assert.equal(r.status, 400);
    assert.ok(r.body.errors.verificationQuestion);
    r = await postForm(base, "/api/lost-found/found", { ...found, verificationQuestion: "x".repeat(151) });
    assert.equal(r.status, 400);
    r = await postForm(base, "/api/lost-found/found", { ...found, storedAt: "x".repeat(101) });
    assert.equal(r.status, 400);

    r = await postForm(base, "/api/lost-found/found", found);
    assert.equal(r.status, 201);
    assert.match(r.body.data.reference, /^FD-\d{5}$/);
    const { rows } = await pool.query("SELECT * FROM item_private WHERE item_id = $1", [r.body.data.id]);
    assert.equal(rows[0].verification_question, "Where is the scratch mark?");
    assert.equal(rows[0].stored_at, "Security desk");
    assert.equal(rows[0].reporter_email, "finder@example.com");
});

test("lists: lost and found are separate, newest first, and expose no private data", async () => {
    await postForm(base, "/api/lost-found/lost", { ...lost, date: "2026-11-01" });
    await postForm(base, "/api/lost-found/lost", { ...lost, itemName: "Newer bag", date: "2026-12-01" });
    await postForm(base, "/api/lost-found/found", found);

    const lostList = await getJson(base, "/api/lost-found/lost");
    assert.equal(lostList.body.data.length, 2);
    assert.equal(lostList.body.data[0].name, "Newer bag");
    assert.ok(lostList.body.data.every((i) => /^lost/i.test(i.type)));

    const foundList = await getJson(base, "/api/lost-found/found");
    assert.equal(foundList.body.data.length, 1);

    const text = JSON.stringify([lostList.body, foundList.body]);
    for (const secret of ["finder@example.com", "p@example.com", "9800000000", "scratch mark", "Security desk", "verification", "contact"]) {
        assert.ok(!text.toLowerCase().includes(secret.toLowerCase()), `public lists must not contain "${secret}"`);
    }
});

test("private details never appear in the items table the team's item APIs read (SELECT *)", async () => {
    await postForm(base, "/api/lost-found/found", found);
    const { rows } = await pool.query("SELECT * FROM items");
    assert.ok(!JSON.stringify(rows).includes("finder@example.com"));
    assert.ok(!JSON.stringify(rows).includes("scratch mark"));
});

test("categories endpoint", async () => {
    const { status, body } = await getJson(base, "/api/lost-found/categories");
    assert.equal(status, 200);
    assert.ok(body.data.includes("Bags"));
});
