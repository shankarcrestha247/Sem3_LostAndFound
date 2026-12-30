import express from 'express';
import { getMyListings, editListing, removeListing } from '../controllers/legacyListingController.js';

const router = express.Router();

router.get('/', getMyListings);
router.patch('/:id', editListing);
router.delete('/:id', removeListing);

export default router;