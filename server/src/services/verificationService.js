
const { randomInt, createHash } = require("node:crypto");
const { sendEmail } = require("./emailService");

// Generate a secure 6-digit OTP
const generateVerificationOTP = () => {
  const otp = randomInt(100000, 1000000).toString();

  const hashedOTP = createHash("sha256")
    .update(otp)
    .digest("hex");

  return {
    otp,
    hashedOTP
  };
};

// Send OTP through email
const sendVerificationEmail = async (email, otp) => {
  await sendEmail({
    to: email,
    subject: "Your Krikbuzz Live verification code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>Welcome to Krikbuzz Live!</h2>
        <p>Use the following OTP to verify your email address:</p>

        <h1 style="letter-spacing: 8px; color: #B6F34A;">
          ${otp}
        </h1>

        <p>This OTP expires in 5 minutes.</p>
        <p>Do not share this code with anyone.</p>
      </div>
    `
  });
};

module.exports = {
  generateVerificationOTP,
  sendVerificationEmail
};
