const API = location.port === '5000' ? '' : 'http://localhost:5000';
const form = document.getElementById('reportForm');
const dateInput = document.getElementById('date');
dateInput.max = new Date().toISOString().split('T')[0];

// Load categories
fetch(`${API}/api/categories`).then((r) => r.json()).then((cats) => {
  const sel = document.getElementById('category');
  cats.forEach((c) => sel.add(new Option(c, c)));
}).catch(() => {});

// Image preview
document.getElementById('image').addEventListener('change', (e) => {
  const f = e.target.files[0], img = document.getElementById('preview');
  if (f) { img.src = URL.createObjectURL(f); img.hidden = false; } else img.hidden = true;
});

const setErrors = (errors) => {
  form.querySelectorAll('.err[data-for]').forEach((el) => {
    const msg = errors[el.dataset.for] || '';
    el.textContent = msg;
    el.closest('.field').classList.toggle('invalid', !!msg);
  });
};

// Same rules as the server, for instant feedback
function validate(fd) {
  const e = {}, v = (k) => (fd.get(k) || '').toString().trim();
  if (v('itemName').length < 2) e.itemName = 'Item name is required (min 2 characters)';
  if (!v('category')) e.category = 'Please choose a category';
  if (v('location').length < 2) e.location = 'Location is required';
  if (!v('date')) e.date = 'Date is required';
  else if (new Date(v('date')) > new Date()) e.date = 'Date cannot be in the future';
  if (v('description').length < 10) e.description = 'Description must be at least 10 characters';
  if (v('contactName').length < 2) e.contactName = 'Your name is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('contactEmail'))) e.contactEmail = 'A valid email is required';
  if (v('contactPhone') && !/^[0-9+\-\s()]{7,15}$/.test(v('contactPhone'))) e.contactPhone = 'Phone number is invalid';
  const f = fd.get('image');
  if (f && f.size > 5 * 1024 * 1024) e.image = 'Image must be under 5 MB';
  return e;
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const formError = document.getElementById('formError');
  formError.hidden = true;
  const fd = new FormData(form);
  const errors = validate(fd);
  setErrors(errors);
  if (Object.keys(errors).length) return;

  const btn = document.getElementById('submitBtn');
  btn.disabled = true; btn.textContent = 'Submitting…';
  try {
    const res = await fetch(`${API}/api/reports`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) { setErrors(data.errors || {}); throw new Error('Please fix the highlighted fields.'); }
    showConfirmation(data.report);
  } catch (err) {
    formError.textContent = err.message === 'Failed to fetch' ? 'Could not reach the server. Make sure it is running.' : err.message;
    formError.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = 'Submit Report';
  }
});

function showConfirmation(r) {
  form.hidden = true;
  document.getElementById('refId').textContent = r.id;
  const rows = [['Item', r.itemName], ['Category', r.category], ['Location', r.location], ['Date lost', r.date], ['Contact', r.contactEmail]];
  const dl = document.getElementById('summary');
  dl.innerHTML = '';
  rows.forEach(([k, v]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v; dl.append(dt, dd);
  });
  document.getElementById('confirmation').hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
