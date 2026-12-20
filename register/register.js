const signupForm = document.getElementById("signupForm");

const fullName = document.getElementById("fullName");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");

const formMessage = document.getElementById("formMessage");
const signupButton = document.getElementById("signupButton");

const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const confirmError = document.getElementById("confirmError");
const API_URL = "http://localhost:8000/api/auth";

function showError(input, error, message) {
    input.classList.add("invalid");
    input.classList.remove("valid");
    error.textContent = message;
}

function showValid(input, error) {
    input.classList.remove("invalid");
    input.classList.add("valid");
    error.textContent = "";
}


async function registerUser(name, email, password, confirmPassword) {
  const response = await fetch(`${API_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, confirmPassword }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message); // the backend's error message
  }
  return data;
}

function validateName() {
    const value = fullName.value.trim();

    if (!value) {
        showError(fullName, nameError, "Full name is required.");
        return false;
    }

    if (value.length < 3) {
        showError(fullName, nameError, "Name must be at least 3 characters.");
        return false;
    }

    if (!/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u.test(value)) {
        showError(fullName, nameError, "Please enter a valid name.");
        return false;
    }

    showValid(fullName, nameError);
    return true;
}

function validateEmail() {
    const value = email.value.trim();
    const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!value) {
        showError(email, emailError, "Email address is required.");
        return false;
    }

    if (!pattern.test(value)) {
        showError(email, emailError, "Please enter a valid email address.");
        return false;
    }

    showValid(email, emailError);
    return true;
}

function validatePassword() {
    const value = password.value;

    if (!value) {
        showError(password, passwordError, "Password is required.");
        return false;
    }

    if (value.length < 8) {
        showError(password, passwordError, "Password must be at least 8 characters.");
        return false;
    }

    if (!/[A-Z]/.test(value)) {
        showError(password, passwordError, "Include an uppercase letter.");
        return false;
    }

    if (!/[a-z]/.test(value)) {
        showError(password, passwordError, "Include a lowercase letter.");
        return false;
    }

    if (!/[0-9]/.test(value)) {
        showError(password, passwordError, "Include a number.");
        return false;
    }

    if (!/[^A-Za-z0-9]/.test(value)) {
        showError(password, passwordError, "Include a special character.");
        return false;
    }

    showValid(password, passwordError);
    return true;
}

function validateConfirmPassword() {
    if (!confirmPassword.value) {
        showError(confirmPassword, confirmError, "Please confirm your password.");
        return false;
    }

    if (password.value !== confirmPassword.value) {
        showError(confirmPassword, confirmError, "Passwords do not match.");
        return false;
    }

    showValid(confirmPassword, confirmError);
    return true;
}

fullName.addEventListener("input", validateName);
email.addEventListener("input", validateEmail);

password.addEventListener("input", () => {
    validatePassword();

    if (confirmPassword.value) {
        validateConfirmPassword();
    }
});

confirmPassword.addEventListener("input", validateConfirmPassword);

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);

        const showPassword = input.type === "password";

        input.type = showPassword ? "text" : "password";
        button.textContent = showPassword ? "Hide" : "Show";
    });
});

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    formMessage.className = "form-message";
    formMessage.textContent = "";

    const validName = validateName();
    const validEmail = validateEmail();
    const validPassword = validatePassword();
    const validConfirm = validateConfirmPassword();

    if (!validName || !validEmail || !validPassword || !validConfirm) {
        formMessage.textContent = "Please correct the errors before submitting.";
        formMessage.classList.add("error");

        signupForm.querySelector(".invalid")?.focus();
        return;
    }

    signupButton.disabled = true;
    signupButton.querySelector("span").textContent = "Creating Account...";

    try {
        // The registration page is served separately (for example by Live
        // Server on port 5500), so send API requests to the backend on port 8000.
        const response = await fetch(`${API_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: fullName.value.trim(),
                email: email.value.trim(),
                password: password.value
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || data.error || "Registration failed. Please try again.");
        }

        formMessage.textContent = data.message || "Account created successfully! Redirecting to login...";
        formMessage.classList.add("success");

        signupForm.reset();

        document.querySelectorAll(".input-group input").forEach(input => {
            input.classList.remove("valid", "invalid");
        });

        document.querySelectorAll(".input-group small").forEach(error => {
            error.textContent = "";
        });

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1800);

    } catch (error) {
        formMessage.textContent = error.message || "Unable to connect to the server.";
        formMessage.classList.add("error");

    } finally {
        signupButton.disabled = false;
        signupButton.querySelector("span").textContent = "Create Account";
    }
});

document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "login.html";
});