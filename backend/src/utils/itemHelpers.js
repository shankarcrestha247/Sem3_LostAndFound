import { AppError } from "./AppError.js";

export const TYPES = ["lost", "found"];
export const STATUSES = ["open", "pending", "returned"];

export function isValidPhoneNumber(value) {
  if (typeof value !== "string") return false;
  const phone = value.trim();
  return /^[0-9+\-\s()]{7,15}$/.test(phone) && (phone.match(/\d/g) || []).length >= 7;
}

// Whitelist of allowed sort options (user input is NEVER put into SQL directly)
const SORTS = {
  newest: "items.item_date DESC, items.id DESC",
  oldest: "items.item_date ASC, items.id ASC",
  title: "items.title ASC, items.id ASC",
  title_desc: "items.title DESC, items.id DESC",
};

export function getOrderBy(sort) {
  return SORTS[sort];
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// true only for real dates written as YYYY-MM-DD (rejects 2026-02-31)
export function isRealDate(value) {
  if (typeof value !== "string" || !DATE_REGEX.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Turns the :id from the URL into a safe number
export function parseId(value) {
  if (typeof value !== "string" || !/^\d{1,9}$/.test(value)) {
    throw new AppError("Invalid item id", 400);
  }
  return Number(value);
}

function readText(query, key, max) {
  const value = query[key];
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string") {
    throw new AppError(`${key} must be a single value`, 400);
  }
  const text = value.trim();
  if (!text) return undefined;
  if (text.length > max) {
    throw new AppError(`${key} is too long (max ${max} characters)`, 400);
  }
  return text;
}

function readDate(query, key) {
  const value = readText(query, key, 10);
  if (value === undefined) return undefined;
  if (!isRealDate(value)) {
    throw new AppError(`${key} must be a real date like 2026-12-31`, 400);
  }
  return value;
}

function readInt(query, key, fallback, min, max) {
  const value = readText(query, key, 6);
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new AppError(`${key} must be a whole number from ${min} to ${max}`, 400);
  }
  return number;
}

export function parseFilters(query = {}) {
  let type = readText(query, "type", 10)?.toLowerCase();
  let lifecycleStatus = readText(query, "lifecycleStatus", 10)?.toLowerCase();

  const legacyStatus = readText(query, "status", 10)?.toLowerCase();
  if (legacyStatus) {
    if (TYPES.includes(legacyStatus)) type = type ?? legacyStatus;
    else if (STATUSES.includes(legacyStatus)) lifecycleStatus = lifecycleStatus ?? legacyStatus;
    else throw new AppError("status must be lost, found, open, pending or returned", 400);
  }

  const filters = {
    search: readText(query, "search", 100),
    category: readText(query, "category", 50),
    location: readText(query, "location", 100),
    type,
    lifecycleStatus,
    dateFrom: readDate(query, "dateFrom"),
    dateTo: readDate(query, "dateTo"),
    sort: (readText(query, "sort", 10) ?? "newest").toLowerCase(),
    page: readInt(query, "page", 1, 1, 100000),
    limit: readInt(query, "limit", 10, 1, 50),
  };

  if (filters.type && !TYPES.includes(filters.type)) {
    throw new AppError("type must be 'lost' or 'found'", 400);
  }
  if (filters.lifecycleStatus && !STATUSES.includes(filters.lifecycleStatus)) {
    throw new AppError("lifecycleStatus must be 'open', 'pending' or 'returned'", 400);
  }
  if (!Object.hasOwn(SORTS, filters.sort)) {
    throw new AppError("sort must be 'newest', 'oldest', 'title' or 'title_desc'", 400);
  }
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    throw new AppError("dateFrom cannot be after dateTo", 400);
  }
  return filters;
}

// Makes % and _ typed by the user behave like normal characters in searches
function escapeLike(text) {
  return text.replace(/[\\%_]/g, "\\$&");
}

// Builds the WHERE part of the SQL only from the filters the user actually gave
export function buildWhere(filters) {
  const conditions = [];
  const values = [];
  const add = (value) => {
    values.push(value);
    return `$${values.length}`;
  };

  if (filters.search) {
    const p = add(`%${escapeLike(filters.search)}%`);
    conditions.push(
      `(title ILIKE ${p} OR description ILIKE ${p} OR location ILIKE ${p})`,
    );
  }
  if (filters.category) {
    conditions.push(`LOWER(category) = ${add(filters.category.toLowerCase())}`);
  }
  if (filters.location) {
    conditions.push(`location ILIKE ${add(`%${escapeLike(filters.location)}%`)}`);
  }
  if (filters.type) {
    conditions.push(`type = ${add(filters.type)}`);
  }
  if (filters.lifecycleStatus) {
    conditions.push(`status = ${add(filters.lifecycleStatus)}`);
  }
  if (filters.dateFrom) {
    conditions.push(`item_date >= ${add(filters.dateFrom)}`);
  }
  if (filters.dateTo) {
    conditions.push(`item_date <= ${add(filters.dateTo)}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return { whereClause, values };
}

// Checks the body for adding OR editing an item.
export function parseItemBody(body = {}) {
  const { title, description, category, location, date } = body;
  let { type, status } = body;

  if (type === undefined && typeof status === "string" && TYPES.includes(status.trim().toLowerCase())) {
    type = status;
    status = undefined;
  }

  if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 150) {
    return { error: "Title must be 2 to 150 characters" };
  }
  if (typeof category !== "string" || category.trim().length < 2 || category.trim().length > 50) {
    return { error: "Category must be 2 to 50 characters" };
  }
  if (typeof location !== "string" || location.trim().length < 2 || location.trim().length > 150) {
    return { error: "Location must be 2 to 150 characters" };
  }
  if (!isRealDate(date)) {
    return { error: "Date must be a real date like 2026-12-31" };
  }
  if (description !== undefined && description !== null &&
      (typeof description !== "string" || description.length > 1000)) {
    return { error: "Description must be text up to 1000 characters" };
  }

  const cleanType = typeof type === "string" ? type.trim().toLowerCase() : "";
  if (!TYPES.includes(cleanType)) {
    return { error: "Type must be 'lost' or 'found'" };
  }

  let cleanStatus = "open";
  if (status !== undefined && status !== null) {
    cleanStatus = typeof status === "string" ? status.trim().toLowerCase() : "";
  }
  if (!STATUSES.includes(cleanStatus)) {
    return { error: "Status must be 'open', 'pending' or 'returned'" };
  }

  return {
    data: {
      title: title.trim(),
      description: (description ?? "").trim(),
      category: category.trim(),
      location: location.trim(),
      date,
      type: cleanType,
      status: cleanStatus,
    },
  };
}

// Checks the body when someone submits a claim
export function parseClaimBody(body = {}) {
  const { name, contact, proof, claimantPhone } = body;

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100) {
    return { error: "Name must be 2 to 100 characters" };
  }
  if (typeof contact !== "string" || contact.trim().length < 3 || contact.trim().length > 255) {
    return { error: "Contact must be 3 to 255 characters" };
  }
  if (typeof proof !== "string" || proof.trim().length < 5 || proof.trim().length > 1000) {
    return { error: "Proof must be 5 to 1000 characters" };
  }
  if (!isValidPhoneNumber(claimantPhone)) {
    return { error: "Enter a valid phone number" };
  }
  return { data: { name: name.trim(), contact: contact.trim(), proof: proof.trim(), claimantPhone: claimantPhone.trim() } };
}
