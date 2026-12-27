// Notifications logic: list (with tab counts), mark one as read, mark all as read
const { emailFromToken } = require('./authController');
const { findForUser, markRead } = require('../models/notificationModel');

const CATEGORIES = ['claims', 'items', 'system'];

// Who is asking: login token first, then the x-user-email header used by older code
const actorEmail = (req) => (emailFromToken(req) || req.get('x-user-email') || '').trim().toLowerCase();

const show = (n, email) => ({
  id: n.id, category: n.category, title: n.title, message: n.message,
  createdAt: n.createdAt, read: n.readBy.includes(email),
});

const getNotifications = (req, res) => {
  const email = actorEmail(req);
  if (!email) return res.status(401).json({ success: false, message: 'Please log in.' });
  const category = req.query.category;
  if (category && !CATEGORIES.includes(category)) {
    return res.status(400).json({ success: false, message: 'category must be claims, items or system.' });
  }
  const all = findForUser(email).map((n) => show(n, email));
  const count = (c) => all.filter((n) => n.category === c).length;
  res.json({
    success: true,
    // Numbers for the tabs: All (6), Claims (3), Items (2), System (1)
    counts: { all: all.length, claims: count('claims'), items: count('items'), system: count('system') },
    unread: all.filter((n) => !n.read).length,
    notifications: category ? all.filter((n) => n.category === category) : all,
  });
};

const readOne = (req, res) => {
  const email = actorEmail(req);
  if (!email) return res.status(401).json({ success: false, message: 'Please log in.' });
  if (!findForUser(email).some((n) => n.id === req.params.id)) {
    return res.status(404).json({ success: false, message: 'Notification not found.' });
  }
  markRead([req.params.id], email);
  res.json({ success: true, message: 'Marked as read.' });
};

const readAllNotifications = (req, res) => {
  const email = actorEmail(req);
  if (!email) return res.status(401).json({ success: false, message: 'Please log in.' });
  markRead(findForUser(email).map((n) => n.id), email);
  res.json({ success: true, message: 'All notifications marked as read.' });
};

module.exports = { getNotifications, readOne, readAllNotifications };