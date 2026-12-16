const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- Storage (JSON file, no DB setup needed for Sprint 1) ----------
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'reports.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');

const readReports = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeReports = (r) => fs.writeFileSync(DATA_FILE, JSON.stringify(r, null, 2));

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

const CATEGORIES = ['Bags', 'Electronics', 'Documents', 'Keys', 'Clothing', 'Wallets', 'Accessories', 'Other'];

// ---------- Validation ----------
function validate(b) {
  const errors = {};
  const t = (v) => (typeof v === 'string' ? v.trim() : '');
  if (t(b.itemName).length < 2) errors.itemName = 'Item name is required (min 2 characters)';
  if (!CATEGORIES.includes(t(b.category))) errors.category = 'Please choose a category';
  if (t(b.location).length < 2) errors.location = 'Location is required';
  if (!t(b.date) || isNaN(Date.parse(b.date))) errors.date = 'A valid date is required';
  else if (new Date(b.date) > new Date()) errors.date = 'Date cannot be in the future';
  if (t(b.description).length < 10) errors.description = 'Description must be at least 10 characters';
  if (t(b.contactName).length < 2) errors.contactName = 'Your name is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t(b.contactEmail))) errors.contactEmail = 'A valid email is required';
  if (t(b.contactPhone) && !/^[0-9+\-\s()]{7,15}$/.test(t(b.contactPhone))) errors.contactPhone = 'Phone number is invalid';
  return errors;
}

// ---------- Routes ----------
// Submit a lost item report
app.post('/api/reports', upload.single('image'), (req, res) => {
  const errors = validate(req.body);
  if (Object.keys(errors).length) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ success: false, errors });
  }
  const b = req.body;
  const report = {
    id: 'LF-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    type: 'lost',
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
  const all = readReports();
  all.push(report);
  writeReports(all);
  res.status(201).json({ success: true, report });
});

// List reports (optional ?type=lost&category=Bags&q=wallet)
app.get('/api/reports', (req, res) => {
  let list = readReports();
  const { type, category, q } = req.query;
  if (type) list = list.filter((r) => r.type === type);
  if (category) list = list.filter((r) => r.category === category);
  if (q) list = list.filter((r) => (r.itemName + r.description + r.location).toLowerCase().includes(String(q).toLowerCase()));
  res.json(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

// Single report
app.get('/api/reports/:id', (req, res) => {
  const r = readReports().find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ success: false, message: 'Report not found' });
  res.json(r);
});

// Categories for the form dropdown
app.get('/api/categories', (req, res) => res.json(CATEGORIES));

// ---------- Error handler (multer + others) ----------
app.use((err, req, res, next) => {
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 5 MB' : err.message;
  res.status(400).json({ success: false, errors: { image: msg } });
});

if (require.main === module) app.listen(PORT, () => console.log(`Lost & Found running on http://localhost:${PORT}`));
module.exports = app;
