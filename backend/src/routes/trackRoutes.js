const router = require('express').Router();
const { trackReport } = require('../controllers/trackController');

router.get('/:reference', trackReport);

module.exports = router;