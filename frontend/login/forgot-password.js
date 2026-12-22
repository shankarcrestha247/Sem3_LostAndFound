// Forgot password: request a link, or set a new password from the emailed link (?token=...)
const API = location.port === '5000' ? '' : 'http://localhost:5000';
const token = new URLSearchParams(location.search).get('token');
const $ = (id) => document.getElementById(id);

const views = { request: $('requestForm'), reset: $('resetForm'), done: $('doneView'), invalid: $('invalidView') };
function show(name, sub) {
  Object.entries(views).forEach(([k, el]) => { el.hidden = k !== name; });
  $('sub').textContent = sub || '';
}

function setError(input, errorEl, message) {
  errorEl.textContent = message;
  input.classList.toggle('invalid', Boolean(message));
}

// Same rules as the register page and the server
function passwordProblem(pw) {
  if (!pw) return 'Password is required.';
  if (pw.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(pw)) return 'Include an uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'Include a lowercase letter.';
  if (!/[0-9]/.test(pw)) return 'Include a number.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Include a special character.';
  return '';
}

const networkMessage = (err) => (err.message === 'Failed to fetch' ? 'Could not reach the server. Make sure it is running.' : err.message);

// ---------- Step 1: request a link ----------
$('requestForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = $('requestNote');
  note.textContent = ''; note.classList.remove('bad');
  const email = $('email').value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError($('email'), $('emailError'), 'Please enter a valid email address.'); return; }
  setError($('email'), $('emailError'), '');

  const btn = $('requestBtn');
  btn.disabled = true;
  try {
    const res = await fetch(`${API}/api/auth/forgot-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || Object.values(data.errors || {})[0] || 'Something went wrong');
    note.textContent = data.message;
  } catch (err) {
    note.textContent = networkMessage(err); note.classList.add('bad');
  } finally {
    btn.disabled = false;
  }
});

// ---------- Step 2: set the new password ----------
function validateNewPassword() {
  const msg = passwordProblem($('newPassword').value);
  setError($('newPassword'), $('newPasswordError'), msg);
  return !msg;
}
function validateConfirm() {
  const c = $('confirmPassword').value;
  const msg = !c ? 'Please confirm your password.' : c !== $('newPassword').value ? 'Passwords do not match.' : '';
  setError($('confirmPassword'), $('confirmPasswordError'), msg);
  return !msg;
}
$('newPassword').addEventListener('input', () => { validateNewPassword(); if ($('confirmPassword').value) validateConfirm(); });
$('confirmPassword').addEventListener('input', validateConfirm);

$('resetForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('resetNote').textContent = '';
  const okPw = validateNewPassword();
  const okConfirm = validateConfirm();
  if (!okPw || !okConfirm) return;

  const btn = $('resetBtn');
  btn.disabled = true;
  try {
    const res = await fetch(`${API}/api/auth/reset-password`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: $('newPassword').value, confirmPassword: $('confirmPassword').value }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.errors) {
        setError($('newPassword'), $('newPasswordError'), data.errors.newPassword || '');
        setError($('confirmPassword'), $('confirmPasswordError'), data.errors.confirmPassword || '');
        return;
      }
      if (/invalid or has expired/.test(data.message || '')) { show('invalid'); return; }
      throw new Error(data.message || 'Something went wrong');
    }
    history.replaceState(null, '', location.pathname); // drop the used token from the address bar
    show('done');
  } catch (err) {
    $('resetNote').textContent = networkMessage(err);
  } finally {
    btn.disabled = false;
  }
});

// ---------- Start ----------
(async function init() {
  if (!token) { show('request', 'Enter your email and we’ll send you a reset link'); return; }
  try {
    const res = await fetch(`${API}/api/auth/reset-password/${encodeURIComponent(token)}`);
    if (!res.ok) { show('invalid'); return; }
    show('reset', 'Create your new password');
  } catch (err) {
    show('reset', 'Create your new password'); // server unreachable: let the submit report it
  }
})();
