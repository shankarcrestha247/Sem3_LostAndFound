const { findByReference } = require('../models/trackModel');

const STAGES = {
  Open: { status: 'Pending', step: 1 },
  Pending: { status: 'Under Review', step: 2 },
  Claimed: { status: 'Resolved', step: 3 },
};

const trackReport = (req, res) => {
  const report = findByReference(req.params.reference);
  if (!report) return res.status(404).json({ success: false, message: 'No report found' });

  const stage = STAGES[report.status] || STAGES.Open;

  // Only safe fields: no reporter name, email or phone
  res.json({
    success: true,
    report: {
      reference: report.reference || report.referenceNumber || report.id,
      item: report.itemName,
      type: report.type,
      submittedAt: report.createdAt,
      status: stage.status,
      progress: [1, 2, 3].map((step) => ({ step, done: step <= stage.step })),
    },
  });
};

module.exports = { trackReport };