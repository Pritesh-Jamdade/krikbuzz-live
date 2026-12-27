const express = require("express");

const { rateLimit } = require("express-rate-limit");

const {
     protect,
     authorize
 } = require("../middleware/authMiddleware");

const {
  signup,
  login,
  verifyEmail,
  resendOTP,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyResetOTP,
  resetPassword
} = require("../controllers/authController");

const User = require("../models/User");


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

// Limit OTP verification requests
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP verification attempts. Try again later."
  }
});

// Limit OTP resend requests
const otpResendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP requests. Please try again later."
  }
});


router.post("/signup", authLimiter, signup);

router.post("/verify-email", otpVerifyLimiter, verifyEmail);

router.post("/resend-otp", otpResendLimiter, resendOTP);

router.post("/login", authLimiter, login);

router.post("/forgot-password", authLimiter, forgotPassword);


router.post("/verify-reset-otp", otpVerifyLimiter, verifyResetOTP);

router.post("/reset-password", otpVerifyLimiter, resetPassword);


router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("name email role createdAt");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    console.error("Profile fetch error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch profile"
    });
  }

});

router.patch("/me", protect, updateProfile);

router.patch("/change-password", protect, changePassword);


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