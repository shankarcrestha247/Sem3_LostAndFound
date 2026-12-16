// Sprint 1 + 2 tests: node backend/test.js
const app = require('./server');
const fs = require('fs'), path = require('path');
let passed = 0, failed = 0;
const ok = (c, name) => { c ? (passed++, console.log('PASS', name)) : (failed++, console.log('FAIL', name)); };

const valid = { itemName: 'Black handbag', category: 'Bags', location: 'Ratnapark', date: '2026-12-01', description: 'Black leather handbag with two buckles', contactName: 'Pranik', contactEmail: 'p@example.com' };
const postTo = (base, route, fields, file) => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
  if (file) fd.append('image', file.blob, file.name);
  return fetch(base + route, { method: 'POST', body: fd });
};
const post = (base, fields, file) => postTo(base, '/api/reports', fields, file);
const found = { ...valid, itemName: 'Blue umbrella', category: 'Accessories', description: 'Blue folding umbrella found on the bench', storedAt: 'Security desk' };

const server = app.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port;
  const dataFile = path.join(__dirname, 'data', 'reports.json');
  const backup = fs.readFileSync(dataFile, 'utf8');
  try {
    let r = await post(base, valid);
    let j = await r.json();
    ok(r.status === 201 && j.report.id.startsWith('LF-') && j.report.status === 'Open', 'valid report -> 201 + Open + ID');

    r = await post(base, { ...valid, itemName: '' }); j = await r.json();
    ok(r.status === 400 && j.errors.itemName, 'missing item name -> 400');

    r = await post(base, { ...valid, contactEmail: 'bad' }); j = await r.json();
    ok(r.status === 400 && j.errors.contactEmail, 'invalid email -> 400');

    r = await post(base, { ...valid, date: '2999-01-01' }); j = await r.json();
    ok(r.status === 400 && j.errors.date, 'future date -> 400');

    r = await post(base, valid, { blob: new Blob(['x'], { type: 'text/plain' }), name: 'a.txt' }); j = await r.json();
    ok(r.status === 400 && j.errors.image, 'non-image upload -> 400');

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
    r = await post(base, valid, { blob: new Blob([png], { type: 'image/png' }), name: 'a.png' }); j = await r.json();
    ok(r.status === 201 && j.report.image, 'valid image upload -> 201 with image path');

    r = await fetch(base + '/api/reports?type=lost'); j = await r.json();
    ok(r.status === 200 && j.length >= 2, 'GET list returns reports');

    r = await fetch(base + '/api/reports/NOPE');
    ok(r.status === 404, 'unknown id -> 404');

    // ---- Sprint 2: found reports ----
    r = await postTo(base, '/api/found', found); j = await r.json();
    ok(r.status === 201 && j.report.id.startsWith('FD-') && j.report.type === 'found' && j.report.status === 'Open', 'found report -> 201 + FD- ID + type found');
    ok(j.report.storedAt === 'Security desk', 'found report keeps storedAt');
    const foundId = j.report.id;

    r = await postTo(base, '/api/found', { ...found, location: '' }); j = await r.json();
    ok(r.status === 400 && j.errors.location, 'found: missing location -> 400');

    r = await postTo(base, '/api/found', { ...found, category: 'Nope' }); j = await r.json();
    ok(r.status === 400 && j.errors.category, 'found: invalid category -> 400');

    r = await postTo(base, '/api/found', { ...found, date: '2999-01-01' }); j = await r.json();
    ok(r.status === 400 && j.errors.date, 'found: future date -> 400');

    r = await postTo(base, '/api/found', { ...found, storedAt: 'x'.repeat(101) }); j = await r.json();
    ok(r.status === 400 && j.errors.storedAt, 'found: storedAt too long -> 400');

    r = await postTo(base, '/api/found', found, { blob: new Blob(['x'], { type: 'text/plain' }), name: 'a.txt' }); j = await r.json();
    ok(r.status === 400 && j.errors.image, 'found: non-image upload -> 400');

    r = await postTo(base, '/api/found', found, { blob: new Blob([png], { type: 'image/png' }), name: 'a.png' }); j = await r.json();
    ok(r.status === 201 && j.report.image, 'found: image upload -> 201 with image path');

    r = await fetch(base + '/api/found'); j = await r.json();
    ok(r.status === 200 && j.length >= 2 && j.every((x) => x.type === 'found'), 'GET /api/found returns only found reports');

    r = await fetch(base + '/api/reports?type=lost'); j = await r.json();
    ok(j.every((x) => x.type === 'lost'), 'lost list does not include found reports');

    r = await fetch(base + '/api/reports/' + foundId); j = await r.json();
    ok(r.status === 200 && j.id === foundId, 'GET single found report by id');
  } finally {
    fs.writeFileSync(dataFile, backup);
    fs.readdirSync(path.join(__dirname, 'uploads')).forEach(f => fs.unlinkSync(path.join(__dirname, 'uploads', f)));
    console.log(`\n${passed} passed, ${failed} failed`);
    server.close(); process.exit(failed ? 1 : 0);
  }
});
