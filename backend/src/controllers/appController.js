import crypto from "node:crypto";
import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { isValidPhoneNumber } from "../utils/itemHelpers.js";
import { removeUploadedImage } from "../middleware/uploadItemImage.js";
import {
  CATEGORIES,
  DETAIL_TYPES,
  validateLost,
  validateFound,
  validateClaim
} from "../utils/validator.js";

const statusFromDb = (status) => ({ open: "Open", pending: "Pending", returned: "Claimed" }[status] || "Open");

function parseId(value) {
  if (!/^\d{1,9}$/.test(String(value))) throw new AppError("Invalid item id", 400);
  return Number(value);
}

function mapReport(row) {
  return {
    id: String(row.id),
    type: row.type,
    status: statusFromDb(row.status),
    itemName: row.title,
    category: row.category,
    location: row.location,
    date: row.date || row.item_date?.toISOString?.().slice(0, 10) || String(row.item_date || "").slice(0, 10),
    description: row.description || "",
    contactName: row.contact_name || "",
    contactEmail: row.contact_email || "",
    contactPhone: row.contact_phone || "",
    storedAt: row.stored_at || "",
    verificationQuestion: row.verification_question || "",
    image: row.image || null,
    createdAt: row.created_at,
  };
}

function publicView(report) {
  const { verificationQuestion, contactName, contactEmail, contactPhone, ...visible } = report;
  return visible;
}

async function removeFile(req) {
  if (req.file) await removeUploadedImage(`/uploads/items/${req.file.filename}`).catch(() => {});
}

async function list(req, res, forcedType) {
  const type = forcedType || req.query.type;
  if (type && !["lost", "found"].includes(type)) throw new AppError("type must be lost or found", 400);
  const values = [];
  const where = [];
  const add = (value) => { values.push(value); return `$${values.length}`; };
  if (type) where.push(`type = ${add(type)}`);
  if (req.query.category) where.push(`LOWER(category) = LOWER(${add(String(req.query.category))})`);
  if (req.query.q) {
    const search = add(`%${String(req.query.q).trim()}%`);
    where.push(`(title ILIKE ${search} OR description ILIKE ${search} OR location ILIKE ${search})`);
  }
  const result = await pool.query(
    `SELECT *, to_char(item_date, 'YYYY-MM-DD') AS date FROM items
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY created_at DESC, id DESC`,
    values,
  );
  res.json(result.rows.map((row) => publicView(mapReport(row))));
}

export function listCategories(req, res) {
  res.json(CATEGORIES);
}

export function listDetailTypes(req, res) {
  res.json(DETAIL_TYPES);
}

export function listReports(req, res) {
  return list(req, res);
}

export function listFound(req, res) {
  return list(req, res, "found");
}

