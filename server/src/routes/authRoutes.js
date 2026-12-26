const express = require("express");

const { rateLimit } = require("express-rate-limit");

const {
     protect,
     authorize
 } = require("../middleware/authMiddleware");

const {
  signup,
  login
} = require("../controllers/authController");


const router = express.Router();

// Limit authentication requests
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Try again later."
  }
});



router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);

router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated successfully",
    user: req.user
  });
});

router.get(
  "/admin-test",
  protect,
  authorize("ADMIN"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome Admin!",
      user: req.user
    });
  }
);


module.exports = router;