import { Router } from "express";
import {
  register,
  login,
  me,
  requireAuth,
  forgotPassword,
  checkResetLink,
  resetPassword,
} from "../controllers/authController.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, me);
router.post("/forgot-password", forgotPassword);
router.get("/reset-password/:token", checkResetLink);
router.post("/reset-password", resetPassword);

export default router;
