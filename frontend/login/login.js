const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const formMessage = document.getElementById("formMessage");
const submitButton = form.querySelector('button[type="submit"]');

const requestedNext = new URLSearchParams(window.location.search).get("next");
function isAdminPage(path) {
  try {
    const pathname = decodeURIComponent(new URL(path, window.location.origin).pathname).toLowerCase();
    return pathname === "/admin_dashboard" || pathname.startsWith("/admin_dashboard/");
  } catch {
    return true;
  }
}

const nextPage = requestedNext && requestedNext.startsWith("/") &&
  !requestedNext.startsWith("//") && !isAdminPage(requestedNext)
  ? requestedNext
  : "/dashboard.html";

function destinationFor(user) {
  return user?.role === "admin" ? "/admin_dashboard/admin.html" : nextPage;
}

async function routeExistingSession() {
  if (!sessionStorage.getItem("lf_auth_token")) return;
  try {
    const response = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${sessionStorage.getItem("lf_auth_token")}` },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.user) {
      sessionStorage.removeItem("lf_auth_token");
      sessionStorage.removeItem("lf_user");
      return;
    }
    sessionStorage.setItem("lf_user", JSON.stringify(data.user));
    window.location.replace(destinationFor(data.user));
  } catch (error) {
    formMessage.textContent = error.message === "Failed to fetch"
      ? "Could not verify your session. Please try again."
      : "Could not verify your session. Please sign in again.";
    formMessage.classList.add("error-message");
  }
}

if (new URLSearchParams(window.location.search).has("registered")) {
  formMessage.textContent = "Your account is ready. Sign in with your new account.";
}
routeExistingSession();

function setError(input, el, msg) {
  el.textContent = msg;
  input.classList.toggle("invalid", Boolean(msg));
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  formMessage.textContent = "";
  formMessage.className = "form-message";
  let ok = true;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    setError(email, emailError, "Enter a valid email address.");
    ok = false;
  } else setError(email, emailError, "");

  if (!password.value) {
    setError(password, passwordError, "Enter your password.");
    ok = false;
  } else setError(password, passwordError, "");

  if (!ok) return;

  submitButton.disabled = true;
  submitButton.textContent = "Signing in...";
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.value.trim(), password: password.value }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not sign in. Please try again.");
    sessionStorage.setItem("lf_auth_token", data.token);
    sessionStorage.setItem("lf_user", JSON.stringify(data.user));
    window.location.assign(destinationFor(data.user));
  } catch (error) {
    formMessage.textContent = error.message === "Failed to fetch"
      ? "Could not reach the server. Start the app with npm start and try again."
      : error.message;
    formMessage.classList.add("error-message");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign in";
  }
});
