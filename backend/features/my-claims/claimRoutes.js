const express = require('express');
const { getMyClaims, withdrawClaim } = require('./claimController');

const router = express.Router();

router.get('/', getMyClaims);
router.delete('/:id', withdrawClaim);

module.exports = router;