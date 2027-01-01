import { AppError } from "../utils/AppError.js";
import { parseClaimBody, parseId } from "../utils/itemHelpers.js";
import { findItemById } from "../models/itemModel.js";
import { getClaimsByItem, createClaim } from "../models/claimModel.js";

export async function listClaims(req, res) {
  const itemId = parseId(req.params.id);
  const item = await findItemById(itemId);
  if (!item) {
    throw new AppError("Listing not found", 404);
  }
  if (item.reporter_id !== req.user.id) {
    throw new AppError("Only the item reporter can view claims", 403);
  }
  const claims = await getClaimsByItem(itemId);
  res.json({ claims });
}

export async function addClaim(req, res) {
  const itemId = parseId(req.params.id);
  const item = await findItemById(itemId);
  if (!item) {
    throw new AppError("Listing not found", 404);
  }
  if (item.type !== "found") {
    throw new AppError("Only found items can be claimed", 400);
  }
  if (!item.reporter_id) {
    throw new AppError("This listing is not linked to an account and cannot accept claims.", 409);
  }
  if (item.status === "returned") {
    throw new AppError("This item has already been returned", 409);
  }
  if (item.reporter_id === req.user.id ||
      (item.contact_email && item.contact_email.toLowerCase() === req.user.email.toLowerCase())) {
    throw new AppError("You cannot claim an item you reported yourself", 400);
  }

  const { error, data } = parseClaimBody({
    name: req.user.name,
    contact: req.user.email,
    proof: req.body?.proof,
    claimantPhone: req.body?.claimantPhone,
  });
  if (error) {
    throw new AppError(error, 400);
  }

  const claim = await createClaim(itemId, data);
  res.status(201).json({ message: "Claim submitted successfully", claim });
}
