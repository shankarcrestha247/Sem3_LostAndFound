const API = location.port === '5000' ? '' : 'http://localhost:5000';
const form = document.getElementById('reportForm');
const dateInput = document.getElementById('date');
dateInput.max = new Date().toISOString().split('T')[0];

// ---- Lost / Found toggle (?type=found opens the found tab) ----
let reportType = new URLSearchParams(location.search).get('type') === 'found' ? 'found' : 'lost';

const TEXT = {
  lost: { title: 'Report a Lost Item', sub: 'Tell us what you lost so others can help find it', date: 'Date lost *', loc: 'Location lost *', btn: 'Submit Lost Report', list: '../index.html', listLabel: 'View Lost Items', done: 'Your lost item report has been received and is now listed as' },
  found: { title: 'Report a Found Item', sub: 'Tell us what you found so the owner can claim it', date: 'Date found *', loc: 'Location found *', btn: 'Submit Found Report', list: '../found.html', listLabel: 'View Found Items', done: 'Your found item report has been received and is now listed as' },
};

function applyType() {
  const t = TEXT[reportType];
  document.getElementById('pageTitle').textContent = t.title;
  document.getElementById('pageSub').textContent = t.sub;
  document.getElementById('dateLabel').textContent = t.date;
  document.getElementById('locationLabel').textContent = t.loc;
  document.getElementById('submitBtn').textContent = t.btn;
  document.getElementById('storedAtField').hidden = reportType !== 'found';
  document.getElementById('questionField').hidden = reportType !== 'found';
  document.querySelectorAll('.tab').forEach((b) => {
    const on = b.dataset.type === reportType;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on);
  });
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { reportType = b.dataset.type; applyType(); }));
applyType();

LFSession.currentUser().then((user) => {
  if (!user) return;
  const name = document.getElementById('contactName');
  const email = document.getElementById('contactEmail');
  if (!name.value) name.value = user.name;
  if (!email.value) email.value = user.email;
});

// Load categories
fetch(`${API}/api/categories`).then((r) => {
  if (!r.ok) throw new Error('Could not load categories.');
  return r.json();
}).then((cats) => {
  if (!Array.isArray(cats)) throw new Error('Unexpected categories response.');
  const sel = document.getElementById('category');
  cats.forEach((c) => sel.add(new Option(c, c)));
}).catch((error) => {
  const formError = document.getElementById('formError');
  formError.textContent = error.message === 'Failed to fetch'
    ? 'Could not reach the server. Make sure it is running.'
    : error.message;
  formError.hidden = false;
});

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
  if (reportType === 'found' && v('storedAt').length > 100) e.storedAt = 'Keep this under 100 characters';
  if (reportType === 'found') {
    const q = v('verificationQuestion');
    if (q.length < 5) e.verificationQuestion = 'Enter a question only the owner could answer (min 5 characters)';
  }
  const f = fd.get('image');
  if (f && f.size > 5 * 1024 * 1024) e.image = 'Image must be under 5 MB';
  return e;
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const formError = document.getElementById('formError');
  formError.hidden = true;
  const fd = new FormData(form);
  if (reportType !== 'found') { fd.delete('storedAt'); fd.delete('verificationQuestion'); }
  const errors = validate(fd);
  setErrors(errors);
  if (Object.keys(errors).length) return;

  const btn = document.getElementById('submitBtn');
  btn.disabled = true; btn.textContent = 'Submitting…';
  const endpoint = reportType === 'found' ? '/api/found' : '/api/reports';
  try {
    const res = await fetch(API + endpoint, { method: 'POST', headers: LFSession.authHeaders(), body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      formError.replaceChildren(document.createTextNode('Please sign in before submitting a report. '));
      const link = document.createElement('a');
      link.href = `/login/login.html?next=${encodeURIComponent(location.pathname + location.search)}`;
      link.textContent = 'Sign in';
      formError.appendChild(link);
      formError.hidden = false;
      return;
    }
    if (!res.ok) {
      if (data.errors) {
        setErrors(data.errors);
        throw new Error(Object.values(data.errors)[0] || 'Please fix the highlighted fields.');
      }
      throw new Error(data.message || 'Could not submit your report.');
    }
    LFToast.show(`${reportType === 'found' ? 'Found' : 'Lost'} item report submitted successfully.`);
    showConfirmation(data.report);
  } catch (err) {
    formError.textContent = err.message === 'Failed to fetch' ? 'Could not reach the server. Make sure it is running.' : err.message;
    formError.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = TEXT[reportType].btn;
  }
});

function showConfirmation(r) {
  const t = TEXT[r.type] || TEXT.lost;
  form.hidden = true;
  document.querySelector('.toggle').hidden = true;
  document.getElementById('pageTitle').textContent = 'Thank you';
  document.getElementById('pageSub').textContent = '';
  document.getElementById('confirmText').innerHTML = t.done + ' <b>Open</b>.';
  document.getElementById('refId').textContent = r.id;
  const link = document.getElementById('viewListLink');
  link.href = t.list; link.textContent = t.listLabel;
  const claimsLink = document.getElementById('viewReportClaimsLink');
  claimsLink.href = `../claims/claims.html?itemId=${encodeURIComponent(r.id)}`;
  const rows = [['Item', r.itemName], ['Category', r.category], ['Location', r.location], ['Date', r.date], ['Contact', r.contactEmail]];
  if (r.type === 'found' && r.storedAt) rows.push(['Kept at', r.storedAt]);
  const dl = document.getElementById('summary');
  dl.innerHTML = '';
  rows.forEach(([k, v]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v; dl.append(dt, dd);
  });
  document.getElementById('confirmation').hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
