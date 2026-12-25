// Shared JSON-file storage + upload folders (reports, ownership claims, users)
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'reports.json');
const CLAIMS_FILE = path.join(DATA_DIR, 'claims.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
[DATA_FILE, CLAIMS_FILE, USERS_FILE].forEach((f) => { if (!fs.existsSync(f)) fs.writeFileSync(f, '[]'); });

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

module.exports = {
  DATA_FILE, CLAIMS_FILE, USERS_FILE, UPLOAD_DIR,
  readReports: () => read(DATA_FILE),
  writeReports: (r) => write(DATA_FILE, r),
  readClaims: () => read(CLAIMS_FILE),
  writeClaims: (c) => write(CLAIMS_FILE, c),
  readUsers: () => read(USERS_FILE),
  writeUsers: (u) => write(USERS_FILE, u),
};
