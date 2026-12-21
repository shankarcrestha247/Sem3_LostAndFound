import { AppError } from "../utils/AppError.js";
import { parseFilters, parseItemBody, parseId } from "../utils/itemHelpers.js";
import {
  createItem,
  updateItem,
  deleteItem,
  findItemById,
  searchItems,
  getCategories,
} from "../models/itemModel.js";
import { removeUploadedImage } from "../middleware/uploadItemImage.js";

export async function listItems(req, res) {
  const filters = parseFilters(req.query);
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

export async function addItem(req, res) {
  const { error, data } = parseItemBody(req.body);
  if (error) {
    if (req.file) await removeUploadedImage(`/uploads/items/${req.file.filename}`);
    throw new AppError(error, 400);
  }
  const image = req.file ? `/uploads/items/${req.file.filename}` : null;
  let item;
  try {
    item = await createItem({ ...data, image });
  } catch (error) {
    await removeUploadedImage(image);
    throw error;
  }
  res.status(201).json({ message: "Item added successfully", item });
}

export async function editItem(req, res) {
  const id = parseId(req.params.id);
  const existing = await findItemById(id);
  if (!existing) {
    if (req.file) await removeUploadedImage(`/uploads/items/${req.file.filename}`);
    throw new AppError("Listing not found", 404);
  }
  const { error, data } = parseItemBody(req.body);
  if (error) {
    if (req.file) await removeUploadedImage(`/uploads/items/${req.file.filename}`);
    throw new AppError(error, 400);
  }
  const image = req.file ? `/uploads/items/${req.file.filename}` : undefined;
  const removeImage = req.body.removeImage === "true";
  let item;
  try {
    item = await updateItem(id, { ...data, image, removeImage });
  } catch (error) {
    if (req.file) await removeUploadedImage(image);
    throw error;
  }
  if (!item) {
    if (req.file) await removeUploadedImage(image);
    throw new AppError("Listing not found", 404);
  }
  if (existing.image && existing.image !== item.image) {
    await removeUploadedImage(existing.image);
  }
  res.json({ message: "Listing updated successfully", item });
}

export async function removeItem(req, res) {
  const id = parseId(req.params.id);
  const existing = await findItemById(id);
  if (!existing) throw new AppError("Listing not found", 404);
  const deleted = await deleteItem(id);
  if (!deleted) {
    throw new AppError("Listing not found", 404);
  }
  await removeUploadedImage(existing.image);
  res.json({ message: "Listing deleted successfully" });
}

export async function listCategories(req, res) {
  const categories = await getCategories();
  res.json({ categories });
}
