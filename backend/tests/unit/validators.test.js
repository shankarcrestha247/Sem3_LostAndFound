const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validateReport, validateClaim, passwordProblem, validateReset, validateForgot, isRealDate } = require("../../src/utils/validators");

const base = { itemName: "Handbag", category: "Bags", location: "Ratnapark", date: "2020-01-01", description: "Black leather handbag", contactName: "Pranik", contactEmail: "p@example.com" };

test("isRealDate", () => {
    assert.ok(isRealDate("2024-02-29"));
    assert.ok(!isRealDate("2025-02-29"));
    assert.ok(!isRealDate("2025-2-1"));
    assert.ok(!isRealDate("2025-13-01"), "month 13 must not crash");
    assert.ok(!isRealDate("2025-00-10"));
    assert.ok(!isRealDate("0000-00-00"));
    assert.ok(!isRealDate(20250101));
});

test("report: a complete lost report has no errors; found also needs a question", () => {
    assert.deepEqual(validateReport("lost", base), {});
    assert.ok(validateReport("found", base).verificationQuestion);
    assert.deepEqual(validateReport("found", { ...base, verificationQuestion: "Where is the mark?" }), {});
});

test("report: boundaries", () => {
    assert.ok(validateReport("lost", { ...base, itemName: "A" }).itemName);
    assert.ok(!validateReport("lost", { ...base, itemName: "Ab" }).itemName);
    assert.ok(validateReport("lost", { ...base, description: "123456789" }).description);
    assert.ok(!validateReport("lost", { ...base, description: "1234567890" }).description);
    assert.ok(validateReport("lost", { ...base, description: "x".repeat(2001) }).description);
    assert.ok(validateReport("lost", { ...base, date: "2999-01-01" }).date);
    assert.ok(validateReport("lost", { ...base, contactPhone: "12" }).contactPhone);
    assert.deepEqual(validateReport("lost", { ...base, contactPhone: "+977 9800000000" }), {});
});

test("report: non-string values from a malformed request do not crash", () => {
    const errors = validateReport("found", { itemName: ["x"], category: {}, date: 5, contactEmail: null });
    assert.ok(errors.itemName && errors.category && errors.date && errors.contactEmail);
});

test("claim", () => {
    const ok = { detailType: "Contents inside", answer: "A red wallet", claimantEmail: "a@b.co" };
    assert.deepEqual(validateClaim(ok), {});
    assert.ok(validateClaim({ ...ok, answer: "ab" }).answer);
    assert.ok(validateClaim({ ...ok, detailType: "x" }).detailType);
    assert.ok(validateClaim({ ...ok, claimantEmail: "a@b" }).claimantEmail);
});

test("password rules match the register page", () => {
    assert.equal(passwordProblem("Abcdef1!"), "");
    assert.match(passwordProblem(""), /required/);
    assert.match(passwordProblem("Ab1!"), /8 characters/);
    assert.match(passwordProblem("abcdefg1!"), /uppercase/);
    assert.match(passwordProblem("ABCDEFG1!"), /lowercase/);
    assert.match(passwordProblem("Abcdefgh!"), /number/);
    assert.match(passwordProblem("Abcdefgh1"), /special/);
    assert.match(passwordProblem("Aa1!" + "x".repeat(70)), /72/, "bcrypt only reads the first 72 characters");
});

test("forgot and reset validation", () => {
    assert.ok(validateForgot({ email: "nope" }).email);
    assert.deepEqual(validateForgot({ email: " a@b.co " }), {});
    assert.deepEqual(validateReset({ newPassword: "Abcdef1!", confirmPassword: "Abcdef1!" }), {});
    assert.ok(validateReset({ newPassword: "Abcdef1!", confirmPassword: "Abcdef1?" }).confirmPassword);
    assert.ok(validateReset({ newPassword: "Abcdef1!" }).confirmPassword);
    assert.ok(validateReset({ newPassword: 12345678, confirmPassword: 12345678 }).newPassword);
});
