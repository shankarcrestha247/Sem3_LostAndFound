// Item details popup + Verify ownership popup (Sprint 4). Loaded before script.js / found.js.
const LF_API = location.port === '5000' ? '' : 'http://localhost:5000';
const LF_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='150' height='110'><rect width='150' height='110' fill='%23e5ecf3'/><text x='75' y='60' font-size='12' text-anchor='middle' fill='%235b6672'>No image</text></svg>";
const lfEsc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const validClaimantPhone = (value) => {
  const phone = String(value || '').trim();
  return /^[0-9+\-\s()]{7,15}$/.test(phone) && (phone.match(/\d/g) || []).length >= 7;
};
let lfOwnedReportIdsRequest = null;

async function lfIsOwnedReport(itemId) {
  if (!LFSession.authHeaders().Authorization) return false;
  if (!lfOwnedReportIdsRequest) {
    lfOwnedReportIdsRequest = fetch(`${LF_API}/api/my/reports`, { headers: LFSession.authHeaders() })
      .then(async (response) => {
        const reports = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(reports.message || 'Could not check who reported this item.');
        if (!Array.isArray(reports)) throw new Error('The server returned an unexpected listings response.');
        return new Set(reports.map((report) => String(report.id)));
      })
      .catch((error) => {
        lfOwnedReportIdsRequest = null;
        throw error;
      });
  }
  return (await lfOwnedReportIdsRequest).has(String(itemId));
}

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
async function openDetails(item, kind) {
  let isReporter;
  try {
    isReporter = await lfIsOwnedReport(item.id);
  } catch (error) {
    const modal = lfModal(`
      <h3 class="lf-title big">Could not check this report</h3>
      <p class="lf-info">${lfEsc(error.message === 'Failed to fetch' ? 'Could not reach the server. Make sure the app is running.' : error.message)}</p>
      <div class="lf-actions"><button type="button" class="lf-btn grey" data-act="back">Close</button></div>`);
    modal.querySelector('[data-act=back]').addEventListener('click', lfClose);
    return;
  }
  const found = kind === 'found';
  const claimed = item.status === 'Claimed';
  const lostUnavailable = !found && item.status !== 'Open';
  const actionLabel = isReporter
    ? 'View claims'
    : found
      ? (claimed ? 'Already claimed' : 'Claim this item')
      : (item.status === 'Pending' ? 'Report under review' : item.status === 'Claimed' ? 'Already returned' : 'I found this item');
  const actionDisabled = !isReporter && (found && claimed || lostUnavailable);
  const imageUrl = item.image ? LF_API + item.image : LF_PLACEHOLDER;
  const photo = item.image
    ? `<button type="button" class="lf-photo-button" data-zoom-photo aria-label="View a larger photo of ${lfEsc(item.itemName)}"><img class="lf-img" src="${lfEsc(imageUrl)}" alt="${lfEsc(item.itemName)}"><span>Click photo to view it larger</span></button>`
    : `<img class="lf-img" src="${lfEsc(imageUrl)}" alt="No photo available for ${lfEsc(item.itemName)}">`;
  const modal = lfModal(`
    <h3 class="lf-title">${found ? 'Found' : 'Lost'} item details</h3>
    <span class="badge ${lfEsc(item.status.toLowerCase())}">${lfEsc(item.status)}</span>
    ${photo}
    <div class="lf-info">
      <p><b>Item :</b> ${lfEsc(item.itemName)}</p>
      <p><b>Item Category :</b> ${lfEsc(item.category)}</p>
      <p><b>Location :</b> ${lfEsc(item.location)}</p>
      <p><b>Date :</b> ${lfEsc(item.date)}</p>
      <p><b>Description :</b> ${lfEsc(item.description)}</p>
    </div>
    <div class="lf-actions">
      <button type="button" class="lf-btn grey" data-act="back">Back</button>
      <button type="button" class="lf-btn blue" data-act="go" ${actionDisabled ? 'disabled' : ''}>${actionLabel}</button>
    </div>`);
  modal.querySelector('[data-zoom-photo]')?.addEventListener('click', () => openImageZoom(item));
  modal.querySelector('[data-act=back]').addEventListener('click', lfClose);
  modal.querySelector('[data-act=go]').addEventListener('click', () => {
    if (isReporter) {
      location.assign(`/claims/claims.html?itemId=${encodeURIComponent(item.id)}`);
      return;
    }
    if (found) openVerify(item);
    else openFinderReport(item);
  });
}

