// Lost Items listing page
let lostItems = [];

async function loadItems() {
  const box = document.getElementById('items');
  try {
    const res = await fetch(`${LF_API}/api/lost-found/lost`);
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'Failed to load items');
    lostItems = body.data;
    if (!lostItems.length) {
      box.innerHTML = '<p class="empty">No lost items reported yet. Use “Report Item” to add one.</p>';
      return;
    }
    box.innerHTML = lostItems.map((r) => `
      <article class="card">
        <span class="badge ${lfEsc(r.status.toLowerCase())}">${lfEsc(r.status)}</span>
        <img src="${r.image ? LF_API + r.image : LF_PLACEHOLDER}" alt="${lfEsc(r.name)}">
        <p><b>Item:</b> ${lfEsc(r.name)}</p>
        <p><b>Category:</b> ${lfEsc(r.category)}</p>
        <p><b>Location:</b> ${lfEsc(r.location)}</p>
        <p><b>Date:</b> ${lfEsc(r.date)}</p>
        <button class="view" data-id="${lfEsc(r.id)}">View Details</button>
      </article>`).join('');
  } catch (e) {
    box.innerHTML = '<p class="empty">Could not load items. Is the server running?</p>';
  }
}

document.getElementById('items').addEventListener('click', (e) => {
  const btn = e.target.closest('.view');
  if (!btn) return;
  const item = lostItems.find((x) => String(x.id) === btn.dataset.id);
  if (item) openDetails(item, 'lost');
});

loadItems();
