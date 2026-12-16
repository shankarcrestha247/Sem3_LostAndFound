const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { UPLOAD_DIR, readReports, writeReports } = require('./store');
const { CATEGORIES, validateLost, validateFound } = require('./validators');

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

// ---------- Shared handler: creates a lost or found report ----------
function createReport(type, validate, idPrefix) {
  return (req, res) => {
    const errors = validate(req.body);
    if (Object.keys(errors).length) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, errors });
    }
    const b = req.body;
    const report = {
      id: idPrefix + crypto.randomBytes(3).toString('hex').toUpperCase(),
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
    if (type === 'found') report.storedAt = (b.storedAt || '').trim();
    const all = readReports();
    all.push(report);
    writeReports(all);
    res.status(201).json({ success: true, report });
  };
}

function listReports(req, res, forcedType) {
  let list = readReports();
  const type = forcedType || req.query.type;
  const { category, q } = req.query;
  if (type) list = list.filter((r) => r.type === type);
  if (category) list = list.filter((r) => r.category === category);
  if (q) list = list.filter((r) => (r.itemName + r.description + r.location).toLowerCase().includes(String(q).toLowerCase()));
  res.json(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

// ---------- Routes ----------
// Sprint 1: lost reports
app.post('/api/reports', upload.single('image'), createReport('lost', validateLost, 'LF-'));
app.get('/api/reports', (req, res) => listReports(req, res));

// Sprint 2: found reports
app.post('/api/found', upload.single('image'), createReport('found', validateFound, 'FD-'));
app.get('/api/found', (req, res) => listReports(req, res, 'found'));

// Single report (lost or found)
app.get('/api/reports/:id', (req, res) => {
  const r = readReports().find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ success: false, message: 'Report not found' });
  res.json(r);
});

app.get('/api/categories', (req, res) => res.json(CATEGORIES));

// ---------- Error handler (multer + others) ----------
app.use((err, req, res, next) => {
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 5 MB' : err.message;
  res.status(400).json({ success: false, errors: { image: msg } });
});

if (require.main === module) app.listen(PORT, () => console.log(`Lost & Found running on http://localhost:${PORT}`));
module.exports = app;
