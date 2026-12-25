// Line icons (same style as the Figma design)
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icons = {
  check: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  cross: svg('<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>'),
  box: svg('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'),
  bell: svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>')
};

// Sample data: replace with API data when the backend is ready
const notifications = [
  { id: 1, group: "claims", icon: "check", color: "green", title: "Claim Approved", message: "Your claim for “Black Bag” has been approved. Please coordinate with the admin for item pickup.", date: "Jan 20, 2025, 10:24 AM", unread: true },
  { id: 2, group: "claims", icon: "clock", color: "amber", title: "Claim Under Review", message: "Your claim for “Wireless Headphones” is currently being reviewed by the admin.", date: "Jan 19, 2025, 3:16 PM", unread: true },
  { id: 3, group: "claims", icon: "cross", color: "red", title: "Claim Rejected", message: "Your claim for “Student ID” has been rejected. Please check the item details and try again if needed.", date: "Jan 18, 2025, 11:02 AM", unread: true },
  { id: 4, group: "items", icon: "box", color: "blue", title: "Item Match Found", message: "A found item that matches your report “Brown Wallet” has been listed. View the item details now.", date: "Jan 17, 2025, 4:40 PM", unread: false },
  { id: 5, group: "items", icon: "bell", color: "blue", title: "New Item Listed", message: "A new found item “Blue Umbrella” has been added to the system.", date: "Jan 16, 2025, 9:21 AM", unread: false },
  { id: 6, group: "system", icon: "info", color: "grey", title: "System Update", message: "The Lost & Found system has been updated with new features and improvements.", date: "Jan 15, 2025, 6:00 PM", unread: false }
];
const tabIcons = { all: "bell", claims: "check", items: "box", system: "info" };
const tabs = { all: "All Notifications", claims: "Claims", items: "Items", system: "System" };
let current = "all";

const inTab = (n, tab) => tab === "all" || n.group === tab;

function render() {
  document.getElementById("tabs").innerHTML = Object.entries(tabs).map(([key, label]) =>
    `<button type="button" data-tab="${key}" class="${key === current ? "active" : ""}">${icons[tabIcons[key]]} ${label} (${notifications.filter(n => inTab(n, key)).length})</button>`
  ).join("");

  // The sample text is fixed. Escape it first if it ever comes from users.
  document.getElementById("list").innerHTML = notifications.filter(n => inTab(n, current)).map(n => `
    <li class="item ${n.unread ? "unread" : ""}" data-id="${n.id}" tabindex="0">
      <span class="icon ${n.color}">${icons[n.icon]}</span>
      <div class="text"><h2>${n.title}</h2><p>${n.message}</p></div>
      <time>${n.date}</time>
      <span class="dot" aria-label="${n.unread ? "Unread" : "Read"}"></span>
    </li>`).join("") || `<li class="empty">No notifications here yet.</li>`;
}

document.getElementById("tabs").onclick = e => {
  const button = e.target.closest("button");
  if (!button) return;
  current = button.dataset.tab;
  render();
};

function markRead(e) {
  const row = e.target.closest(".item");
  if (!row) return;
  notifications.find(n => n.id === Number(row.dataset.id)).unread = false;
  render();
}
const list = document.getElementById("list");
list.onclick = markRead;
list.onkeydown = e => { if (e.key === "Enter") markRead(e); };

document.getElementById("markAll").onclick = () => {
  notifications.forEach(n => n.unread = false);
  render();
};

render();