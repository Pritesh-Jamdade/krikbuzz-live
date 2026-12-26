
const express = require("express");

const { askMatch } = require("../controllers/aiController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/ask", protect, askMatch);

module.exports = router;
