async function updateNotificationBadges() {
  const token = sessionStorage.getItem("lf_auth_token");
  if (!token) return;
  try {
    const user = JSON.parse(sessionStorage.getItem("lf_user") || "null");
    if (!user?.id) return;
    const response = await fetch("/api/my/notifications", { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) return;
    const notifications = await response.json();
    const read = new Set(JSON.parse(localStorage.getItem(`lf_read_notifications_${user.id}`) || "[]"));
    const unreadCount = notifications.filter((notification) => !read.has(notification.id)).length;
    document.querySelectorAll("[data-notification-count]").forEach((badge) => {
      badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
      badge.hidden = unreadCount === 0;
    });
    document.querySelectorAll("[data-notifications-link]").forEach((link) => {
      const label = unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications";
      link.setAttribute("aria-label", label);
      link.title = label;
    });
  } catch {
    // Keep navigation usable when notifications are unavailable.
  }
}

document.addEventListener("lf-notifications-read-change", updateNotificationBadges);
updateNotificationBadges();
