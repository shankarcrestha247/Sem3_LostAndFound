import { Router } from "express";
import { register,login,logout,me,requestPasswordReset,resetPassword} from "../controllers/authController.js";
import {protect} from "../middleware/authMiddleware.js"
const router = Router();

router.post("/register", register);
router.post("/login",login);
router.post("/forgot-password", requestPasswordReset);
router.post("/reset-password", resetPassword);

router.post("/logout", logout);
router.get("/me", protect, me);

export default router;
