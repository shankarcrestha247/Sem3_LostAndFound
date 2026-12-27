import { AppError } from "../utils/AppError.js";
import { parseFilters, parseItemBody, parseId } from "../utils/itemHelpers.js";
import {
  createItem,
  updateItem,
  deleteItem,
  searchItems,
  findItemDetails,
  getCategories,
} from "../models/itemModel.js";

async function respondWithItems(res, filters) {
  const { items, total } = await searchItems(filters);

  res.json({
    items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  });
}

export async function listItems(req, res) {
  await respondWithItems(res, parseFilters(req.query));
}

export async function listFoundItems(req, res) {
  await respondWithItems(res, parseFilters({ ...req.query, type: "found" }));
}

export async function getItem(req, res) {
  const id = parseId(req.params.id);
  const item = await findItemDetails(id);
  if (!item) {
    throw new AppError("Listing not found", 404);
  }
  res.json({ item });
}

export async function addItem(req, res) {
  const { error, data } = parseItemBody(req.body);
  if (error) {
    throw new AppError(error, 400);
  }
  const item = await createItem(data);
  res.status(201).json({ message: "Item added successfully", item });
}

export async function editItem(req, res) {
  const id = parseId(req.params.id);
  const { error, data } = parseItemBody(req.body);
  if (error) {
    throw new AppError(error, 400);
  }
  const item = await updateItem(id, data);
  if (!item) {
    throw new AppError("Listing not found", 404);
  }
  res.json({ message: "Listing updated successfully", item });
}

export async function removeItem(req, res) {
  const id = parseId(req.params.id);
  const deleted = await deleteItem(id);
  if (!deleted) {
    throw new AppError("Listing not found", 404);
  }
  res.json({ message: "Listing deleted successfully" });
}

export async function listCategories(req, res) {
  const categories = await getCategories();
  res.json({ categories });
}
