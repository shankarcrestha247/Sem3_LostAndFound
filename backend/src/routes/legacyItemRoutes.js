
import express from "express";
const router = express.Router();

import {
    getAllItems,
    getItemById,
    createItem,
    updateItemStatus
} from "../controllers/legacyItemController.js";

router.get("/", getAllItems);
router.get("/:id", getItemById);
router.post("/", createItem);
router.patch("/:id/status", updateItemStatus);

export default router;
