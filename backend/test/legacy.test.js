// Legacy integration tests: node backend/test/legacy.test.js
import fs from 'node:fs';
import path from 'node:path';
import app from '../legacyServer.js';
import { DATA_FILE, CLAIMS_FILE, USERS_FILE, UPLOAD_DIR, readUsers, readClaims, writeUsers } from '../src/utils/legacyStore.js';
import { hashPassword, verifyPassword } from '../src/utils/legacyAuth.js';

process.env.DEV_RESET_LINK = 'true'; // lets tests read the reset link from the response
process.env.APP_URL = 'http://localhost:5000';
let passed = 0, failed = 0;
const testUploads = new Set();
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
  const backup = [fs.readFileSync(DATA_FILE, 'utf8'), fs.readFileSync(CLAIMS_FILE, 'utf8'), fs.readFileSync(USERS_FILE, 'utf8')];
  try {
    let r, j;
    // ---- account registration and login ----
    const accountEmail = `login-test-${Date.now()}@example.com`;
    const accountPassword = 'SecurePass1!';
    r = await json(base, '/api/auth/register', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Login Test', email: accountEmail, password: accountPassword }),
    }); j = await r.json();
    ok(r.status === 201 && j.user.email === accountEmail && !j.user.passwordHash, 'register: valid account created without exposing password fields');
    r = await json(base, '/api/auth/register', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Login Test', email: accountEmail, password: accountPassword }),
    }); j = await r.json();
    ok(r.status === 409, 'register: duplicate email rejected');
    r = await json(base, '/api/auth/login', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: accountEmail, password: 'wrong-password' }),
    });
    ok(r.status === 401, 'login: incorrect password rejected');
    r = await json(base, '/api/auth/login', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: accountEmail, password: accountPassword }),
    }); j = await r.json();
    const authToken = j.token;
    ok(r.status === 200 && authToken && j.user.email === accountEmail, 'login: valid account receives a session token');
    r = await json(base, '/api/auth/me', { headers: { authorization: `Bearer ${authToken}` } }); j = await r.json();
    ok(r.status === 200 && j.user.email === accountEmail, 'session: valid token returns the signed-in user');
    r = await json(base, '/api/auth/me', { headers: { authorization: 'Bearer invalid.token' } });
    ok(r.status === 401, 'session: invalid token rejected');
    r = await json(base, '/api/my/reports');
    ok(r.status === 401, 'my reports: sign-in required');
    r = await send(base, '/api/reports', { ...valid, contactEmail: accountEmail });
    ok(r.status === 201, 'my reports: test report created');
    r = await json(base, '/api/my/reports', { headers: { authorization: `Bearer ${authToken}` } }); j = await r.json();
    ok(r.status === 200 && j.length === 1 && j[0].contactEmail === undefined, 'my reports: account sees its report without private contact fields');
    r = await json(base, '/login/login.html');
    ok(r.status === 200 && (await r.text()).includes('login.js'), 'page: login is served by the main app');
    r = await json(base, '/register/register.html');
    ok(r.status === 200 && (await r.text()).includes('register.js'), 'page: registration is served by the main app');
    r = await json(base, '/dashboard.html'); j = await r.text();
    ok(r.status === 200 && j.includes('dashboard.js') && j.includes('lostShelf') && j.includes('foundShelf') && !j.includes('data-shelf-count=') && j.includes('id="lostShelfTitle">Recently lost') && j.includes('id="foundShelfTitle">Recently found') && j.includes('Browse recently found items') && j.includes('nav-cta') && j.includes('report.html?type=lost') && j.includes('report.html?type=found'), 'page: dashboard has centered item shelves without a count label and direct report actions');
    r = await json(base, '/mylisting/mylisting.html'); j = await r.text();
    ok(r.status === 200 && j.includes('id="cards"') && j.includes('mylisting.js'), 'page: my listings renders report cards');
    r = await fetch(base + '/', { redirect: 'manual' });
    ok(r.status === 302 && r.headers.get('location') === '/login/login.html', 'page: opening the site starts at login');
    r = await json(base, '/login/login.css');
    ok(r.status === 200 && (await r.text()).includes('.hero-copy'), 'page: refreshed login styles are served');
    r = await json(base, '/register/register.css');
    ok(r.status === 200 && (await r.text()).includes('.signup-wrapper'), 'page: refreshed registration styles are served');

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
    if (j.report && j.report.image) testUploads.add(path.basename(j.report.image));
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
    const uploadedClaim = readClaims().find((entry) => entry.id === j.claim?.id);
    if (uploadedClaim && uploadedClaim.image) testUploads.add(path.basename(uploadedClaim.image));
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

    // ---- Sprint 4: forgot password ----
    const OLD_PW = 'OldPass1!', NEW_PW = 'NewPass2@';
    writeUsers([
      { id: 'US-1', email: 'ana@example.com', ...hashPassword(OLD_PW) },
      { id: 'US-2', email: 'ben@example.com', ...hashPassword(OLD_PW) },
      { id: 'US-3', email: 'cy@example.com', ...hashPassword(OLD_PW) },
      { id: 'US-4', email: 'dee@example.com', ...hashPassword(OLD_PW) },
    ]);
    const postJson = (route, body) => json(base, route, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const forgot = (email) => postJson('/api/auth/forgot-password', { email });
    const tokenOf = (link) => new URL(link).searchParams.get('token');
    const userOf = (email) => readUsers().find((u) => u.email === email);

    r = await forgot('not-an-email'); j = await r.json();
    ok(r.status === 400 && j.errors.email, 'forgot: invalid email -> 400');
    r = await forgot('nobody@example.com'); const unknownBody = await r.json();
    ok(r.status === 200 && unknownBody.success && !('devResetLink' in unknownBody), 'forgot: unknown email -> 200, no link');
    r = await forgot('ana@example.com'); j = await r.json();
    ok(r.status === 200 && j.message === unknownBody.message, 'forgot: same message for known and unknown email');
    ok(/\/login\/forgot-password\.html\?token=[a-f0-9]{64}$/.test(j.devResetLink), 'forgot: reset link has a 64-char token');
    const tokenAna = tokenOf(j.devResetLink);
    const stored = userOf('ana@example.com');
    ok(stored.resetTokenHash && stored.resetTokenHash !== tokenAna && !JSON.stringify(stored).includes(tokenAna), 'forgot: only a hash of the token is stored');
    ok(stored.resetExpires > Date.now() && stored.resetExpires <= Date.now() + 15 * 60 * 1000 + 1000, 'forgot: link expires within 15 minutes');

    r = await json(base, '/api/auth/reset-password/' + tokenAna);
    ok(r.status === 200, 'reset: valid token accepted by the page check');
    r = await json(base, '/api/auth/reset-password/' + 'a'.repeat(64));
    ok(r.status === 400, 'reset: unknown token rejected by the page check');
    r = await json(base, '/api/auth/reset-password/not-a-token');
    ok(r.status === 400, 'reset: malformed token rejected');

    r = await postJson('/api/auth/reset-password', { token: 'b'.repeat(64), newPassword: NEW_PW, confirmPassword: NEW_PW }); j = await r.json();
    ok(r.status === 400 && /invalid or has expired/.test(j.message), 'reset: unknown token -> 400');
    r = await postJson('/api/auth/reset-password', { token: tokenAna, newPassword: NEW_PW, confirmPassword: 'Different3#' }); j = await r.json();
    ok(r.status === 400 && j.errors.confirmPassword === 'Passwords do not match.', 'reset: mismatch -> 400');
    const weak = [['Sh0rt!', /8 characters/], ['alllower1!', /uppercase/], ['ALLUPPER1!', /lowercase/], ['NoDigits!!', /number/], ['NoSpecial12', /special/]];
    let weakOk = true;
    for (const [pw, re] of weak) {
      r = await postJson('/api/auth/reset-password', { token: tokenAna, newPassword: pw, confirmPassword: pw }); j = await r.json();
      if (!(r.status === 400 && re.test(j.errors.newPassword))) weakOk = false;
    }
    ok(weakOk, 'reset: each weak-password rule -> 400');
    r = await postJson('/api/auth/reset-password', { token: tokenAna, newPassword: OLD_PW, confirmPassword: OLD_PW }); j = await r.json();
    ok(r.status === 400 && /different/.test(j.errors.newPassword), 'reset: same as old password -> 400');
    ok(verifyPassword(OLD_PW, userOf('ana@example.com')), 'reset: failed attempts leave the password unchanged');

    r = await postJson('/api/auth/reset-password', { token: tokenAna, newPassword: NEW_PW, confirmPassword: NEW_PW }); j = await r.json();
    ok(r.status === 200 && j.success, 'reset: valid token + strong password -> 200');
    const after = userOf('ana@example.com');
    ok(verifyPassword(NEW_PW, after) && !verifyPassword(OLD_PW, after), 'reset: new password works, old one does not');
    ok(!('resetTokenHash' in after) && !('resetExpires' in after) && after.passwordChangedAt, 'reset: token cleared and change time saved');
    ok(after.passwordHash !== NEW_PW && !JSON.stringify(after).includes(NEW_PW), 'reset: password is stored hashed');
    r = await postJson('/api/auth/reset-password', { token: tokenAna, newPassword: 'Another3#x', confirmPassword: 'Another3#x' });
    ok(r.status === 400, 'reset: a link cannot be used twice');

    // expired link
    r = await forgot('ben@example.com'); j = await r.json();
    const tokenBen = tokenOf(j.devResetLink);
    const users = readUsers(); users.find((u) => u.email === 'ben@example.com').resetExpires = Date.now() - 1000; writeUsers(users);
    r = await postJson('/api/auth/reset-password', { token: tokenBen, newPassword: NEW_PW, confirmPassword: NEW_PW });
    ok(r.status === 400, 'reset: expired link -> 400');
    r = await json(base, '/api/auth/reset-password/' + tokenBen);
    ok(r.status === 400, 'reset: expired link rejected by the page check');

    // a newer request replaces the older link
    r = await forgot('cy@example.com'); j = await r.json(); const first = tokenOf(j.devResetLink);
    r = await forgot('cy@example.com'); j = await r.json(); const second = tokenOf(j.devResetLink);
    r = await postJson('/api/auth/reset-password', { token: first, newPassword: NEW_PW, confirmPassword: NEW_PW });
    ok(r.status === 400, 'forgot: a newer request invalidates the older link');
    r = await postJson('/api/auth/reset-password', { token: second, newPassword: NEW_PW, confirmPassword: NEW_PW });
    ok(r.status === 200, 'forgot: the newest link works');

    // rate limit: 5 per email, even for unknown emails
    let last;
    for (let i = 0; i < 6; i++) last = await forgot('spam@example.com');
    ok(last.status === 429, 'forgot: 6th request in a row -> 429');
    r = await forgot('dee@example.com');
    ok(r.status === 200, 'forgot: limit is per email');
  } finally {
    fs.writeFileSync(DATA_FILE, backup[0]);
    fs.writeFileSync(CLAIMS_FILE, backup[1]);
    fs.writeFileSync(USERS_FILE, backup[2]);
    testUploads.forEach((file) => {
      const fullPath = path.join(UPLOAD_DIR, file);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    });
    console.log(`\n${passed} passed, ${failed} failed`);
    server.close(); process.exit(failed ? 1 : 0);
  }
});