function openImageZoom(item) {
  const imageUrl = LF_API + item.image;
  const modal = lfModal(`
    <img class="lf-zoom-img" src="${lfEsc(imageUrl)}" alt="Close-up photo of ${lfEsc(item.itemName)}">
    <p class="lf-zoom-caption">${lfEsc(item.itemName)} · Click outside the photo or press Escape to close</p>`);
  modal.classList.add('lf-image-modal');
}

async function openFinderReport(item) {
  const user = await LFSession.currentUser();
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    const modal = lfModal(`
      <h3 class="lf-title big">Sign in to continue</h3>
      <p class="lf-info">Sign in to tell the reporter you found this item.</p>
      <div class="lf-actions"><button type="button" class="lf-btn grey" data-act="back">Back</button><a class="lf-btn blue" href="/login/login.html?next=${next}">Sign in</a></div>`);
    modal.querySelector('[data-act=back]').addEventListener('click', lfClose);
    return;
  }

  const modal = lfModal(`
    <h3 class="lf-title big">I found this item</h3>
    <p class="lf-form-intro">Share where you found <b>${lfEsc(item.itemName)}</b> and details that help the reporter confirm it.</p>
    <form class="lf-form" novalidate>
      <label for="lfFoundLocation">Where did you find it?</label>
      <input id="lfFoundLocation" name="locationFound" type="text" maxlength="150" placeholder="Building, room, or nearby landmark" required>
      <label for="lfFoundDetails">Describe the item and any identifying details</label>
      <textarea id="lfFoundDetails" name="details" rows="4" maxlength="2000" placeholder="Mention its condition, markings, or other details that can confirm it" required></textarea>
      <label for="lfFinderPhone">Your phone number</label>
      <input id="lfFinderPhone" name="claimantPhone" type="tel" maxlength="15" autocomplete="tel" placeholder="+977 98XXXXXXXX" required>
      <label>Photo (optional)</label>
      <label class="lf-drop"><input type="file" name="image" accept="image/jpeg,image/png,image/webp" hidden><span>+ Add a photo of the item</span></label>
      <p class="lf-account-note">Sending as ${lfEsc(user.name)} · ${lfEsc(user.email)}. Your contact details are shared with the reporter after an admin verifies your claim.</p>
      <p class="lf-err" id="lfFinderErr" role="alert"></p>
      <div class="lf-actions">
        <button type="button" class="lf-btn grey" data-act="back">Back</button>
        <button type="submit" class="lf-btn blue">Send report</button>
      </div>
    </form>`);

  const form = modal.querySelector('form');
  const error = modal.querySelector('#lfFinderErr');
  const fileInput = form.querySelector('input[type=file]');
  fileInput.addEventListener('change', () => {
    form.querySelector('.lf-drop span').textContent = fileInput.files[0] ? fileInput.files[0].name : '+ Add a photo of the item';
  });
  modal.querySelector('[data-act=back]').addEventListener('click', () => openDetails(item, 'lost'));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.textContent = '';
    const locationFound = form.elements.locationFound.value.trim();
    const details = form.elements.details.value.trim();
    const claimantPhone = form.elements.claimantPhone.value.trim();
    const file = fileInput.files[0];
    if (locationFound.length < 2) { error.textContent = 'Enter where you found the item.'; return; }
    if (details.length < 10) { error.textContent = 'Add at least 10 characters of identifying details.'; return; }
    if (!validClaimantPhone(claimantPhone)) { error.textContent = 'Enter a valid phone number with at least 7 digits.'; return; }
    if (file && file.size > 5 * 1024 * 1024) { error.textContent = 'Photo must be under 5 MB.'; return; }

    const submit = form.querySelector('button[type=submit]');
    submit.disabled = true;
    submit.textContent = 'Sending...';
    try {
      const formData = new FormData(form);
      if (!file || !file.size) formData.delete('image');
      const response = await fetch(`${LF_API}/api/reports/${encodeURIComponent(item.id)}/found-claims`, {
        method: 'POST',
        headers: LFSession.authHeaders(),
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || Object.values(data.errors || {})[0] || 'Could not send your report.');
      LFToast.show('Finder report submitted successfully.');
      showFinderReportSent(modal, data.claim.id);
    } catch (submitError) {
      error.textContent = submitError.message === 'Failed to fetch' ? 'Could not reach the server. Make sure it is running.' : submitError.message;
      submit.disabled = false;
      submit.textContent = 'Send report';
    }
  });
}

