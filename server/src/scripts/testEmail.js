
require("dotenv").config();

const { sendEmail } = require("../services/emailService");

const testEmail = async () => {
  try {
    const result = await sendEmail({
      to: process.env.TEST_EMAIL,
      subject: "Krikbuzz Live - Email Test",
      html: `
        <h2>Welcome to Krikbuzz Live!</h2>
        <p>Your email service is working successfully.</p>
      `
    });

    console.log("Email sent successfully:", result);
  } catch (error) {
    console.error("Email sending failed:", error.message);
  }
};

testEmail();
