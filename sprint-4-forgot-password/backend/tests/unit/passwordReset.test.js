// Forgot-password flow against a temporary users file (no database needed)
const fs = require("fs");
const os = require("os");
const path = require("path");
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const bcrypt = require("bcryptjs");

process.env.DEV_RESET_LINK = "true";
process.env.APP_URL = "http://localhost:5000";
process.env.USERS_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "lf-pw-")), "users.json");

const routes = require("../../src/routes/passwordResetRoutes");
const { readUsers, writeUsers } = require("../../src/models/passwordResetModel");

let server, base;
const OLD = "OldPass1!", NEW = "NewPass2@";
const userOf = (email) => readUsers().find((u) => u.email === email);
const tokenOf = (link) => new URL(link).searchParams.get("token");
const post = async (route, body) => {
    const res = await fetch(base + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
};
const get = async (route) => { const res = await fetch(base + route); return { status: res.status, body: await res.json() }; };

before(async () => {
    const app = express();
    app.use(express.json());
    app.use("/api/auth", routes);
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    base = `http://localhost:${server.address().port}/api/auth`;
    // same shape as the login feature's users: { id, name, email, passwordHash (bcrypt), createdAt }
    writeUsers(["ana", "ben", "cy", "dee"].map((n, i) => ({ id: "U" + i, name: n, email: `${n}@example.com`, passwordHash: bcrypt.hashSync(OLD, 4), createdAt: "2026-01-01" })));
});
after(() => { server.close(); fs.rmSync(path.dirname(process.env.USERS_FILE), { recursive: true, force: true }); });

test("forgot: invalid email -> 400", async () => {
    const r = await post("/forgot-password", { email: "not-an-email" });
    assert.equal(r.status, 400);
    assert.ok(r.body.errors.email);
});

test("forgot: unknown and known emails get the same answer; only known ones get a link", async () => {
    const unknown = await post("/forgot-password", { email: "nobody@example.com" });
    assert.equal(unknown.status, 200);
    assert.ok(!("devResetLink" in unknown.body));
    const known = await post("/forgot-password", { email: "Ana@Example.com" });
    assert.equal(known.status, 200);
    assert.equal(known.body.message, unknown.body.message);
    assert.match(known.body.devResetLink, /^http:\/\/localhost:5000\/login\/forgot-password\.html\?token=[a-f0-9]{64}$/);
});

test("forgot: only a hash of the token is stored, and it expires within 15 minutes", async () => {
    const r = await post("/forgot-password", { email: "ben@example.com" });
    const token = tokenOf(r.body.devResetLink);
    const user = userOf("ben@example.com");
    assert.notEqual(user.resetTokenHash, token);
    assert.ok(!JSON.stringify(user).includes(token));
    assert.ok(user.resetExpires > Date.now() && user.resetExpires <= Date.now() + 15 * 60 * 1000 + 1000);
});

test("forgot: the users file keeps its other fields untouched", async () => {
    const before = userOf("dee@example.com");
    await post("/forgot-password", { email: "dee@example.com" });
    const after = userOf("dee@example.com");
    for (const key of ["id", "name", "email", "passwordHash", "createdAt"]) assert.equal(after[key], before[key], key);
});

test("check link: valid, unknown and malformed tokens", async () => {
    const token = tokenOf((await post("/forgot-password", { email: "ana@example.com" })).body.devResetLink);
    assert.equal((await get("/reset-password/" + token)).status, 200);
    assert.equal((await get("/reset-password/" + "a".repeat(64))).status, 400);
    assert.equal((await get("/reset-password/not-a-token")).status, 400);
});

test("reset: wrong token, mismatch, every weak-password rule, and reusing the old password", async () => {
    const token = tokenOf((await post("/forgot-password", { email: "ana@example.com" })).body.devResetLink);
    let r = await post("/reset-password", { token: "b".repeat(64), newPassword: NEW, confirmPassword: NEW });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /invalid or has expired/);

    r = await post("/reset-password", { token, newPassword: NEW, confirmPassword: "Different3#" });
    assert.equal(r.body.errors.confirmPassword, "Passwords do not match.");

    for (const [pw, re] of [["Sh0rt!", /8 characters/], ["alllower1!", /uppercase/], ["ALLUPPER1!", /lowercase/], ["NoDigits!!", /number/], ["NoSpecial12", /special/]]) {
        r = await post("/reset-password", { token, newPassword: pw, confirmPassword: pw });
        assert.equal(r.status, 400);
        assert.match(r.body.errors.newPassword, re);
    }

    r = await post("/reset-password", { token, newPassword: OLD, confirmPassword: OLD });
    assert.equal(r.status, 400);
    assert.match(r.body.errors.newPassword, /different/);
    assert.ok(bcrypt.compareSync(OLD, userOf("ana@example.com").passwordHash), "failed attempts change nothing");
});

test("reset: success stores a bcrypt hash the login can verify, and the link works only once", async () => {
    const token = tokenOf((await post("/forgot-password", { email: "cy@example.com" })).body.devResetLink);
    const r = await post("/reset-password", { token, newPassword: NEW, confirmPassword: NEW });
    assert.equal(r.status, 200);
    const user = userOf("cy@example.com");
    assert.ok(bcrypt.compareSync(NEW, user.passwordHash));
    assert.ok(!bcrypt.compareSync(OLD, user.passwordHash));
    assert.match(user.passwordHash, /^\$2[aby]\$/);
    assert.ok(!("resetTokenHash" in user) && !("resetExpires" in user));
    assert.ok(user.passwordChangedAt);
    assert.ok(!JSON.stringify(user).includes(NEW));
    assert.equal((await post("/reset-password", { token, newPassword: "Another3#x", confirmPassword: "Another3#x" })).status, 400);
});

test("reset: an expired link is refused", async () => {
    const token = tokenOf((await post("/forgot-password", { email: "ben@example.com" })).body.devResetLink);
    const users = readUsers();
    users.find((u) => u.email === "ben@example.com").resetExpires = Date.now() - 1000;
    writeUsers(users);
    assert.equal((await post("/reset-password", { token, newPassword: NEW, confirmPassword: NEW })).status, 400);
    assert.equal((await get("/reset-password/" + token)).status, 400);
});

test("forgot: a newer request cancels the older link", async () => {
    const first = tokenOf((await post("/forgot-password", { email: "dee@example.com" })).body.devResetLink);
    const second = tokenOf((await post("/forgot-password", { email: "dee@example.com" })).body.devResetLink);
    assert.equal((await post("/reset-password", { token: first, newPassword: NEW, confirmPassword: NEW })).status, 400);
    assert.equal((await post("/reset-password", { token: second, newPassword: NEW, confirmPassword: NEW })).status, 200);
});

test("forgot: the sixth request in a row is limited, per email", async () => {
    let last;
    for (let i = 0; i < 6; i++) last = await post("/forgot-password", { email: "spam@example.com" });
    assert.equal(last.status, 429);
    assert.equal((await post("/forgot-password", { email: "ben@example.com" })).status, 200);
});

test("a missing JSON body does not crash the server", async () => {
    const res = await fetch(base + "/forgot-password", { method: "POST" });
    assert.equal(res.status, 400);
    const res2 = await fetch(base + "/reset-password", { method: "POST" });
    assert.equal(res2.status, 400);
});
