// My Claims logic: show and withdraw the claims of the logged-in person
const { emailFromToken } = require('../user-login/authController');
const model = require('./claimModel');

// Who is asking: login token first, then the x-user-email header used by older code
const actorEmail = (req) => (emailFromToken(req) || req.get('x-user-email') || '').trim().toLowerCase();

const getMyClaims = (req, res) => {
  const email = actorEmail(req);
  if (!email) return res.status(401).json({ success: false, message: 'Please log in.' });
  const status = req.query.status;
  if (status && !['Pending', 'Approved', 'Declined'].includes(status)) {
    return res.status(400).json({ success: false, message: 'status must be Pending, Approved or Declined.' });
  }
  const claims = model.findClaimsByClaimant(email)
    .filter((c) => !status || c.status === status)
    .map((c) => {
      const item = model.findReport(c.itemId) || {};
      return {
        id: c.id, status: c.status, detailType: c.detailType, answer: c.answer, createdAt: c.createdAt,
        item: { id: item.id, itemName: item.itemName, category: item.category, location: item.location, date: item.date, image: item.image },
        // The finder's contact is shown only after the claim is approved
        ...(c.status === 'Approved' ? { finderEmail: item.contactEmail } : {}),
      };
    });
  res.json({ success: true, total: claims.length, claims });
};

const withdrawClaim = (req, res) => {
  const email = actorEmail(req);
  if (!email) return res.status(401).json({ success: false, message: 'Please log in.' });
  const claim = model.findClaim(req.params.id);
  if (!claim) return res.status(404).json({ success: false, message: 'Claim not found.' });
  if (String(claim.claimantEmail).toLowerCase() !== email) {
    return res.status(403).json({ success: false, message: 'You can only withdraw your own claims.' });
  }
  if (claim.status !== 'Pending') {
    return res.status(409).json({ success: false, message: 'Only a pending claim can be withdrawn.' });
  }
  const claims = model.readClaims().filter((c) => c.id !== claim.id);
  model.writeClaims(claims);
  // If nobody else is waiting, the item goes back to Open
  if (!claims.some((c) => c.itemId === claim.itemId && c.status === 'Pending')) {
    const reports = model.readReports();
    const item = reports.find((r) => r.id === claim.itemId);
    if (item && item.status === 'Pending') { item.status = 'Open'; model.writeReports(reports); }
  }
  res.json({ success: true, message: 'Claim withdrawn.' });
};

module.exports = { getMyClaims, withdrawClaim };