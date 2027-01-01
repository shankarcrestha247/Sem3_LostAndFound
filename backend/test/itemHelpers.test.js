import assert from "node:assert/strict";
import test from "node:test";
import { buildWhere, isRealDate, isValidPhoneNumber, parseFilters, parseItemBody, parseClaimBody } from "../src/utils/itemHelpers.js";
import { validateClaim } from "../src/utils/validator.js";

test("validates real calendar dates", () => {
  assert.equal(isRealDate("2024-02-29"), true);
  assert.equal(isRealDate("2025-02-29"), false);
  assert.equal(isRealDate("2025-13-01"), false);
});

test("normalizes valid item data and rejects unsupported lifecycle states", () => {
  const parsed = parseItemBody({
    title: "Blue umbrella",
    description: "Found near the main entrance",
    category: "Accessories",
    type: "found",
    location: "Main entrance",
    date: "2026-12-01",
  });
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.data.status, "open");
  assert.equal(parsed.data.type, "found");

  const invalid = parseItemBody({
    title: "Blue umbrella",
    category: "Accessories",
    type: "found",
    status: "approved",
    location: "Main entrance",
    date: "2026-12-01",
  });
  assert.match(invalid.error, /Status must be/);
});

test("keeps search input parameterized and validates status filters", () => {
  const search = "'; DROP TABLE items; --";
  const filters = parseFilters({ search, lifecycleStatus: "pending" });
  const query = buildWhere(filters);
  assert.equal(query.whereClause.includes(search), false);
  assert.equal(query.values[0], `%${search}%`);
  assert.throws(() => parseFilters({ lifecycleStatus: "approved" }), /lifecycleStatus must be/);
});

test("requires a valid claimant phone number before accepting a claim", () => {
  const phone = "+977 9812345678";
  assert.equal(isValidPhoneNumber(phone), true);
  assert.equal(isValidPhoneNumber("+++++++"), false);
  assert.equal(isValidPhoneNumber("12345"), false);

  const claim = {
    detailType: "Unique mark or damage",
    answer: "A scratch on the left handle",
    claimantEmail: "owner@example.com",
    claimantPhone: phone,
  };
  assert.deepEqual(validateClaim(claim), {});
  assert.ok(validateClaim({ ...claim, claimantPhone: "12345" }).claimantPhone);
  assert.ok(parseClaimBody({ name: "Claimant", contact: claim.claimantEmail, proof: claim.answer }).error);
});
