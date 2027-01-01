const express = require('express');
const adminKey = require('../middleware/adminKey');
const { listUsers, updateStatus } = require('../controllers/userController');

const router = express.Router();
router.use(adminKey, express.json());
router.get('/', listUsers);
router.patch('/:id/status', updateStatus);

module.exports = router;