export async function createReport(req, res, type) {
  const validator = type === "found" ? validateFound : validateLost;
  const errors = validator(req.body || {});
  if (Object.keys(errors).length) {
    await removeFile(req);
    return res.status(400).json({ success: false, errors });
  }
  const body = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO items
       (title, description, category, type, status, location, item_date, image, reporter_id,
        contact_name, contact_email, contact_phone, stored_at, verification_question)
       VALUES ($1, $2, $3, $4, 'open', $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *, to_char(item_date, 'YYYY-MM-DD') AS date`,
      [
        body.itemName.trim(), body.description.trim(), body.category.trim(), type,
        body.location.trim(), body.date, req.file ? `/uploads/items/${req.file.filename}` : null,
        req.user.id, req.user.name, req.user.email, (body.contactPhone || "").trim(),
        type === "found" ? (body.storedAt || "").trim() : "",
        type === "found" ? body.verificationQuestion.trim() : null,
      ],
    );
    res.status(201).json({ success: true, report: mapReport(result.rows[0]) });
  } catch (error) {
    await removeFile(req);
    throw error;
  }
}

export function createLostReport(req, res) {
  return createReport(req, res, "lost");
}

export function createFoundReport(req, res) {
  return createReport(req, res, "found");
}

export async function submitFinderReport(req, res) {
  const itemId = parseId(req.params.id);
  const locationFound = String(req.body?.locationFound || "").trim();
  const details = String(req.body?.details || "").trim();
  if (locationFound.length < 2 || locationFound.length > 150 || details.length < 10 || details.length > 2000) {
    await removeFile(req);
    throw new AppError("Enter where you found the item and at least 10 characters of identifying details.", 400);
  }
  const claimantPhone = String(req.body?.claimantPhone || "").trim();
  if (!isValidPhoneNumber(claimantPhone)) {
    await removeFile(req);
    throw new AppError("Enter a valid phone number.", 400);
  }

  const client = await pool.connect();
  const image = req.file ? `/uploads/items/${req.file.filename}` : null;
  try {
    await client.query("BEGIN");
    const itemResult = await client.query(
      "SELECT id, type, status, reporter_id, contact_email FROM items WHERE id = $1 FOR UPDATE",
      [itemId],
    );
    const item = itemResult.rows[0];
    if (!item || item.type !== "lost") throw new AppError("Lost item not found", 404);
    if (!item.reporter_id) throw new AppError("This report is not linked to an account and cannot be reviewed.", 409);
    if (item.reporter_id === req.user.id || item.contact_email.toLowerCase() === req.user.email.toLowerCase()) {
      throw new AppError("You cannot report finding an item you reported yourself.", 403);
    }
    if (item.status !== "open") throw new AppError("This item already has a report under review.", 409);

    const proof = `Found at: ${locationFound}\n\nDetails: ${details}`;
    const result = await client.query(
      `INSERT INTO claims (item_id, name, contact, proof, status, claimant_email, claimant_phone, detail_type, answer, image)
       VALUES ($1, $2, $3, $4, 'pending', $5, $6, 'Finder report', $4, $7)
       RETURNING id, status`,
      [itemId, req.user.name, req.user.email, proof, req.user.email, claimantPhone, image],
    );
    await client.query("UPDATE items SET status = 'pending', updated_at = NOW() WHERE id = $1", [itemId]);
    await client.query("COMMIT");
    res.status(201).json({
      success: true,
      message: "Your report was sent to the person who listed this item.",
      claim: { id: String(result.rows[0].id), itemId: String(itemId), status: "Pending" },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    if (image) await removeUploadedImage(image).catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function getReport(req, res) {
  const id = parseId(req.params.id);
  const result = await pool.query(
    "SELECT *, to_char(item_date, 'YYYY-MM-DD') AS date FROM items WHERE id = $1",
    [id],
  );
  if (!result.rows[0]) throw new AppError("Report not found", 404);
  res.json(publicView(mapReport(result.rows[0])));
}

export async function getMyReports(req, res) {
  const result = await pool.query(
    `SELECT *, to_char(item_date, 'YYYY-MM-DD') AS date FROM items
     WHERE reporter_id = $1 ORDER BY created_at DESC, id DESC`,
    [req.user.id],
  );
  res.json(result.rows.map((row) => publicView(mapReport(row))));
}

async function claimsVisibleToUser(user) {
  const result = await pool.query(
    `SELECT c.id, c.item_id, c.name, c.contact, c.proof, c.status, c.claimant_email, c.claimant_phone,
            c.detail_type, c.answer, c.image, c.created_at,
            i.title AS item_name, i.type AS item_type, i.reporter_id
     FROM claims c JOIN items i ON i.id = c.item_id
     WHERE i.reporter_id = $1 OR LOWER(c.claimant_email) = LOWER($2)
     ORDER BY c.created_at DESC, c.id DESC`,
    [user.id, user.email],
  );
  return result.rows;
}

export async function getMyClaims(req, res) {
  const rows = await claimsVisibleToUser(req.user);
  res.json(rows.map((claim) => {
    const direction = claim.reporter_id === req.user.id ? "received" : "submitted";
    return {
      id: String(claim.id),
      itemId: String(claim.item_id),
      itemName: claim.item_name,
      itemType: claim.item_type,
      direction,
      name: claim.name,
      detailType: claim.detail_type || "Other",
      answer: claim.answer || claim.proof,
      image: claim.image || null,
      status: claim.status[0].toUpperCase() + claim.status.slice(1),
      createdAt: claim.created_at,
      ...(direction === "received" && claim.status === "verified"
        ? { email: claim.claimant_email || claim.contact, phone: claim.claimant_phone || "" }
        : {}),
    };
  }));
}

export async function getMyNotifications(req, res) {
  const rows = await claimsVisibleToUser(req.user);
  const notifications = rows.flatMap((claim) => {
    const ownerView = claim.reporter_id === req.user.id;
    const status = claim.status === "approved"
      ? "Pending"
      : claim.status[0].toUpperCase() + claim.status.slice(1);
    const itemName = claim.item_name;
    const notification = ownerView
      ? {
          id: `claim-${claim.id}-received-${claim.status}`,
          group: "claims",
          itemId: String(claim.item_id),
          title: claim.status === "pending" ? "A claim needs your review"
            : claim.status === "approved" ? "Claim approved; admin review pending"
              : claim.status === "verified" ? "Claim verified; item claimed"
                : `Claim ${claim.status}`,
          message: claim.status === "pending"
            ? `${claim.name} submitted details about ${itemName}. Review the claim in My Claims.`
            : claim.status === "approved"
              ? `You approved ${claim.name}'s claim for ${itemName}. Contact details will be available in My Claims after an admin verifies the claim.`
              : claim.status === "verified"
                ? `An admin verified the claim for ${itemName}; the item is now marked Claimed. Contact details are available in My Claims.`
                : `The claim for ${itemName} was ${claim.status}.`,
        }
      : {
          id: `claim-${claim.id}-submitted-${claim.status}`,
          group: "claims",
          itemId: String(claim.item_id),
          title: claim.status === "pending" ? "Your claim is being reviewed"
            : claim.status === "approved" ? "Reporter approved; admin review pending"
              : claim.status === "verified" ? "Claim verified; item claimed"
                : `Your claim was ${claim.status}`,
          message: claim.status === "pending"
            ? `Your report about ${itemName} is waiting for the item reporter to review.`
            : claim.status === "approved"
              ? `The item reporter approved your claim for ${itemName}. An admin must verify it before the item is marked Claimed.`
              : claim.status === "verified"
                ? `An admin verified your claim for ${itemName}; the item is now marked Claimed.`
                : `The item reporter or admin ${claim.status} your claim for ${itemName}.`,
        };
    return [{ ...notification, status, createdAt: claim.created_at }];
  });
  res.json(notifications);
}

