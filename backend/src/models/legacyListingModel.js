import { fileURLToPath as __lfFileURLToPath } from "node:url";
import { dirname as __lfDirname } from "node:path";
// Database for My Listings: reads and writes the reports saved in backend/data/reports.json
import fs from 'fs';
import path from 'path';

let reportsFile = path.join(__lfDirname(__lfFileURLToPath(import.meta.url)), '..', '..', 'data', 'reports.json');

// Tests use this to work on a temporary file instead of the real one
const useFile = (file) => { reportsFile = file; };

const readReports = () => {
  fs.mkdirSync(path.dirname(reportsFile), { recursive: true });
  if (!fs.existsSync(reportsFile)) fs.writeFileSync(reportsFile, '[]');
  return JSON.parse(fs.readFileSync(reportsFile, 'utf8'));
};
const writeReports = (reports) => fs.writeFileSync(reportsFile, JSON.stringify(reports, null, 2));

// All reports made by this person (matched by contact email), newest first
const findByOwner = (email, type) =>
  readReports()
    .filter((r) => String(r.contactEmail || '').toLowerCase() === email)
    .filter((r) => !type || r.type === type)
    .reverse();

const findById = (id) => readReports().find((r) => r.id === id);

const updateReport = (id, changes) => {
  const reports = readReports();
  const report = reports.find((r) => r.id === id);
  Object.assign(report, changes);
  writeReports(reports);
  return report;
};

const deleteReport = (id) => writeReports(readReports().filter((r) => r.id !== id));

export { useFile, findByOwner, findById, updateReport, deleteReport };