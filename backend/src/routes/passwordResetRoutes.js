const express = require("express");
const router = express.Router();

const { forgotPassword, checkToken, resetPassword } = require("../controllers/passwordResetController");

router.post("/forgot-password", forgotPassword);
router.get("/reset-password/:token", checkToken);
router.post("/reset-password", resetPassword);

module.exports = router;
