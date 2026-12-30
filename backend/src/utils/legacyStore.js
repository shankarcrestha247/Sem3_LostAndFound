// Shared JSON-file storage + upload folders (reports, ownership claims, users)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
export const DATA_FILE = path.join(DATA_DIR, 'reports.json');
export const CLAIMS_FILE = path.join(DATA_DIR, 'claims.json');
export const USERS_FILE = path.join(DATA_DIR, 'users.json');
export const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
[DATA_FILE, CLAIMS_FILE, USERS_FILE].forEach((f) => { if (!fs.existsSync(f)) fs.writeFileSync(f, '[]'); });

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

export const readReports = () => read(DATA_FILE);
export const writeReports = (r) => write(DATA_FILE, r);
export const readClaims = () => read(CLAIMS_FILE);
export const writeClaims = (c) => write(CLAIMS_FILE, c);
export const readUsers = () => read(USERS_FILE);
export const writeUsers = (u) => write(USERS_FILE, u);
