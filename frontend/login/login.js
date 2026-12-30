const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const formMessage = document.getElementById("formMessage");
const submitButton = form.querySelector('button[type="submit"]');

const requestedNext = new URLSearchParams(window.location.search).get("next");
const nextPage = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
  ? requestedNext
  : "/dashboard.html";
if (new URLSearchParams(window.location.search).has("registered")) {
  formMessage.textContent = "Your account is ready. Sign in with your new account.";
}
if (sessionStorage.getItem("lf_auth_token")) window.location.replace(nextPage);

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
    window.location.assign(nextPage);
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
