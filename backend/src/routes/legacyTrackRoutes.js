import express from "express";
const router = express.Router();
import { trackReport } from '../controllers/legacyTrackController.js';

router.get('/:reference', trackReport);

export default router;