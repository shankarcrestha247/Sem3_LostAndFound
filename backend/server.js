const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { UPLOAD_DIR, readReports, writeReports, readClaims, writeClaims } = require('./store');
const { CATEGORIES, DETAIL_TYPES, validateLost, validateFound, validateClaim } = require('./validators');

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- Image upload ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) =>
      cb(null, Date.now() + '-' + crypto.randomBytes(4).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) ? cb(null, true) : cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed')),
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------- Helpers ----------
const rid = (prefix) => prefix + crypto.randomBytes(3).toString('hex').toUpperCase();
const dropFile = (file) => { if (file) fs.unlink(file.path, () => {}); };

// What everyone may see: never the private question or the reporter's contact details
const publicView = (r) => {
  const { verificationQuestion, contactEmail, contactPhone, ...rest } = r;
  return rest;
};

// Until login is merged, the finder identifies themselves with the x-user-email header
const actorEmail = (req) => (req.get('x-user-email') || '').trim().toLowerCase();
const isOwner = (req, item) => actorEmail(req) !== '' && actorEmail(req) === item.contactEmail.toLowerCase();

// ---------- Shared handler: creates a lost or found report ----------
function createReport(type, validate, idPrefix) {
  return (req, res) => {
    const errors = validate(req.body);
    if (Object.keys(errors).length) {
      dropFile(req.file);
      return res.status(400).json({ success: false, errors });
    }
    const b = req.body;
    const report = {
      id: rid(idPrefix),
      type,
      status: 'Open',
      itemName: b.itemName.trim(),
      category: b.category.trim(),
      location: b.location.trim(),
      date: b.date,
      description: b.description.trim(),
      contactName: b.contactName.trim(),
      contactEmail: b.contactEmail.trim(),
      contactPhone: (b.contactPhone || '').trim(),
      image: req.file ? '/uploads/' + req.file.filename : null,
      createdAt: new Date().toISOString(),
    };
    if (type === 'found') {
      report.storedAt = (b.storedAt || '').trim();
      report.verificationQuestion = b.verificationQuestion.trim();
    }
    const all = readReports();
    all.push(report);
    writeReports(all);
    res.status(201).json({ success: true, report }); // the reporter gets the full record back
  };
}

function listReports(req, res, forcedType) {
  let list = readReports();
  const type = forcedType || req.query.type;
  const { category, q } = req.query;
  if (type) list = list.filter((r) => r.type === type);
  if (category) list = list.filter((r) => r.category === category);
  if (q) list = list.filter((r) => (r.itemName + r.description + r.location).toLowerCase().includes(String(q).toLowerCase()));
  res.json(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(publicView));
}

const findFound = (id) => readReports().find((x) => x.id === id && x.type === 'found');

// ---------- Routes: reports ----------
app.post('/api/reports', upload.single('image'), createReport('lost', validateLost, 'LF-'));
app.get('/api/reports', (req, res) => listReports(req, res));
app.post('/api/found', upload.single('image'), createReport('found', validateFound, 'FD-'));
app.get('/api/found', (req, res) => listReports(req, res, 'found'));

app.get('/api/reports/:id', (req, res) => {
  const r = readReports().find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ success: false, message: 'Report not found' });
  res.json(publicView(r));
});

app.get('/api/categories', (req, res) => res.json(CATEGORIES));
app.get('/api/detail-types', (req, res) => res.json(DETAIL_TYPES));

