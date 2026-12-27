const express = require("express");
const router = express.Router();

const { submit, list, categories } = require("../controllers/lostFoundController");
const { singleImage } = require("../middleware/upload");

router.get("/categories", categories);
router.get("/lost", list("lost"));
router.get("/found", list("found"));
router.post("/lost", singleImage("image"), submit("lost"));
router.post("/found", singleImage("image"), submit("found"));

module.exports = router;
