import { Router } from "express";
import {
  listItems,
  addItem,
  editItem,
  removeItem,
  listCategories,
} from "../controllers/itemController.js";
import { listClaims, addClaim } from "../controllers/claimController.js";
import { uploadItemImage } from "../middleware/uploadItemImage.js";

const router = Router();

// "/categories" must come BEFORE anything like "/:id"
router.get("/categories", listCategories);

router.get("/", listItems);
router.post("/", uploadItemImage, addItem);
router.put("/:id", uploadItemImage, editItem);
router.delete("/:id", removeItem);

router.get("/:id/claims", listClaims);
router.post("/:id/claims", addClaim);

export default router;
