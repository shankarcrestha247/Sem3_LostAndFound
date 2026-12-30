import { fileURLToPath as __lfFileURLToPath } from "node:url";
import { dirname as __lfDirname } from "node:path";
// Database for My Claims: reads and writes backend/data/claims.json and backend/data/reports.json
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__lfDirname(__lfFileURLToPath(import.meta.url)), '..', '..', 'data');
let claimsFile = path.join(DATA_DIR, 'claims.json');
let reportsFile = path.join(DATA_DIR, 'reports.json');

// Tests use this to work on temporary files instead of the real ones
const useFiles = (claims, reports) => { claimsFile = claims; reportsFile = reports; };

const read = (file) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, '[]');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

const readClaims = () => read(claimsFile);
const writeClaims = (claims) => write(claimsFile, claims);
const readReports = () => read(reportsFile);
const writeReports = (reports) => write(reportsFile, reports);

// Claims sent by this person, newest first
const findClaimsByClaimant = (email) =>
  readClaims().filter((c) => String(c.claimantEmail || '').toLowerCase() === email).reverse();

const findClaim = (id) => readClaims().find((c) => c.id === id);
const findReport = (id) => readReports().find((r) => r.id === id);

export { useFiles, readClaims, writeClaims, readReports, writeReports, findClaimsByClaimant, findClaim, findReport };