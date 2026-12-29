const express = require("express");
const router = express.Router();

const { question, submitClaim, detailTypes } = require("../controllers/verificationController");
const { singleImage } = require("../middleware/upload");

router.get("/detail-types", detailTypes);
router.get("/found/:id/question", question);
router.post("/found/:id/claims", singleImage("image"), submitClaim);

module.exports = router;
