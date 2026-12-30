// 'my-claims' ko thau ma claimModel.js bhayeko folder ko naam rakhnus
import { readReports } from './legacyClaimModel.js';

const findByReference = (reference) => {
  const wanted = String(reference).trim().toLowerCase();
  return readReports().find(
    (r) => String(r.reference || r.referenceNumber || r.id).toLowerCase() === wanted
  );
};

export { findByReference };