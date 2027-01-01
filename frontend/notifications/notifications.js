const tabs = { all: "All", claims: "Claims" };
let currentTab = "all";
let user = null;
let notifications = [];
let readIds = new Set();

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const storageKey = () => `lf_read_notifications_${user.id}`;
const isRead = (notification) => readIds.has(notification.id);

function saveReadIds() {
  localStorage.setItem(storageKey(), JSON.stringify([...readIds]));
  document.dispatchEvent(new Event("lf-notifications-read-change"));
}

function render() {
  const filtered = notifications.filter((notification) => currentTab === "all" || notification.group === currentTab);
  document.getElementById("tabs").innerHTML = Object.entries(tabs).map(([key, label]) => {
    const unread = notifications.filter((notification) => (key === "all" || notification.group === key) && !isRead(notification)).length;
    return `<button type="button" role="tab" aria-selected="${key === currentTab}" data-tab="${key}" class="${key === currentTab ? "active" : ""}">${label}${unread ? ` · ${unread} new` : ""}</button>`;
  }).join("");

  document.getElementById("markAll").disabled = filtered.every(isRead);
  document.getElementById("list").innerHTML = filtered.length ? filtered.map((notification) => `
    <li class="notification-item ${isRead(notification) ? "" : "unread"}" data-id="${esc(notification.id)}" tabindex="0" role="button" aria-label="${isRead(notification) ? "Read" : "Unread"}: ${esc(notification.title)}">
      <span class="notification-icon" aria-hidden="true">${["Approved", "Verified"].includes(notification.status) ? "✓" : ["Declined", "Rejected"].includes(notification.status) ? "×" : "◷"}</span>
      <div class="notification-copy"><h2>${esc(notification.title)}</h2><p>${esc(notification.message)}</p><a class="notification-link" href="../claims/claims.html">View claims</a></div>
      <time datetime="${esc(notification.createdAt)}">${esc(new Date(notification.createdAt).toLocaleString())}</time>
      <span class="notification-dot" aria-hidden="true"></span>
    </li>`).join("") : `<li class="notification-empty"><b>No notifications yet</b><span>Claim updates will appear here when there is activity on your items.</span></li>`;
}

function markOneRead(row) {
  const notification = notifications.find((entry) => entry.id === row.dataset.id);
  if (!notification || isRead(notification)) return;
  readIds.add(notification.id);
  saveReadIds();
  render();
}

async function initNotifications() {
  user = await LFSession.requireUser();
  if (!user) return;
  try {
    readIds = new Set(JSON.parse(localStorage.getItem(storageKey()) || "[]"));
    const response = await fetch("/api/my/notifications", { headers: LFSession.authHeaders() });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not load notifications.");
    notifications = Array.isArray(data) ? data : [];
    render();
  } catch (error) {
    const message = document.getElementById("notificationMessage");
    message.classList.add("error");
    message.textContent = error.message === "Failed to fetch" ? "Could not reach the server. Make sure the app is running." : error.message;
  }
}

document.getElementById("tabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-tab]");
  if (!button) return;
  currentTab = button.dataset.tab;
  render();
});

const list = document.getElementById("list");
list.addEventListener("click", (event) => {
  const row = event.target.closest(".notification-item");
  if (row) markOneRead(row);
});
list.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const row = event.target.closest(".notification-item");
  if (!row) return;
  event.preventDefault();
  markOneRead(row);
});

document.getElementById("markAll").addEventListener("click", () => {
  notifications.filter((notification) => currentTab === "all" || notification.group === currentTab)
    .forEach((notification) => readIds.add(notification.id));
  saveReadIds();
  render();
  LFToast.show("Notifications marked as read.");
});

initNotifications();