function showFinderReportSent(modal, reportId) {
  modal.innerHTML = `<button class="lf-x" aria-label="Close" type="button">Ã—</button>
    <div class="lf-done"><div class="tick">âœ“</div>
      <h3 class="lf-title big">Report sent</h3>
      <p>The reporter will review your details. If they approve, an admin verifies the claim. The reporter can see your email and phone only after verification.</p>
      <p>Reference ID: <b>${lfEsc(reportId)}</b></p>
      <button type="button" class="lf-btn blue" data-act="ok">Okay</button></div>`;
  modal.querySelector('.lf-x').addEventListener('click', () => { lfClose(); location.reload(); });
  modal.querySelector('[data-act=ok]').addEventListener('click', () => { lfClose(); location.reload(); });
}

// ---- Verify ownership page (popup) ----
async function openVerify(item) {
  const user = await LFSession.currentUser();
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    const modal = lfModal(`
      <h3 class="lf-title big">Sign in to claim this item</h3>
      <p class="lf-info">Your account is used to track your claim. Your contact details are shared with the finder only after an admin verifies the claim.</p>
      <div class="lf-actions"><button type="button" class="lf-btn grey" data-act="back">Back</button><a class="lf-btn blue" href="/login/login.html?next=${next}">Sign in</a></div>`);
    modal.querySelector('[data-act=back]').addEventListener('click', () => openDetails(item, 'found'));
    return;
  }

  let info;
  let types;
  try {
    const res = await fetch(`${LF_API}/api/found/${encodeURIComponent(item.id)}/verification`);
    info = await res.json();
    if (!res.ok) throw new Error(info.message || 'Could not load the verification question');
    const typesResponse = await fetch(`${LF_API}/api/detail-types`);
    if (!typesResponse.ok) throw new Error('Could not load claim detail types');
    types = await typesResponse.json();
    if (!Array.isArray(types)) throw new Error('Unexpected claim detail types response');
  } catch (err) {
    const m = lfModal(`<h3 class="lf-title big">Verify Ownership of the item</h3><p class="lf-err">${lfEsc(err.message === 'Failed to fetch' ? 'Could not reach the server.' : err.message)}</p><div class="lf-actions"><button type="button" class="lf-btn grey" data-act="back">Back</button><span></span></div>`);
    m.querySelector('[data-act=back]').addEventListener('click', () => openDetails(item, 'found'));
    return;
  }

  const modal = lfModal(`
    <h3 class="lf-title big">Verify Ownership of the item</h3>
    <form class="lf-form" novalidate>
      <label for="lfType">What type of details are you providing?</label>
      <select id="lfType" name="detailType">${types.map((t) => `<option value="${lfEsc(t)}">${lfEsc(t)}</option>`).join('')}</select>
      <label for="lfAnswer">${lfEsc(info.question)}</label>
      <input id="lfAnswer" name="answer" type="text" maxlength="500" autocomplete="off">
      <label for="lfClaimantPhone">Your phone number</label>
      <input id="lfClaimantPhone" name="claimantPhone" type="tel" maxlength="15" autocomplete="tel" placeholder="+977 98XXXXXXXX" required>
      <p class="lf-account-note">Your email and phone are shared with the finder after an admin verifies your claim.</p>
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
    const claimantPhone = String(fd.get('claimantPhone') || '').trim();
    const file = fd.get('image');
    if (answer.length < 3) { err.textContent = 'Please answer the question (min 3 characters).'; return; }
    if (!validClaimantPhone(claimantPhone)) { err.textContent = 'Enter a valid phone number with at least 7 digits.'; return; }
    if (file && file.size > 5 * 1024 * 1024) { err.textContent = 'Image must be under 5 MB.'; return; }
    if (file && !file.size) fd.delete('image');

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Submitting…';
    try {
      const res = await fetch(`${LF_API}/api/found/${encodeURIComponent(item.id)}/claims`, { method: 'POST', headers: LFSession.authHeaders(), body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || Object.values(data.errors || {})[0] || 'Something went wrong');
      LFToast.show('Claim submitted successfully.');
      showClaimSent(modal, data.claim.id);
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
      <p>The finder will review your answer. If they approve, an admin verifies the claim. Your email and phone are shared with the finder only after verification.</p>
      <p>Reference ID: <b>${lfEsc(claimId)}</b></p>
      <button type="button" class="lf-btn blue" data-act="ok">Okay</button></div>`;
  modal.querySelector('.lf-x').addEventListener('click', () => { lfClose(); location.reload(); });
  modal.querySelector('[data-act=ok]').addEventListener('click', () => { lfClose(); location.reload(); });
}
