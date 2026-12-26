
const express = require("express");

const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  submitPrediction
} = require("../controllers/predictionController");

const {
  getLeaderboard
} = require("../controllers/leaderboardController");

router.post("/:id/predictions", protect, submitPrediction);

router.get("/:id/leaderboard", getLeaderboard);

module.exports = router;
