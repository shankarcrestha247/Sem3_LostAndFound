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
  const claims = await getClaimsByItem(itemId);
  res.json({ claims });
}

export async function addClaim(req, res) {
  const itemId = parseId(req.params.id);
  const { error, data } = parseClaimBody(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const item = await findItemById(itemId);
  if (!item) {
    throw new AppError("Listing not found", 404);
  }
  if (item.type !== "found") {
    throw new AppError("Only found items can be claimed", 400);
  }
  if (item.status === "returned") {
    throw new AppError("This item has already been returned", 409);
  }

  const claim = await createClaim(itemId, data);
  res.status(201).json({ message: "Claim submitted successfully", claim });
}
