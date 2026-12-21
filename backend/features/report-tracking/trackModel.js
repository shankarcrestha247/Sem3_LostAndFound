// 'my-claims' ko thau ma claimModel.js bhayeko folder ko naam rakhnus
const { readReports } = require('../my-claims/claimModel');

const findByReference = (reference) => {
  const wanted = String(reference).trim().toLowerCase();
  return readReports().find(
    (r) => String(r.reference || r.referenceNumber || r.id).toLowerCase() === wanted
  );
};

module.exports = { findByReference };