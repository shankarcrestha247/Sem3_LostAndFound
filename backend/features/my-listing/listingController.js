// My Listings logic: show, edit and delete the reports of the logged-in person
const { emailFromToken } = require('../user-login/authController');
const { findByOwner, findById, updateReport, deleteReport } = require('./listingModel');

const EDITABLE = ['itemName', 'category', 'location', 'date', 'description'];

// Who is asking: login token first, then the x-user-email header used by older code
const actorEmail = (req) => (emailFromToken(req) || req.get('x-user-email') || '').trim().toLowerCase();

// Stops the request unless the person is logged in and owns the report
const ownReport = (req, res) => {
  const email = actorEmail(req);
  if (!email) { res.status(401).json({ success: false, message: 'Please log in.' }); return null; }
  const report = findById(req.params.id);
  if (!report) { res.status(404).json({ success: false, message: 'Listing not found.' }); return null; }
  if (String(report.contactEmail || '').toLowerCase() !== email) {
    res.status(403).json({ success: false, message: 'You can only change your own listings.' });
    return null;
  }
  return report;
};

const getMyListings = (req, res) => {
  const email = actorEmail(req);
  if (!email) return res.status(401).json({ success: false, message: 'Please log in.' });
  const type = req.query.type;
  if (type && !['lost', 'found'].includes(type)) {
    return res.status(400).json({ success: false, message: 'type must be "lost" or "found".' });
  }
  const listings = findByOwner(email, type);
  res.json({ success: true, total: listings.length, listings });
};

const editListing = (req, res) => {
  const report = ownReport(req, res);
  if (!report) return;
  const changes = {};
  for (const field of EDITABLE) {
    if (req.body[field] === undefined) continue;
    const value = String(req.body[field]).trim();
    if (field !== 'description' && !value) {
      return res.status(400).json({ success: false, message: `${field} cannot be empty.` });
    }
    changes[field] = value;
  }
  if (!Object.keys(changes).length) {
    return res.status(400).json({ success: false, message: 'Nothing to update.' });
  }
  if (report.status === 'Returned') {
    return res.status(409).json({ success: false, message: 'A returned item cannot be edited.' });
  }
  res.json({ success: true, listing: updateReport(report.id, changes) });
};

const removeListing = (req, res) => {
  const report = ownReport(req, res);
  if (!report) return;
  deleteReport(report.id);
  res.json({ success: true, message: 'Listing deleted.' });
};

module.exports = { getMyListings, editListing, removeListing };