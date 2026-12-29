// Validation rules for lost/found reports, ownership claims and password reset
const CATEGORIES = ["Bags", "Electronics", "Documents", "Keys", "Clothing", "Wallets", "Accessories", "Other"];
const DETAIL_TYPES = ["Unique mark or damage", "Contents inside", "Serial number or ID", "Other"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const t = (v) => (typeof v === "string" ? v.trim() : "");

const todayString = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Strict YYYY-MM-DD that is a real calendar date
const isRealDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

// ---- Lost / found reports ----
function validateReport(kind, b) {
    const errors = {};
    if (t(b.itemName).length < 2) errors.itemName = "Item name is required (min 2 characters)";
    else if (t(b.itemName).length > 150) errors.itemName = "Item name must be 150 characters or fewer";
    if (!CATEGORIES.includes(t(b.category))) errors.category = "Please choose a category";
    if (t(b.location).length < 2) errors.location = "Location is required";
    else if (t(b.location).length > 150) errors.location = "Location must be 150 characters or fewer";
    if (!isRealDate(t(b.date))) errors.date = "A valid date is required";
    else if (t(b.date) > todayString()) errors.date = "Date cannot be in the future";
    if (t(b.description).length < 10) errors.description = "Description must be at least 10 characters";
    else if (t(b.description).length > 2000) errors.description = "Description must be 2000 characters or fewer";
    if (t(b.contactName).length < 2) errors.contactName = "Your name is required";
    else if (t(b.contactName).length > 100) errors.contactName = "Name must be 100 characters or fewer";
    if (!EMAIL.test(t(b.contactEmail)) || t(b.contactEmail).length > 150) errors.contactEmail = "A valid email is required";
    if (t(b.contactPhone) && !/^[0-9+\-\s()]{7,15}$/.test(t(b.contactPhone))) errors.contactPhone = "Phone number is invalid";

    if (kind === "found") {
        if (t(b.storedAt).length > 100) errors.storedAt = "Keep this under 100 characters";
        const q = t(b.verificationQuestion);
        if (q.length < 5) errors.verificationQuestion = "Enter a question only the owner could answer (min 5 characters)";
        else if (q.length > 150) errors.verificationQuestion = "Keep the question under 150 characters";
    }
    return errors;
}

// ---- Ownership claim ----
function validateClaim(b) {
    const errors = {};
    if (!DETAIL_TYPES.includes(t(b.detailType))) errors.detailType = "Please choose the type of details you are providing";
    if (t(b.answer).length < 3) errors.answer = "Please answer the verification question (min 3 characters)";
    else if (t(b.answer).length > 500) errors.answer = "Keep your answer under 500 characters";
    if (!EMAIL.test(t(b.claimantEmail)) || t(b.claimantEmail).length > 150) errors.claimantEmail = "A valid email is required";
    return errors;
}

// ---- Forgot password (same rules as the register page) ----
function passwordProblem(pw) {
    if (!pw) return "Password is required.";
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (pw.length > 72) return "Password must be 72 characters or fewer.";
    if (!/[A-Z]/.test(pw)) return "Include an uppercase letter.";
    if (!/[a-z]/.test(pw)) return "Include a lowercase letter.";
    if (!/[0-9]/.test(pw)) return "Include a number.";
    if (!/[^A-Za-z0-9]/.test(pw)) return "Include a special character.";
    return "";
}

function validateForgot(b) {
    const errors = {};
    if (!EMAIL.test(t(b.email))) errors.email = "Please enter a valid email address.";
    return errors;
}

function validateReset(b) {
    const errors = {};
    const pw = typeof b.newPassword === "string" ? b.newPassword : "";
    const problem = passwordProblem(pw);
    if (problem) errors.newPassword = problem;
    if (!b.confirmPassword) errors.confirmPassword = "Please confirm your password.";
    else if (b.confirmPassword !== pw) errors.confirmPassword = "Passwords do not match.";
    return errors;
}

module.exports = {
    CATEGORIES, DETAIL_TYPES, EMAIL, t, isRealDate, todayString,
    validateReport, validateClaim, passwordProblem, validateForgot, validateReset
};
