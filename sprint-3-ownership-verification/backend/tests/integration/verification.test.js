const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { pool, resetDatabase, startServer, shutdown } = require("../helpers/db");
const { png, textFile, postForm, getJson } = require("../helpers/http");

let server, base, foundId, lostId;
before(async () => { await resetDatabase(); ({ server, base } = await startServer()); });
after(() => shutdown(server));

const found = { itemName: "Blue umbrella", category: "Accessories", location: "Library", date: "2026-12-01", description: "Blue folding umbrella found on the bench", storedAt: "Security desk", verificationQuestion: "Where is the scratch mark?", contactName: "Finder", contactEmail: "finder@example.com" };
const claim = { detailType: "Unique mark or damage", answer: "On the left handle", claimantEmail: "owner@example.com" };

beforeEach(async () => {
    await pool.query("TRUNCATE item_private, claims, items RESTART IDENTITY CASCADE");
    foundId = (await postForm(base, "/api/lost-found/found", found)).body.data.id;
    lostId = (await postForm(base, "/api/lost-found/lost", { ...found, itemName: "Lost wallet", contactEmail: "l@example.com" })).body.data.id;
});

test("question: claimant gets the private question; unknown, lost and bad ids are refused", async () => {
    let r = await getJson(base, `/api/verification/found/${foundId}/question`);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.question, "Where is the scratch mark?");
    assert.equal(r.body.data.itemName, "Blue umbrella");
    assert.equal((await getJson(base, "/api/verification/found/999/question")).status, 404);
    assert.equal((await getJson(base, `/api/verification/found/${lostId}/question`)).status, 404);
    assert.equal((await getJson(base, "/api/verification/found/abc/question")).status, 400);
});

test("claim: valid claim saved in claims with the detail type and answer, status Pending", async () => {
    const r = await postForm(base, `/api/verification/found/${foundId}/claims`, claim, png());
    assert.equal(r.status, 201);
    assert.equal(r.body.data.status, "Pending");
    assert.ok(!("answer" in r.body.data));
    const { rows } = await pool.query("SELECT claimant, contact_email, claim_reason, proof_details, proof_image, status FROM claims WHERE id = $1", [r.body.data.id]);
    assert.equal(rows[0].contact_email, "owner@example.com");
    assert.equal(rows[0].claim_reason, "Unique mark or damage");
    assert.equal(rows[0].proof_details, "On the left handle");
    assert.match(rows[0].proof_image, /^\/uploads\//);
    assert.equal(rows[0].status, "Pending");
});

test("claim: each bad field -> 400", async () => {
    const cases = [[{ answer: "a" }, "answer"], [{ claimantEmail: "nope" }, "claimantEmail"], [{ detailType: "Bogus" }, "detailType"]];
    for (const [override, field] of cases) {
        const r = await postForm(base, `/api/verification/found/${foundId}/claims`, { ...claim, ...override });
        assert.equal(r.status, 400, field);
        assert.ok(r.body.errors[field], field);
    }
    const r = await postForm(base, `/api/verification/found/${foundId}/claims`, claim, textFile());
    assert.equal(r.status, 400);
    assert.ok(r.body.errors.image);
    const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM claims");
    assert.equal(rows[0].n, 0);
});

test("claim: the finder cannot claim their own item (any letter case)", async () => {
    const r = await postForm(base, `/api/verification/found/${foundId}/claims`, { ...claim, claimantEmail: "FINDER@example.com" });
    assert.equal(r.status, 400);
    assert.ok(r.body.errors.claimantEmail);
});

test("claim: unknown item 404, lost item 404", async () => {
    assert.equal((await postForm(base, "/api/verification/found/999/claims", claim)).status, 404);
    assert.equal((await postForm(base, `/api/verification/found/${lostId}/claims`, claim)).status, 404);
});

test("claim: same email cannot claim twice, a second person can", async () => {
    assert.equal((await postForm(base, `/api/verification/found/${foundId}/claims`, claim)).status, 201);
    assert.equal((await postForm(base, `/api/verification/found/${foundId}/claims`, claim)).status, 409);
    assert.equal((await postForm(base, `/api/verification/found/${foundId}/claims`, { ...claim, claimantEmail: "second@example.com" })).status, 201);
});

test("claim: after the team's admin page rejects a claim, the same person may try again", async () => {
    const first = await postForm(base, `/api/verification/found/${foundId}/claims`, claim);
    await pool.query("UPDATE claims SET status = 'Rejected' WHERE id = $1", [first.body.data.id]);
    assert.equal((await postForm(base, `/api/verification/found/${foundId}/claims`, claim)).status, 201);
});

test("claim: once the item is Claimed, question and new claims -> 409", async () => {
    await pool.query("UPDATE items SET status = 'Claimed' WHERE id = $1", [foundId]);
    assert.equal((await getJson(base, `/api/verification/found/${foundId}/question`)).status, 409);
    assert.equal((await postForm(base, `/api/verification/found/${foundId}/claims`, claim)).status, 409);
});

test("detail types endpoint", async () => {
    const r = await getJson(base, "/api/verification/detail-types");
    assert.equal(r.status, 200);
    assert.ok(r.body.data.includes("Contents inside"));
});
