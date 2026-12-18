// Sprint 1-4 tests: node backend/test.js
const app = require('./server');
const fs = require('fs'), path = require('path');
const { DATA_FILE, CLAIMS_FILE, UPLOAD_DIR } = require('./store');
let passed = 0, failed = 0;
const ok = (c, name) => { c ? (passed++, console.log('PASS', name)) : (failed++, console.log('FAIL', name)); };

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const valid = { itemName: 'Black handbag', category: 'Bags', location: 'Ratnapark', date: '2026-12-01', description: 'Black leather handbag with two buckles', contactName: 'Pranik', contactEmail: 'p@example.com' };
const found = { ...valid, itemName: 'Blue umbrella', category: 'Accessories', description: 'Blue folding umbrella found on the bench', storedAt: 'Security desk', verificationQuestion: 'Where is the scratch mark?', contactEmail: 'finder@example.com' };
const claim = { detailType: 'Unique mark or damage', answer: 'On the left handle', claimantEmail: 'owner@example.com' };

const send = (base, route, fields, file, method = 'POST') => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
  if (file) fd.append('image', file.blob, file.name);
  return fetch(base + route, { method, body: fd });
};
const json = (base, route, opts = {}) => fetch(base + route, opts);
const asFinder = { 'x-user-email': 'finder@example.com' };

