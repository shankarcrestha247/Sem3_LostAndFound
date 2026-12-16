// Found Items listing page
const API = location.port === '5000' ? '' : 'http://localhost:5000';
const PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='%23e5ecf3'/><text x='50' y='56' font-size='12' text-anchor='middle' fill='%235b6672'>No image</text></svg>";

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function loadFoundItems() {
  const box = document.getElementById('items');
  try {
    const res = await fetch(`${API}/api/found`);
    const items = await res.json();
    if (!items.length) {
      box.innerHTML = '<p class="empty">No found items reported yet. Use “Report Item” and choose “I found something”.</p>';
      return;
    }
    box.innerHTML = items.map((r) => `
      <article class="card">
        <span class="badge">${esc(r.status)}</span>
        <img src="${r.image ? API + r.image : PLACEHOLDER}" alt="${esc(r.itemName)}">
        <p><b>Item:</b> ${esc(r.itemName)}</p>
        <p><b>Category:</b> ${esc(r.category)}</p>
        <p><b>Location:</b> ${esc(r.location)}</p>
        <p><b>Date:</b> ${esc(r.date)}</p>
        <button class="view" onclick="alert('Details page comes in a later sprint. Ref: ${esc(r.id)}')">View Details</button>
      </article>`).join('');
  } catch (e) {
    box.innerHTML = '<p class="empty">Could not load items. Is the server running?</p>';
  }
}
loadFoundItems();
