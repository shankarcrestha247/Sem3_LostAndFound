import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { uploadItemImage } from "../middleware/uploadItemImage.js";
import {
  listCategories,
  listDetailTypes,
  listReports,
  listFound,
  createLostReport,
  createFoundReport,
  submitFinderReport,
  getReport,
  getMyReports,
  getMyClaims,
  getMyNotifications,
  getVerification,
  createOwnershipClaim,
  listOwnershipClaims,
  decideClaim,
} from "../controllers/appController.js";

const router = Router();

router.get("/categories", listCategories);
router.get("/detail-types", listDetailTypes);
router.get("/reports", listReports);
router.post("/reports", requireAuth, uploadItemImage, createLostReport);
router.post("/reports/:id/found-claims", requireAuth, uploadItemImage, submitFinderReport);
router.get("/reports/:id", getReport);
router.get("/found", listFound);
router.post("/found", requireAuth, uploadItemImage, createFoundReport);
router.get("/found/:id/verification", getVerification);
router.post("/found/:id/claims", requireAuth, uploadItemImage, createOwnershipClaim);
router.get("/found/:id/claims", requireAuth, listOwnershipClaims);
router.get("/reports/:id/claims", requireAuth, listOwnershipClaims);
router.patch("/claims/:id", requireAuth, decideClaim);
router.get("/my/reports", requireAuth, getMyReports);
router.get("/my/claims", requireAuth, getMyClaims);
router.get("/my/notifications", requireAuth, getMyNotifications);

export default router;
