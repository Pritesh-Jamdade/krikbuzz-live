
require("dotenv").config();

const {
  generateBallCommentary
} = require("../services/geminiService");

const testBall = {
  overNumber: 15,
  ballNumber: 5,
  striker: "Ajinkya Rahane",
  nonStriker: "Ruturaj Gaikwad",
  bowler: "Hardik Pandya",
  batterRuns: 6,
  extras: {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    penalty: 0
  },
  totalRuns: 6,
  isWicket: false,
  wicket: {}
};

const testGemini = async () => {
  try {
    console.log("Generating AI commentary...\n");

    const commentary = await generateBallCommentary(testBall);

    console.log("Gemini response:");
    console.log(commentary);

    console.log("\nGemini test successful!");
  } catch (error) {
    console.error("Gemini test failed:");
    console.error(error.message);
  }
};

testGemini();
