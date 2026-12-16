// Validation rules for lost and found reports
const CATEGORIES = ['Bags', 'Electronics', 'Documents', 'Keys', 'Clothing', 'Wallets', 'Accessories', 'Other'];

const t = (v) => (typeof v === 'string' ? v.trim() : '');

function validateCommon(b) {
  const errors = {};
  if (t(b.itemName).length < 2) errors.itemName = 'Item name is required (min 2 characters)';
  if (!CATEGORIES.includes(t(b.category))) errors.category = 'Please choose a category';
  if (t(b.location).length < 2) errors.location = 'Location is required';
  if (!t(b.date) || isNaN(Date.parse(b.date))) errors.date = 'A valid date is required';
  else if (new Date(b.date) > new Date()) errors.date = 'Date cannot be in the future';
  if (t(b.description).length < 10) errors.description = 'Description must be at least 10 characters';
  if (t(b.contactName).length < 2) errors.contactName = 'Your name is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t(b.contactEmail))) errors.contactEmail = 'A valid email is required';
  if (t(b.contactPhone) && !/^[0-9+\-\s()]{7,15}$/.test(t(b.contactPhone))) errors.contactPhone = 'Phone number is invalid';
  return errors;
}

const validateLost = (b) => validateCommon(b);

// Found reports also record where the item is being kept (optional)
function validateFound(b) {
  const errors = validateCommon(b);
  if (t(b.storedAt).length > 100) errors.storedAt = 'Keep this under 100 characters';
  return errors;
}

module.exports = { CATEGORIES, validateLost, validateFound };
