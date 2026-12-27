// Database for Notifications: saved in backend/data/notifications.json
const fs = require('fs');
const path = require('path');

let file = path.join(__dirname, '..', '..', 'data', 'notifications.json');

// Tests use this to work on a temporary file instead of the real one
const useFile = (f) => { file = f; };

const readAll = () => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, '[]');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};
const writeAll = (list) => fs.writeFileSync(file, JSON.stringify(list, null, 2));

// Notifications of one person, newest first. email '' means a system-wide notice for everyone
const findForUser = (email) =>
  readAll()
    .filter((n) => n.userEmail === email || n.userEmail === '')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

// Saves a new notification. Other features call this, e.g. when a claim is approved
const createNotification = ({ userEmail = '', category, title, message }) => {
  const list = readAll();
  const notification = {
    id: 'N-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    userEmail: String(userEmail).toLowerCase(),
    category, title, message,
    readBy: [],
    createdAt: new Date().toISOString(),
  };
  list.push(notification);
  writeAll(list);
  return notification;
};

const markRead = (ids, email) => {
  const list = readAll();
  list.filter((n) => ids.includes(n.id) && !n.readBy.includes(email)).forEach((n) => n.readBy.push(email));
  writeAll(list);
};

module.exports = { useFile, findForUser, createNotification, markRead };