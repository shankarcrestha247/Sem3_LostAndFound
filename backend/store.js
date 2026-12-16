// Shared JSON-file storage + upload folders (used by lost and found reports)
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'reports.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');

const readReports = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeReports = (reports) => fs.writeFileSync(DATA_FILE, JSON.stringify(reports, null, 2));

module.exports = { DATA_FILE, UPLOAD_DIR, readReports, writeReports };