// ---------- Routes: private ownership verification (Sprint 4) ----------
// Claimant asks for the finder's private question
app.get('/api/found/:id/verification', (req, res) => {
  const item = findFound(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Found item not found' });
  if (item.status === 'Claimed') return res.status(409).json({ success: false, message: 'This item has already been claimed' });
  res.json({ id: item.id, itemName: item.itemName, question: item.verificationQuestion || 'Describe a unique detail of this item' });
});

// Claimant submits their answer (+ optional proof photo)
app.post('/api/found/:id/claims', upload.single('image'), (req, res) => {
  const item = findFound(req.params.id);
  if (!item) { dropFile(req.file); return res.status(404).json({ success: false, message: 'Found item not found' }); }

  const errors = validateClaim(req.body);
  const email = (req.body.claimantEmail || '').trim().toLowerCase();
  if (!errors.claimantEmail && email === item.contactEmail.toLowerCase()) errors.claimantEmail = 'You cannot claim an item you reported yourself';
  if (Object.keys(errors).length) { dropFile(req.file); return res.status(400).json({ success: false, errors }); }

  if (item.status === 'Claimed') { dropFile(req.file); return res.status(409).json({ success: false, message: 'This item has already been claimed' }); }

  const claims = readClaims();
  if (claims.some((c) => c.itemId === item.id && c.claimantEmail === email && c.status !== 'Declined')) {
    dropFile(req.file);
    return res.status(409).json({ success: false, message: 'You have already submitted a claim for this item' });
  }

  const claim = {
    id: rid('CL-'),
    itemId: item.id,
    claimantEmail: email,
    detailType: req.body.detailType.trim(),
    answer: req.body.answer.trim(),
    image: req.file ? '/uploads/' + req.file.filename : null,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };
  claims.push(claim);
  writeClaims(claims);

  const reports = readReports();
  reports.find((r) => r.id === item.id).status = 'Pending';
  writeReports(reports);

  res.status(201).json({ success: true, claim: { id: claim.id, itemId: claim.itemId, status: claim.status } });
});

// Finder reviews claims on their item (claimant email stays hidden until approved)
app.get('/api/found/:id/claims', (req, res) => {
  const item = findFound(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Found item not found' });
  if (!isOwner(req, item)) return res.status(403).json({ success: false, message: 'Only the finder can view claims' });
  const list = readClaims().filter((c) => c.itemId === item.id).map((c) => ({
    id: c.id, itemId: c.itemId, question: item.verificationQuestion, detailType: c.detailType,
    answer: c.answer, image: c.image, status: c.status, createdAt: c.createdAt,
    ...(c.status === 'Approved' ? { claimantEmail: c.claimantEmail } : {}),
  }));
  res.json(list);
});

// Finder approves or declines a claim
app.patch('/api/claims/:id', (req, res) => {
  const claims = readClaims();
  const claim = claims.find((c) => c.id === req.params.id);
  if (!claim) return res.status(404).json({ success: false, message: 'Claim not found' });
  const reports = readReports();
  const item = reports.find((r) => r.id === claim.itemId);
  if (!isOwner(req, item)) return res.status(403).json({ success: false, message: 'Only the finder can decide on claims' });

  const decision = req.body && req.body.decision;
  if (!['approve', 'decline'].includes(decision)) return res.status(400).json({ success: false, message: 'decision must be "approve" or "decline"' });
  if (claim.status !== 'Pending') return res.status(409).json({ success: false, message: 'This claim has already been decided' });

  if (decision === 'approve') {
    claim.status = 'Approved';
    item.status = 'Claimed';
    claims.filter((c) => c.itemId === item.id && c.id !== claim.id && c.status === 'Pending').forEach((c) => { c.status = 'Declined'; });
  } else {
    claim.status = 'Declined';
    if (!claims.some((c) => c.itemId === item.id && c.status === 'Pending')) item.status = 'Open';
  }
  writeClaims(claims);
  writeReports(reports);
  res.json({ success: true, claim: { id: claim.id, status: claim.status, ...(claim.status === 'Approved' ? { claimantEmail: claim.claimantEmail } : {}) }, itemStatus: item.status });
});

// ---------- Error handler (multer + others) ----------
app.use((err, req, res, next) => {
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 5 MB' : err.message;
  res.status(400).json({ success: false, errors: { image: msg } });
});

if (require.main === module) app.listen(PORT, () => console.log(`Lost & Found running on http://localhost:${PORT}`));
module.exports = app;
