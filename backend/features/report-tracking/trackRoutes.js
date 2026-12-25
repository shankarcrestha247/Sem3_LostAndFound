const router = require('express').Router();
const { trackReport } = require('./trackController');

router.get('/:reference', trackReport);

module.exports = router;