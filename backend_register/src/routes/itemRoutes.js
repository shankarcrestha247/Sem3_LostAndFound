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

const router = Router();

router.get("/categories", listCategories);
router.get("/found", listFoundItems);

router.get("/", listItems);
router.post("/", addItem);

router.get("/:id", getItem);
router.put("/:id", editItem);
router.delete("/:id", removeItem);

router.get("/:id/claims", listClaims);
router.post("/:id/claims", addClaim);

export default router;
