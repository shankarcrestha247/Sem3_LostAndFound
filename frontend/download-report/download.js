// Download Report page: generate a CSV, quick-download a whole report, and re-download recent ones
const API = location.port === '5000' ? '' : 'http://localhost:5000';
const $ = (id) => document.getElementById(id);

let reportTypes = [];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function message(text, bad = false) {
  const el = $('genMsg');
  el.textContent = text;
  el.classList.toggle('bad', bad);
}

const networkText = (err) => (err.message === 'Failed to fetch' ? 'Could not reach the server. Make sure it is running.' : err.message);

// "2025-01-20" -> "Jan 20, 2025" (built from the parts, so time zones cannot shift the day)
function prettyDate(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function rangeText(start, end) {
  if (start && end) return `${prettyDate(start)} – ${prettyDate(end)}`;
  if (start) return `From ${prettyDate(start)}`;
  if (end) return `Up to ${prettyDate(end)}`;
  return 'All dates';
}

const generatedText = (iso) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

// ---------- Report types and the Status list ----------
function fillStatuses() {
  const select = $('status');
  const type = reportTypes.find((t) => t.type === $('type').value);
  const statuses = type ? type.statuses : [];
  select.innerHTML = '<option value="">All Status</option>' + statuses.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  select.disabled = !type || statuses.length === 0; // the system report has no status filter
}

async function loadTypes() {
  try {
    const res = await fetch(`${API}/api/downloads/types`);
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'Could not load report types');
    reportTypes = body.data;
    $('type').innerHTML = '<option value="" disabled selected>Select Report Type</option>' +
      reportTypes.map((t) => `<option value="${esc(t.type)}">${esc(t.name)}</option>`).join('');
    fillStatuses();
  } catch (err) {
    message(networkText(err), true);
  }
}

// ---------- Downloading ----------
// Fetches the CSV and saves it under the file name the server chose
async function downloadFrom(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || Object.values(body.errors || {})[0] || 'Download failed');
  }
  const blob = await res.blob();
  const match = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = match ? match[1] : 'report.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return Number(res.headers.get('X-Row-Count') || 0);
}

async function runDownload(url, button, label) {
  message('');
  const original = button.innerHTML;
  button.disabled = true;
  try {
    const rows = await downloadFrom(url);
    message(`${label} downloaded (${rows} ${rows === 1 ? 'row' : 'rows'}).`);
    return true;
  } catch (err) {
    message(networkText(err), true);
    return false;
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}

// Generate Report form
$('genForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const type = $('type').value;
  const start = $('startDate').value;
  const end = $('endDate').value;
  if (!type) { message('Please select a report type.', true); $('type').focus(); return; }
  if (start && end && start > end) { message('The end date cannot be before the start date.', true); return; }

  const params = new URLSearchParams({ type });
  if (start) params.set('startDate', start);
  if (end) params.set('endDate', end);
  if ($('status').value) params.set('status', $('status').value);

  const name = reportTypes.find((t) => t.type === type)?.name || 'Report';
  if (await runDownload(`${API}/api/downloads/generate?${params}`, $('genBtn'), name)) loadRecent();
});
$('type').addEventListener('change', fillStatuses);

// Available Reports cards: the whole report, no filters
document.querySelector('.cards').addEventListener('click', async (e) => {
  const button = e.target.closest('[data-download]');
  if (!button) return;
  const type = button.dataset.download;
  const name = reportTypes.find((t) => t.type === type)?.name || 'Report';
  if (await runDownload(`${API}/api/downloads/generate?type=${encodeURIComponent(type)}`, button, name)) loadRecent();
});

// ---------- Recent Downloads ----------
async function loadRecent() {
  const body = $('recent');
  try {
    const res = await fetch(`${API}/api/downloads/recent?limit=5`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not load recent downloads');
    if (!data.data.length) {
      body.innerHTML = '<tr><td colspan="6" class="empty">No downloads yet. Generate a report above.</td></tr>';
      return;
    }
    body.innerHTML = data.data.map((r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td class="name">${esc(r.name)}</td>
        <td><span class="pill p-${esc(r.type)}">${esc(r.typeLabel)}</span></td>
        <td>${esc(rangeText(r.startDate, r.endDate))}${r.status ? ` · ${esc(r.status)}` : ''}</td>
        <td>${esc(generatedText(r.generatedAt))}</td>
        <td><button type="button" class="btn-outline" data-recent="${esc(r.id)}" data-name="${esc(r.name)}" aria-label="Download ${esc(r.name)} again"><svg class="ico"><use href="#i-download"/></svg> Download</button></td>
      </tr>`).join('');
  } catch (err) {
    body.innerHTML = `<tr><td colspan="6" class="empty">${esc(networkText(err))}</td></tr>`;
  }
}

$('recent').addEventListener('click', (e) => {
  const button = e.target.closest('[data-recent]');
  if (button) runDownload(`${API}/api/downloads/recent/${encodeURIComponent(button.dataset.recent)}/file`, button, button.dataset.name);
});

loadTypes();
loadRecent();
