import express from 'express';
import { getMyClaims, withdrawClaim } from '../controllers/legacyClaimController.js';

const router = express.Router();

router.get('/', getMyClaims);
router.delete('/:id', withdrawClaim);

export default router;