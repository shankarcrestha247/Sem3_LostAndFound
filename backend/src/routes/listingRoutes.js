const express = require('express');
const { getMyListings, editListing, removeListing } = require('../controllers/listingController');

const router = express.Router();

router.get('/', getMyListings);
router.patch('/:id', editListing);
router.delete('/:id', removeListing);

module.exports = router;