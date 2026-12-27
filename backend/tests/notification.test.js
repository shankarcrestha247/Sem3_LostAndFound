// Notifications tests: node backend/tests/notification.test.js
const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const model = require('../src/models/notificationModel');
const routes = require('../src/routes/notificationRoutes');

const tempFile = path.join(os.tmpdir(), 'lf-notif-' + Date.now() + '.json');
model.useFile(tempFile);
const mine = (category, title) => model.createNotification({ userEmail: 'Me@Example.com', category, title, message: 'x' });
const n1 = mine('claims', 'Claim Approved');
mine('claims', 'Claim Under Review');
mine('items', 'Item Match Found');
model.createNotification({ userEmail: 'other@example.com', category: 'claims', title: 'Not mine', message: 'x' });
model.createNotification({ category: 'system', title: 'System Update', message: 'x' });

const app = express();
app.use(express.json());
app.use('/api/notifications', routes);

let passed = 0, failed = 0;
const ok = (c, name) => { c ? (passed++, console.log('PASS', name)) : (failed++, console.log('FAIL', name)); };

const server = app.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port + '/api/notifications';
  const me = { 'x-user-email': 'me@example.com' };
  const send = (method, url, headers) => fetch(base + url, { method, headers });
  try {
    let r = await send('GET', '', {});
    ok(r.status === 401, 'list: not logged in -> 401');
    r = await send('GET', '', me);
    let j = await r.json();
    ok(j.counts.all === 4 && j.counts.claims === 2 && j.counts.items === 1 && j.counts.system === 1, 'list: tab counts (mine + system-wide, not other people\'s)');
    ok(j.unread === 4 && !j.notifications.some((n) => n.title === 'Not mine'), 'list: 4 unread, other person\'s hidden');
    r = await send('GET', '?category=claims', me); j = await r.json();
    ok(j.notifications.length === 2 && j.counts.all === 4, 'list: filter category=claims keeps tab counts');
    r = await send('GET', '?category=bad', me);
    ok(r.status === 400, 'list: bad category -> 400');

    r = await send('PATCH', '/' + n1.id + '/read', me);
    ok(r.status === 200, 'read one: -> 200');
    r = await send('GET', '', me); j = await r.json();
    ok(j.unread === 3 && j.notifications.find((n) => n.id === n1.id).read === true, 'read one: unread goes 4 -> 3');
    r = await send('PATCH', '/NOPE/read', me);
    ok(r.status === 404, 'read one: unknown id -> 404');

    r = await send('PATCH', '/read-all', me);
    ok(r.status === 200, 'read all: -> 200');
    r = await send('GET', '', me); j = await r.json();
    ok(j.unread === 0, 'read all: unread is 0');
    r = await send('GET', '', { 'x-user-email': 'newperson@example.com' }); j = await r.json();
    ok(j.unread === 1, 'read all: system notice is still unread for another person');
  } finally {
    fs.rmSync(tempFile, { force: true });
    server.close();
    console.log(`\n${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
  }
});