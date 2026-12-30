import { AppError } from "../utils/AppError.js";
import { parseFilters, parseItemBody, parseId } from "../utils/itemHelpers.js";
import {
  createItem,
  updateItem,
  deleteItem,
  searchItems,
  findItemById,
  findItemDetails,
  getCategories,
} from "../models/itemModel.js";
import { removeUploadedImage } from "../middleware/uploadItemImage.js";

async function discardUpload(req) {
  if (req.file) await removeUploadedImage(`/uploads/items/${req.file.filename}`);
}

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
    await discardUpload(req);
    throw new AppError(error, 400);
  }
  try {
    const item = await createItem({
      ...data,
      status: "open",
      image: req.file ? `/uploads/items/${req.file.filename}` : null,
      reporterId: req.user.id,
      contactName: req.user.name,
      contactEmail: req.user.email,
    });
    res.status(201).json({ message: "Item added successfully", item });
  } catch (error) {
    await discardUpload(req);
    throw error;
  }
}

export async function editItem(req, res) {
  let id;
  try {
    id = parseId(req.params.id);
  } catch (error) {
    await discardUpload(req);
    throw error;
  }
  let current;
  try {
    current = await findItemById(id);
  } catch (error) {
    await discardUpload(req);
    throw error;
  }
  if (!current) {
    await discardUpload(req);
    throw new AppError("Listing not found", 404);
  }
  if (current.reporter_id !== req.user.id) {
    await discardUpload(req);
    throw new AppError("You can only edit your own reports", 403);
  }

  const { error, data } = parseItemBody({ ...req.body, status: current.status });
  if (error) {
    await discardUpload(req);
    throw new AppError(error, 400);
  }
  data.status = current.status;
  data.image = req.file
    ? `/uploads/items/${req.file.filename}`
    : req.body.removeImage === "true"
      ? null
      : current.image;

  let item;
  try {
    item = await updateItem(id, req.user.id, data);
  } catch (error) {
    await discardUpload(req);
    throw error;
  }
  if (!item) {
    await discardUpload(req);
    throw new AppError("Listing not found", 404);
  }
  if (current.image && current.image !== data.image) {
    try {
      await removeUploadedImage(current.image);
    } catch (error) {
      console.error("Could not remove replaced item image", error);
    }
  }
  res.json({ message: "Listing updated successfully", item });
}

export async function removeItem(req, res) {
  const id = parseId(req.params.id);
  const current = await findItemById(id);
  if (!current) throw new AppError("Listing not found", 404);
  if (current.reporter_id !== req.user.id) throw new AppError("You can only delete your own reports", 403);

  const deleted = await deleteItem(id, req.user.id);
  if (!deleted) {
    throw new AppError("Listing not found", 404);
  }
  if (deleted.image) {
    try {
      await removeUploadedImage(deleted.image);
    } catch (error) {
      console.error("Could not remove deleted item image", error);
    }
  }
  res.json({ message: "Listing deleted successfully" });
}

export async function listCategories(req, res) {
  const categories = await getCategories();
  res.json({ categories });
}
