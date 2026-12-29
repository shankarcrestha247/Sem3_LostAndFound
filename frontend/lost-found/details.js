// Item details popup + Verify ownership popup (Sprint 4). Loaded before script.js / found.js.
const LF_API = location.port === '5000' ? '' : 'http://localhost:5000';
const LF_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='150' height='110'><rect width='150' height='110' fill='%23e5ecf3'/><text x='75' y='60' font-size='12' text-anchor='middle' fill='%235b6672'>No image</text></svg>";
const lfEsc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function lfClose() { document.querySelectorAll('.lf-overlay').forEach((o) => o.remove()); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lfClose(); });

function lfModal(html) {
  lfClose();
  const overlay = document.createElement('div');
  overlay.className = 'lf-overlay';
  overlay.innerHTML = `<div class="lf-modal" role="dialog" aria-modal="true"><button class="lf-x" aria-label="Close" type="button">×</button>${html}</div>`;
  overlay.addEventListener('click', (e) => { if (e.target === overlay) lfClose(); });
  overlay.querySelector('.lf-x').addEventListener('click', lfClose);
  document.body.appendChild(overlay);
  return overlay.firstElementChild;
}

// ---- View Item Details page (popup) ----
function openDetails(item, kind) {
  const found = kind === 'found';
  const claimed = item.status === 'Claimed';
  const modal = lfModal(`
    <h3 class="lf-title">${found ? 'Found' : 'Lost'} item details</h3>
    <span class="badge ${lfEsc(item.status.toLowerCase())}">${lfEsc(item.status)}</span>
    <img class="lf-img" src="${item.image ? LF_API + item.image : LF_PLACEHOLDER}" alt="${lfEsc(item.name)}">
    <div class="lf-info">
      <p><b>Item :</b> ${lfEsc(item.name)}</p>
      <p><b>Item Category :</b> ${lfEsc(item.category)}</p>
      <p><b>Location :</b> ${lfEsc(item.location)}</p>
      <p><b>Date :</b> ${lfEsc(item.date)}</p>
      <p><b>Description :</b> ${lfEsc(item.description)}</p>
    </div>
    <div class="lf-actions">
      <button type="button" class="lf-btn grey" data-act="back">Back</button>
      <button type="button" class="lf-btn blue" data-act="go" ${found && claimed ? 'disabled' : ''}>${found ? (claimed ? 'Already claimed' : 'Claim this item') : 'I found this item'}</button>
    </div>`);
  modal.querySelector('[data-act=back]').addEventListener('click', lfClose);
  modal.querySelector('[data-act=go]').addEventListener('click', () => {
    if (found) openVerify(item);
    else location.href = '../report-item/report.html?type=found';
  });
}

// ---- Verify ownership page (popup) ----
async function openVerify(item) {
  let info;
  try {
    const res = await fetch(`${LF_API}/api/verification/found/${encodeURIComponent(item.id)}/question`);
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'Could not load the verification question');
    info = body.data;
  } catch (err) {
    const m = lfModal(`<h3 class="lf-title big">Verify Ownership of the item</h3><p class="lf-err">${lfEsc(err.message === 'Failed to fetch' ? 'Could not reach the server.' : err.message)}</p><div class="lf-actions"><button type="button" class="lf-btn grey" data-act="back">Back</button><span></span></div>`);
    m.querySelector('[data-act=back]').addEventListener('click', () => openDetails(item, 'found'));
    return;
  }

  let types = ['Unique mark or damage', 'Contents inside', 'Serial number or ID', 'Other'];
  try { types = (await (await fetch(`${LF_API}/api/verification/detail-types`)).json()).data || types; } catch (e) {}
  let savedEmail = '';
  try { savedEmail = localStorage.getItem('lf_user_email') || ''; } catch (e) {}

  const modal = lfModal(`
    <h3 class="lf-title big">Verify Ownership of the item</h3>
    <form class="lf-form" novalidate>
      <label for="lfType">What type of details are you providing?</label>
      <select id="lfType" name="detailType">${types.map((t) => `<option value="${lfEsc(t)}">${lfEsc(t)}</option>`).join('')}</select>
      <label for="lfAnswer">${lfEsc(info.question)}</label>
      <input id="lfAnswer" name="answer" type="text" maxlength="500" autocomplete="off">
      <label for="lfEmail">Your email (the finder sees it only if they approve your claim)</label>
      <input id="lfEmail" name="claimantEmail" type="email" value="${lfEsc(savedEmail)}">
      <label>Upload item photo</label>
      <label class="lf-drop"><input type="file" name="image" accept="image/jpeg,image/png" hidden><span>+ Choose image JPG or PNG</span></label>
      <p class="lf-err" id="lfErr"></p>
      <div class="lf-actions">
        <button type="button" class="lf-btn grey" data-act="back">Back</button>
        <button type="submit" class="lf-btn blue">Submit</button>
      </div>
    </form>`);

  const form = modal.querySelector('form');
  const err = modal.querySelector('#lfErr');
  const fileInput = form.querySelector('input[type=file]');
  fileInput.addEventListener('change', () => {
    form.querySelector('.lf-drop span').textContent = fileInput.files[0] ? fileInput.files[0].name : '+ Choose image JPG or PNG';
  });
  modal.querySelector('[data-act=back]').addEventListener('click', () => openDetails(item, 'found'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const fd = new FormData(form);
    const answer = (fd.get('answer') || '').trim();
    const email = (fd.get('claimantEmail') || '').trim();
    const file = fd.get('image');
    if (answer.length < 3) { err.textContent = 'Please answer the question (min 3 characters).'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please enter a valid email.'; return; }
    if (file && file.size > 5 * 1024 * 1024) { err.textContent = 'Image must be under 5 MB.'; return; }
    if (file && !file.size) fd.delete('image');

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Submitting…';
    try {
      const res = await fetch(`${LF_API}/api/verification/found/${encodeURIComponent(item.id)}/claims`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || Object.values(data.errors || {})[0] || 'Something went wrong');
      try { localStorage.setItem('lf_user_email', email); } catch (e2) {}
      showClaimSent(modal, data.data.id);
    } catch (ex) {
      err.textContent = ex.message === 'Failed to fetch' ? 'Could not reach the server. Make sure it is running.' : ex.message;
      btn.disabled = false; btn.textContent = 'Submit';
    }
  });
}

function showClaimSent(modal, claimId) {
  modal.innerHTML = `<button class="lf-x" aria-label="Close" type="button">×</button>
    <div class="lf-done"><div class="tick">✓</div>
      <h3 class="lf-title big">Claim submitted</h3>
      <p>The finder will review your answer. You will hear back by email if it is approved.</p>
      <p>Reference ID: <b>${lfEsc(claimId)}</b></p>
      <button type="button" class="lf-btn blue" data-act="ok">Okay</button></div>`;
  modal.querySelector('.lf-x').addEventListener('click', () => { lfClose(); location.reload(); });
  modal.querySelector('[data-act=ok]').addEventListener('click', () => { lfClose(); location.reload(); });
}
