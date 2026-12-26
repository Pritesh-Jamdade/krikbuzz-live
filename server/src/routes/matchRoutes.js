
// const express = require("express");

// const {
//   getMatches,
//   getBalls,
//   getMatchState,
// } = require("../controllers/matchController");

// const { protect, authorize } = require("../middleware/authMiddleware");
// const { simulateDelivery } = require("../controllers/simulatorController");

// const router = express.Router();

// router.get("/", getMatches);
// router.get("/:id/state", getMatchState);
// router.get("/:id/balls", getBalls);


// router.post("/:id/simulate", protect, authorize("ADMIN"), simulateDelivery);

// module.exports = router;




const express = require("express");

const {
  getMatches,
  getBalls,
  getMatchState,
} = require("../controllers/matchController");

const { protect, authorize } = require("../middleware/authMiddleware");
const { simulateDelivery } = require("../controllers/simulatorController");

const {
  askMatch,
  getAIHistory,
} = require("../controllers/aiController");

const router = express.Router();

router.get("/", getMatches);
router.get("/:id/state", getMatchState);
router.get("/:id/balls", getBalls);
router.get("/:id/ask/history", protect, getAIHistory);

// Ask the match using the requested match ID.
router.post("/:id/ask", protect, askMatch);

// Admin-only simulation.
router.post("/:id/simulate", protect, authorize("ADMIN"), simulateDelivery);

module.exports = router;
