import { isValidPhoneNumber } from "./itemHelpers.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Returns an error message if something is wrong, or null 
export function validateRegister(body = {}) {
  const { name, email, password, confirmPassword } = body;

  if (typeof name !== "string" || name.trim().length < 2) {
    return "Name must be at least 2 characters";
  }
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return "Please enter a valid email address";
  }
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return "Passwords do not match";
  }
  return null;
}

// Password validation
export function passwordProblem(pw) {
  if (!pw) return "Password is required.";
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (pw.length > 128) return "Password must be 128 characters or fewer.";
  if (!/[A-Z]/.test(pw)) return "Include an uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Include a lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Include a number.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Include a special character.";
  return "";
}

// Forgot password validation
export function validateForgot(body = {}) {
  const errors = {};
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  return errors;
}

// Reset password validation
export function validateReset(body = {}) {
  const errors = {};
  const pw = typeof body.newPassword === "string" ? body.newPassword : "";

  const problem = passwordProblem(pw);
  if (problem) errors.newPassword = problem;

  if (!body.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (body.confirmPassword !== pw) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

const CATEGORIES = [
  "Bags",
  "Electronics",
  "Documents",
  "Keys",
  "Clothing",
  "Wallets",
  "Accessories",
  "Other"
];

const DETAIL_TYPES = [
  "Unique mark or damage",
  "Contents inside",
  "Serial number or ID",
  "Other"
];

const t = (v) => typeof v === "string" ? v.trim() : "";

function validateCommon(b) {
  const errors = {};

  if (t(b.itemName).length < 2)
    errors.itemName = "Item name is required (min 2 characters)";

  if (!CATEGORIES.includes(t(b.category)))
    errors.category = "Please choose a category";

  if (t(b.location).length < 2)
    errors.location = "Location is required";

  if (!t(b.date) || isNaN(Date.parse(b.date)))
    errors.date = "A valid date is required";
  else if (new Date(b.date) > new Date())
    errors.date = "Date cannot be in the future";

  if (t(b.description).length < 10)
    errors.description = "Description must be at least 10 characters";

  if (t(b.contactName).length < 2)
    errors.contactName = "Your name is required";

  if (!EMAIL_REGEX.test(t(b.contactEmail)))
    errors.contactEmail = "A valid email is required";

  if (t(b.contactPhone) && !/^[0-9+\-\s()]{7,15}$/.test(t(b.contactPhone)))
    errors.contactPhone = "Phone number is invalid";

  return errors;
}

export function validateLost(b) {
  return validateCommon(b);
}

export function validateFound(b) {
  const errors = validateCommon(b);

  if (t(b.storedAt).length > 100)
    errors.storedAt = "Keep this under 100 characters";

  const q = t(b.verificationQuestion);

  if (q.length < 5)
    errors.verificationQuestion = "Enter a question only the owner could answer (min 5 characters)";
  else if (q.length > 150)
    errors.verificationQuestion = "Keep the question under 150 characters";

  return errors;
}

export function validateClaim(b) {
  const errors = {};

  if (!DETAIL_TYPES.includes(t(b.detailType)))
    errors.detailType = "Please choose the type of details you are providing";

  if (t(b.answer).length < 3)
    errors.answer = "Please answer the verification question (min 3 characters)";
  else if (t(b.answer).length > 500)
    errors.answer = "Keep your answer under 500 characters";

  if (!EMAIL_REGEX.test(t(b.claimantEmail)))
    errors.claimantEmail = "A valid email is required";

  if (!isValidPhoneNumber(t(b.claimantPhone)))
    errors.claimantPhone = "Enter a valid phone number";

  return errors;
}

export { CATEGORIES, DETAIL_TYPES };

