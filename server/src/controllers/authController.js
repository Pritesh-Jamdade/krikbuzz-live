
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const {
  generateVerificationOTP,
  sendVerificationEmail
} = require("../services/verificationService");

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    {
      subject: user._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    }
  );
};

// Format safe user response
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

// REGISTER USER
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid input types"
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 50 characters"
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address"
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters and no more than 72 bytes"
      });
    }

    const existingUser = await User.findOne({
      email: cleanEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password
    });

   // Send OTP first
    await sendVerificationEmail(user.email, otp);

    // Update database only after successful email delivery
    user.emailVerificationOTP = hashedOTP;
    user.emailVerificationExpires = Date.now() + 5 * 60 * 1000;
    user.emailVerificationAttempts = 0;
    user.emailVerificationLastSentAt = Date.now();

    await user.save();

    try {
      await sendVerificationEmail(user.email, otp);
    } catch (emailError) {
      await user.deleteOne();
      throw emailError;
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your email using the OTP.",
      email: user.email
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    console.error("Signup error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
};

// VERIFY EMAIL OTP
const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid email and 6-digit OTP are required"
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail
    }).select(
      "+emailVerificationOTP +emailVerificationExpires +emailVerificationAttempts"
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or verification request"
      });
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: "Email is already verified."
      });
    }

    if (
      !user.emailVerificationOTP ||
      !user.emailVerificationExpires ||
      user.emailVerificationExpires <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP."
      });
    }

    if (user.emailVerificationAttempts >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please request a new OTP."
      });
    }

    const hashedOTP = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    if (hashedOTP !== user.emailVerificationOTP) {
      user.emailVerificationAttempts += 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP."
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationOTP = undefined;
    user.emailVerificationExpires = undefined;
    user.emailVerificationAttempts = 0;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in."
    });

  } catch (error) {
    console.error("Email verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Email verification failed"
    });
  }
};


const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid email is required"
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail
    }).select(
      "+emailVerificationOTP +emailVerificationExpires +emailVerificationAttempts +emailVerificationLastSentAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found"
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified"
      });
    }

    // Enforce 60-second cooldown
    const cooldown = 60 * 1000;
    const lastSent = user.emailVerificationLastSentAt
      ? new Date(user.emailVerificationLastSentAt).getTime()
      : 0;

    const remainingTime = Math.ceil(
      (cooldown - (Date.now() - lastSent)) / 1000
    );

    if (remainingTime > 0) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${remainingTime} seconds before requesting another OTP.`
      });
    }

    const { otp, hashedOTP } = generateVerificationOTP();

    user.emailVerificationOTP = hashedOTP;
    user.emailVerificationExpires = Date.now() + 5 * 60 * 1000;
    user.emailVerificationAttempts = 0;
    user.emailVerificationLastSentAt = Date.now();

    await user.save();

    await sendVerificationEmail(user.email, otp);

    return res.status(200).json({
      success: true,
      message: "A new OTP has been sent to your email."
    });

  } catch (error) {
    console.error("Resend OTP error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to resend OTP"
    });
  }
};



const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;

    if (typeof name !== "string") {
      return res.status(400).json({
        success: false,
        message: "Name is required"
      });
    }

    const cleanName = name.trim();

    if (cleanName.length < 2 || cleanName.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 50 characters"
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name: cleanName } },
      {
        new: true,
        runValidators: true
      }
    ).select("name email role createdAt");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user
    });

  } catch (error) {
    console.error("Update profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile"
    });
  }
};



const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required"
      });
    }

    if (
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters and no more than 72 bytes"
      });
    }

    const user = await User.findById(req.user.id)
      .select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const isCurrentPasswordCorrect =
      await user.comparePassword(currentPassword);

    if (!isCurrentPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from current password"
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });

  } catch (error) {
    console.error("Change password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to change password"
    });
  }
};


const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid email address is required"
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail
    }).select(
      "+passwordResetOTP +passwordResetExpires +passwordResetAttempts +passwordResetLastSentAt"
    );

    // Generic response prevents account enumeration
    const genericResponse = {
      success: true,
      message: "If an account exists with this email, a password reset OTP will be sent."
    };

    if (!user) {
      return res.status(200).json(genericResponse);
    }

    if (user.passwordResetLastSentAt) {
      const elapsed =
        Date.now() - new Date(user.passwordResetLastSentAt).getTime();

      const remaining = Math.ceil((60 * 1000 - elapsed) / 1000);

      if (remaining > 0) {
        return res.status(429).json({
          success: false,
          message: `Please wait ${remaining} seconds before requesting another OTP.`
        });
      }
    }

    const { otp, hashedOTP } = generateVerificationOTP();

    // Send email before replacing the existing reset OTP
    await sendVerificationEmail(user.email, otp);

    user.passwordResetOTP = hashedOTP;
    user.passwordResetExpires = Date.now() + 5 * 60 * 1000;
    user.passwordResetAttempts = 0;
    user.passwordResetLastSentAt = Date.now();

    await user.save();

    return res.status(200).json(genericResponse);

  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request."
    });
  }
};



const verifyResetOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid email and 6-digit OTP are required"
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail
    }).select(
      "+passwordResetOTP +passwordResetExpires +passwordResetAttempts"
    );

    if (
      !user ||
      !user.passwordResetOTP ||
      !user.passwordResetExpires ||
      user.passwordResetExpires <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP"
      });
    }

    if (user.passwordResetAttempts >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Request a new OTP."
      });
    }

    const hashedOTP = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    if (hashedOTP !== user.passwordResetOTP) {
      user.passwordResetAttempts += 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP"
      });
    }

    // Generate a secure reset authorization token
const resetToken = crypto.randomBytes(32).toString("hex");

const hashedResetToken = crypto
  .createHash("sha256")
  .update(resetToken)
  .digest("hex");

// Store hashed token with 10-minute expiry
user.passwordResetAuthorizationToken = hashedResetToken;
user.passwordResetAuthorizationExpires =
  Date.now() + 10 * 60 * 1000;

// Invalidate the OTP after successful verification
user.passwordResetOTP = undefined;
user.passwordResetExpires = undefined;
user.passwordResetAttempts = 0;

await user.save();

return res.status(200).json({
  success: true,
  message: "OTP verified successfully.",
  resetToken
});


  } catch (error) {
    console.error("Verify reset OTP error:", error.message);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed"
    });
  }
};


const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (
      typeof resetToken !== "string" ||
      typeof newPassword !== "string" ||
      !resetToken ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required"
      });
    }

    if (
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters and no more than 72 bytes"
      });
    }

    const hashedResetToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const user = await User.findOne({
      passwordResetAuthorizationToken: hashedResetToken,
      passwordResetAuthorizationExpires: {
        $gt: Date.now()
      }
    }).select(
      "+password +passwordResetAuthorizationToken +passwordResetAuthorizationExpires"
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset session. Please start again."
      });
    }

    user.password = newPassword;

    // Invalidate reset authorization
    user.passwordResetAuthorizationToken = undefined;
    user.passwordResetAuthorizationExpires = undefined;

    // Clear any pending reset OTP data
    user.passwordResetOTP = undefined;
    user.passwordResetExpires = undefined;
    user.passwordResetAttempts = 0;
    user.passwordResetLastSentAt = undefined;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in with your new password."
    });

  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to reset password"
    });
  }
};



// LOGIN USER
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid email and password are required"
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in."
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
};

module.exports = {
  signup,
  login,
  verifyEmail,
  resendOTP,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyResetOTP,
  resetPassword
};