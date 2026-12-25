// Validation rules for lost/found reports and ownership claims
const CATEGORIES = ['Bags', 'Electronics', 'Documents', 'Keys', 'Clothing', 'Wallets', 'Accessories', 'Other'];
const DETAIL_TYPES = ['Unique mark or damage', 'Contents inside', 'Serial number or ID', 'Other'];

const t = (v) => (typeof v === 'string' ? v.trim() : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCommon(b) {
  const errors = {};
  if (t(b.itemName).length < 2) errors.itemName = 'Item name is required (min 2 characters)';
  if (!CATEGORIES.includes(t(b.category))) errors.category = 'Please choose a category';
  if (t(b.location).length < 2) errors.location = 'Location is required';
  if (!t(b.date) || isNaN(Date.parse(b.date))) errors.date = 'A valid date is required';
  else if (new Date(b.date) > new Date()) errors.date = 'Date cannot be in the future';
  if (t(b.description).length < 10) errors.description = 'Description must be at least 10 characters';
  if (t(b.contactName).length < 2) errors.contactName = 'Your name is required';
  if (!EMAIL.test(t(b.contactEmail))) errors.contactEmail = 'A valid email is required';
  if (t(b.contactPhone) && !/^[0-9+\-\s()]{7,15}$/.test(t(b.contactPhone))) errors.contactPhone = 'Phone number is invalid';
  return errors;
}

const validateLost = (b) => validateCommon(b);

// Found reports need a private verification question (Sprint 4) and may say where the item is kept
function validateFound(b) {
  const errors = validateCommon(b);
  if (t(b.storedAt).length > 100) errors.storedAt = 'Keep this under 100 characters';
  const q = t(b.verificationQuestion);
  if (q.length < 5) errors.verificationQuestion = 'Enter a question only the owner could answer (min 5 characters)';
  else if (q.length > 150) errors.verificationQuestion = 'Keep the question under 150 characters';
  return errors;
}

// Ownership claim submitted by the person who says the item is theirs
function validateClaim(b) {
  const errors = {};
  if (!DETAIL_TYPES.includes(t(b.detailType))) errors.detailType = 'Please choose the type of details you are providing';
  if (t(b.answer).length < 3) errors.answer = 'Please answer the verification question (min 3 characters)';
  else if (t(b.answer).length > 500) errors.answer = 'Keep your answer under 500 characters';
  if (!EMAIL.test(t(b.claimantEmail))) errors.claimantEmail = 'A valid email is required';
  return errors;
}

// ---- Forgot password (Sprint 4) ----
// Same password rules as the register page
function passwordProblem(pw) {
  if (!pw) return 'Password is required.';
  if (pw.length < 8) return 'Password must be at least 8 characters.';
  if (pw.length > 128) return 'Password must be 128 characters or fewer.';
  if (!/[A-Z]/.test(pw)) return 'Include an uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'Include a lowercase letter.';
  if (!/[0-9]/.test(pw)) return 'Include a number.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Include a special character.';
  return '';
}

function validateForgot(b) {
  const errors = {};
  if (!EMAIL.test(t(b.email))) errors.email = 'Please enter a valid email address.';
  return errors;
}

function validateReset(b) {
  const errors = {};
  const pw = typeof b.newPassword === 'string' ? b.newPassword : '';
  const problem = passwordProblem(pw);
  if (problem) errors.newPassword = problem;
  if (!b.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (b.confirmPassword !== pw) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

module.exports = { CATEGORIES, DETAIL_TYPES, validateLost, validateFound, validateClaim, passwordProblem, validateForgot, validateReset };
