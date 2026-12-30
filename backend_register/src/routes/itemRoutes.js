import { Router } from "express";
import {
  listItems,
  listFoundItems,
  getItem,
  addItem,
  editItem,
  removeItem,
  listCategories,
} from "../controllers/itemController.js";
import { listClaims, addClaim } from "../controllers/claimController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { uploadItemImage } from "../middleware/uploadItemImage.js";

const router = Router();

router.get("/categories", listCategories);
router.get("/found", listFoundItems);

router.get("/", listItems);
router.post("/", requireAuth, uploadItemImage, addItem);

router.get("/:id", getItem);
router.put("/:id", requireAuth, uploadItemImage, editItem);
router.delete("/:id", requireAuth, removeItem);

router.get("/:id/claims", requireAuth, listClaims);
router.post("/:id/claims", requireAuth, addClaim);

export default router;