const server = app.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port;
  const backup = [fs.readFileSync(DATA_FILE, 'utf8'), fs.readFileSync(CLAIMS_FILE, 'utf8')];
  try {
    let r, j;
    // ---- Sprint 1: lost reports ----
    r = await send(base, '/api/reports', valid); j = await r.json();
    ok(r.status === 201 && j.report.id.startsWith('LF-') && j.report.status === 'Open', 'lost: valid report -> 201 + Open + ID');
    r = await send(base, '/api/reports', { ...valid, itemName: '' }); j = await r.json();
    ok(r.status === 400 && j.errors.itemName, 'lost: missing item name -> 400');
    r = await send(base, '/api/reports', { ...valid, contactEmail: 'bad' }); j = await r.json();
    ok(r.status === 400 && j.errors.contactEmail, 'lost: invalid email -> 400');
    r = await send(base, '/api/reports', { ...valid, date: '2999-01-01' }); j = await r.json();
    ok(r.status === 400 && j.errors.date, 'lost: future date -> 400');
    r = await send(base, '/api/reports', valid, { blob: new Blob(['x'], { type: 'text/plain' }), name: 'a.txt' }); j = await r.json();
    ok(r.status === 400 && j.errors.image, 'lost: non-image upload -> 400');
    r = await send(base, '/api/reports', valid, { blob: new Blob([png], { type: 'image/png' }), name: 'a.png' }); j = await r.json();
    ok(r.status === 201 && j.report.image, 'lost: image upload -> 201');
    r = await json(base, '/api/reports/NOPE');
    ok(r.status === 404, 'unknown id -> 404');

    // ---- Sprint 2: found reports ----
    r = await send(base, '/api/found', found); j = await r.json();
    ok(r.status === 201 && j.report.id.startsWith('FD-') && j.report.type === 'found' && j.report.storedAt === 'Security desk', 'found: valid report -> 201 + FD- ID');
    const itemId = j.report.id;
    r = await send(base, '/api/found', { ...found, location: '' }); j = await r.json();
    ok(r.status === 400 && j.errors.location, 'found: missing location -> 400');
    r = await send(base, '/api/found', { ...found, date: '2999-01-01' }); j = await r.json();
    ok(r.status === 400 && j.errors.date, 'found: future date -> 400');
    r = await json(base, '/api/found'); j = await r.json();
    ok(r.status === 200 && j.length >= 1 && j.every((x) => x.type === 'found'), 'GET /api/found returns only found reports');

    // ---- Sprint 4: private ownership verification ----
    r = await send(base, '/api/found', { ...found, verificationQuestion: '' }); j = await r.json();
    ok(r.status === 400 && j.errors.verificationQuestion, 'found: missing verification question -> 400');
    r = await send(base, '/api/found', { ...found, verificationQuestion: 'x'.repeat(151) }); j = await r.json();
    ok(r.status === 400 && j.errors.verificationQuestion, 'found: question over 150 chars -> 400');

    r = await json(base, '/api/found'); j = await r.json();
    ok(j.every((x) => !('verificationQuestion' in x) && !('contactEmail' in x) && !('contactPhone' in x)), 'public list hides question and contact details');
    r = await json(base, '/api/reports/' + itemId); j = await r.json();
    ok(r.status === 200 && !('verificationQuestion' in j) && !('contactEmail' in j), 'public single report hides question and contact details');

    r = await json(base, `/api/found/${itemId}/verification`); j = await r.json();
    ok(r.status === 200 && j.question === 'Where is the scratch mark?', 'claimant can fetch the private question');
    r = await json(base, '/api/found/FD-NOPE/verification');
    ok(r.status === 404, 'verification: unknown item -> 404');

    r = await send(base, `/api/found/${itemId}/claims`, { ...claim, answer: 'a' }); j = await r.json();
    ok(r.status === 400 && j.errors.answer, 'claim: too short answer -> 400');
    r = await send(base, `/api/found/${itemId}/claims`, { ...claim, claimantEmail: 'nope' }); j = await r.json();
    ok(r.status === 400 && j.errors.claimantEmail, 'claim: invalid email -> 400');
    r = await send(base, `/api/found/${itemId}/claims`, { ...claim, detailType: 'Bogus' }); j = await r.json();
    ok(r.status === 400 && j.errors.detailType, 'claim: invalid detail type -> 400');
    r = await send(base, `/api/found/${itemId}/claims`, { ...claim, claimantEmail: 'FINDER@example.com' }); j = await r.json();
    ok(r.status === 400 && j.errors.claimantEmail, 'claim: finder cannot claim own item -> 400');
    r = await send(base, `/api/found/${itemId}/claims`, claim, { blob: new Blob(['x'], { type: 'text/plain' }), name: 'a.txt' }); j = await r.json();
    ok(r.status === 400 && j.errors.image, 'claim: non-image proof -> 400');
    r = await send(base, '/api/found/FD-NOPE/claims', claim);
    ok(r.status === 404, 'claim: unknown item -> 404');

    r = await send(base, `/api/found/${itemId}/claims`, claim, { blob: new Blob([png], { type: 'image/png' }), name: 'proof.png' }); j = await r.json();
    ok(r.status === 201 && j.claim.status === 'Pending' && j.claim.id.startsWith('CL-') && !('answer' in j.claim), 'claim: valid claim with photo -> 201 Pending');
    const claim1 = j.claim.id;
    r = await json(base, '/api/reports/' + itemId); j = await r.json();
    ok(j.status === 'Pending', 'item status becomes Pending after a claim');
    r = await send(base, `/api/found/${itemId}/claims`, claim); j = await r.json();
    ok(r.status === 409, 'claim: duplicate from same email -> 409');
    r = await send(base, `/api/found/${itemId}/claims`, { ...claim, claimantEmail: 'second@example.com', answer: 'Right handle' }); j = await r.json();
    ok(r.status === 201, 'claim: second claimant allowed');
    const claim2 = j.claim.id;

    r = await json(base, `/api/found/${itemId}/claims`);
    ok(r.status === 403, 'finder claims: no identity -> 403');
    r = await json(base, `/api/found/${itemId}/claims`, { headers: { 'x-user-email': 'owner@example.com' } });
    ok(r.status === 403, 'finder claims: other user -> 403');
    r = await json(base, `/api/found/${itemId}/claims`, { headers: asFinder }); j = await r.json();
    ok(r.status === 200 && j.length === 2 && j[0].answer && j[0].question === 'Where is the scratch mark?' && j.every((c) => !('claimantEmail' in c)), 'finder sees question + answers, claimant email hidden while pending');

    r = await json(base, `/api/claims/${claim1}`, { method: 'PATCH', headers: { 'content-type': 'application/json', 'x-user-email': 'owner@example.com' }, body: JSON.stringify({ decision: 'approve' }) });
    ok(r.status === 403, 'decision: non-finder -> 403');
    r = await json(base, `/api/claims/${claim1}`, { method: 'PATCH', headers: { 'content-type': 'application/json', ...asFinder }, body: JSON.stringify({ decision: 'maybe' }) });
    ok(r.status === 400, 'decision: invalid value -> 400');
    r = await json(base, `/api/claims/${claim1}`, { method: 'PATCH', headers: { 'content-type': 'application/json', ...asFinder }, body: JSON.stringify({ decision: 'approve' }) }); j = await r.json();
    ok(r.status === 200 && j.claim.status === 'Approved' && j.claim.claimantEmail === 'owner@example.com' && j.itemStatus === 'Claimed', 'approve: claim Approved, email revealed, item Claimed');
    r = await json(base, `/api/found/${itemId}/claims`, { headers: asFinder }); j = await r.json();
    ok(j.find((c) => c.id === claim2).status === 'Declined', 'approve: other pending claims auto-declined');
    r = await json(base, `/api/claims/${claim1}`, { method: 'PATCH', headers: { 'content-type': 'application/json', ...asFinder }, body: JSON.stringify({ decision: 'decline' }) });
    ok(r.status === 409, 'decision: already decided -> 409');
    r = await send(base, `/api/found/${itemId}/claims`, { ...claim, claimantEmail: 'late@example.com' });
    ok(r.status === 409, 'claim on a Claimed item -> 409');
    r = await json(base, `/api/found/${itemId}/verification`);
    ok(r.status === 409, 'verification on a Claimed item -> 409');

    // decline path reopens the item
    r = await send(base, '/api/found', { ...found, itemName: 'Red scarf' }); j = await r.json();
    const item2 = j.report.id;
    r = await send(base, `/api/found/${item2}/claims`, claim); j = await r.json();
    const c3 = j.claim.id;
    r = await json(base, `/api/claims/${c3}`, { method: 'PATCH', headers: { 'content-type': 'application/json', ...asFinder }, body: JSON.stringify({ decision: 'decline' }) }); j = await r.json();
    ok(r.status === 200 && j.claim.status === 'Declined' && j.itemStatus === 'Open' && !('claimantEmail' in j.claim), 'decline: item goes back to Open, email stays hidden');
  } finally {
    fs.writeFileSync(DATA_FILE, backup[0]);
    fs.writeFileSync(CLAIMS_FILE, backup[1]);
    fs.readdirSync(UPLOAD_DIR).forEach((f) => fs.unlinkSync(path.join(UPLOAD_DIR, f)));
    console.log(`\n${passed} passed, ${failed} failed`);
    server.close(); process.exit(failed ? 1 : 0);
  }
});
