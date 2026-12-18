const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

function setError(input, el, msg) {
  el.textContent = msg;
  input.classList.toggle("invalid", Boolean(msg));
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  let ok = true;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    setError(email, emailError, "Enter a valid email address.");
    ok = false;
  } else setError(email, emailError, "");

  if (password.value.length < 6) {
    setError(password, passwordError, "Password must be at least 6 characters.");
    ok = false;
  } else setError(password, passwordError, "");

  if (ok) {
    // TODO: connect to backend login API
    console.log("Login submitted:", email.value);
    alert("Login form is valid. Connect this to your backend next.");
  }
});