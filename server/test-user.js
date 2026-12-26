require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./src/models/User");

const testUserModel = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Database connected");

    // Create test user
    const user = await User.create({
      name: "Test User",
      email: `test${Date.now()}@example.com`,
      password: "TestPassword123"
    });

    console.log("User created successfully");

    // Verify password is hidden by default
    const normalUser = await User.findById(user._id);

    console.log(
      "Password hidden:",
      normalUser.password === undefined
    );

    // Retrieve password hash explicitly
    const userWithPassword = await User.findById(user._id)
      .select("+password");

    console.log(
      "Password hashed:",
      userWithPassword.password !== "TestPassword123"
    );

    // Verify password comparison
    const correctPassword = await userWithPassword.comparePassword(
      "TestPassword123"
    );

    const wrongPassword = await userWithPassword.comparePassword(
      "WrongPassword123"
    );

    console.log("Correct password:", correctPassword);
    console.log("Wrong password:", wrongPassword);

    // Clean up test user
    await User.findByIdAndDelete(user._id);

    console.log("Test user deleted successfully");

  } catch (error) {
    console.error("Test failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

testUserModel();