export async function getVerification(req, res) {
  const id = parseId(req.params.id);
  const result = await pool.query(
    `SELECT i.id, i.title, i.status, i.verification_question,
            EXISTS (SELECT 1 FROM claims c WHERE c.item_id = i.id AND c.status = 'approved') AS awaiting_verification
     FROM items i WHERE i.id = $1 AND i.type = 'found'`,
    [id],
  );
  const item = result.rows[0];
  if (!item) throw new AppError("Found item not found", 404);
  if (item.status === "returned") throw new AppError("This item has already been claimed", 409);
  if (item.awaiting_verification) throw new AppError("This item is awaiting admin verification", 409);
  res.json({ id: String(item.id), itemName: item.title, question: item.verification_question || "Describe a unique detail of this item" });
}

export async function createOwnershipClaim(req, res) {
  const itemId = parseId(req.params.id);
  const itemResult = await pool.query(
    "SELECT id, type, status, reporter_id, contact_email FROM items WHERE id = $1",
    [itemId],
  );
  const item = itemResult.rows[0];
  if (!item || item.type !== "found") throw new AppError("Found item not found", 404);
  if (!item.reporter_id) {
    await removeFile(req);
    throw new AppError("This listing is not linked to an account and cannot accept claims.", 409);
  }
  const body = req.body || {};
  const input = { ...body, claimantEmail: req.user.email };
  const errors = validateClaim(input);
  if (item.reporter_id === req.user.id || item.contact_email.toLowerCase() === req.user.email.toLowerCase()) {
    errors.claimantEmail = "You cannot claim an item you reported yourself";
  }
  if (Object.keys(errors).length) {
    await removeFile(req);
    return res.status(400).json({ success: false, errors });
  }
  if (item.status === "returned") {
    await removeFile(req);
    throw new AppError("This item has already been claimed", 409);
  }

  const answer = String(body.answer || "").trim();
  const detailType = String(body.detailType || "").trim();
  const image = req.file ? `/uploads/items/${req.file.filename}` : null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query("SELECT status FROM items WHERE id = $1 FOR UPDATE", [itemId]);
    if (!locked.rows[0]) throw new AppError("Found item not found", 404);
    if (locked.rows[0].status === "returned") throw new AppError("This item has already been claimed", 409);
    const awaitingVerification = await client.query(
      "SELECT 1 FROM claims WHERE item_id = $1 AND status = 'approved' LIMIT 1",
      [itemId],
    );
    if (awaitingVerification.rowCount) throw new AppError("This item is awaiting admin verification", 409);
    const existing = await client.query(
      "SELECT 1 FROM claims WHERE item_id = $1 AND LOWER(claimant_email) = LOWER($2) AND status NOT IN ('declined', 'rejected')",
      [itemId, req.user.email],
    );
    if (existing.rowCount) throw new AppError("You have already submitted a claim for this item", 409);
    const result = await client.query(
      `INSERT INTO claims (item_id, name, contact, proof, status, claimant_email, claimant_phone, detail_type, answer, image)
       VALUES ($1, $2, $3, $4, 'pending', $5, $6, $7, $8, $9) RETURNING id`,
      [itemId, req.user.name, req.user.email, answer, req.user.email, String(body.claimantPhone).trim(), detailType, answer, image],
    );
    await client.query("UPDATE items SET status = 'pending', updated_at = NOW() WHERE id = $1", [itemId]);
    await client.query("COMMIT");
    res.status(201).json({ success: true, claim: { id: String(result.rows[0].id), itemId: String(itemId), status: "Pending" } });
  } catch (error) {
    await client.query("ROLLBACK");
    if (req.file) await removeUploadedImage(image).catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function listOwnershipClaims(req, res) {
  const itemId = parseId(req.params.id);
  const itemResult = await pool.query(
    "SELECT id, type, reporter_id, verification_question FROM items WHERE id = $1",
    [itemId],
  );
  const item = itemResult.rows[0];
  if (!item) throw new AppError("Item not found", 404);
  if (item.reporter_id !== req.user.id) throw new AppError("Only the item reporter can view claims", 403);
  const result = await pool.query("SELECT * FROM claims WHERE item_id = $1 ORDER BY created_at ASC", [itemId]);
  res.json(result.rows.map((claim) => ({
    id: String(claim.id), itemId: String(claim.item_id), itemType: item.type, question: item.verification_question,
    detailType: claim.detail_type || "Other", answer: claim.answer || claim.proof,
    image: claim.image || null, status: claim.status[0].toUpperCase() + claim.status.slice(1),
    createdAt: claim.created_at,
    ...(claim.status === "verified"
      ? { claimantEmail: claim.claimant_email || claim.contact, claimantPhone: claim.claimant_phone || "" }
      : {}),
  })));
}

export async function decideClaim(req, res) {
  const claimId = parseId(req.params.id);
  const decision = req.body?.decision;
  if (!["approve", "decline"].includes(decision)) throw new AppError('decision must be "approve" or "decline"', 400);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT c.*, i.reporter_id, i.status AS item_status
       FROM claims c JOIN items i ON i.id = c.item_id WHERE c.id = $1 FOR UPDATE OF c, i`,
      [claimId],
    );
    const claim = result.rows[0];
    if (!claim) throw new AppError("Claim not found", 404);
    if (claim.reporter_id !== req.user.id) throw new AppError("Only the finder can decide on claims", 403);
    if (claim.status !== "pending") throw new AppError("This claim has already been decided", 409);
    if (claim.item_status === "returned") throw new AppError("This item has already been claimed", 409);

    const claimStatus = decision === "approve" ? "approved" : "declined";
    await client.query("UPDATE claims SET status = $1 WHERE id = $2", [claimStatus, claimId]);
    let itemStatus;
    if (decision === "approve") {
      await client.query("UPDATE claims SET status = 'declined' WHERE item_id = $1 AND id <> $2 AND status = 'pending'", [claim.item_id, claimId]);
      itemStatus = "Pending";
    } else {
      const remaining = await client.query("SELECT 1 FROM claims WHERE item_id = $1 AND status IN ('pending', 'approved')", [claim.item_id]);
      itemStatus = remaining.rowCount ? "Pending" : "Open";
      if (!remaining.rowCount) await client.query("UPDATE items SET status = 'open', updated_at = NOW() WHERE id = $1", [claim.item_id]);
    }
    await client.query("COMMIT");
    res.json({
      success: true,
      claim: {
        id: String(claim.id),
        status: claimStatus[0].toUpperCase() + claimStatus.slice(1),
      },
      itemStatus,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
