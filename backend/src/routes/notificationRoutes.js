const express = require('express');
const { getNotifications, readOne, readAllNotifications } = require('../controllers/notificationController');

const router = express.Router();

router.get('/', getNotifications);
router.patch('/read-all', readAllNotifications);
router.patch('/:id/read', readOne);

module.exports = router;