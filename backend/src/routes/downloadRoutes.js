const express = require("express");
const router = express.Router();

const { types, generate, recent, recentFile } = require("../controllers/downloadController");

router.get("/types", types);
router.get("/generate", generate);
router.get("/recent", recent);
router.get("/recent/:id/file", recentFile);

module.exports = router;
