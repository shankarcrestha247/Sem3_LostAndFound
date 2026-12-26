// 'my-claims' ko thau ma claimModel.js bhayeko folder ko naam rakhnus
const { readReports } = require('./myClaimModel');

const findByReference = (reference) => {
  const wanted = String(reference).trim().toLowerCase();
  return readReports().find(
    (r) => String(r.reference || r.referenceNumber || r.id).toLowerCase() === wanted
  );
};

module.exports = { findByReference };