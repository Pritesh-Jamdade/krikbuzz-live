require("dotenv").config();

const mongoose = require("mongoose");

const Match = require("../models/Match");
const Innings = require("../models/Innings");
const Ball = require("../models/Ball");

const { recordDelivery } = require("../services/ballService");

const testBallService = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const match = await Match.findById("demo");

    if (!match) {
      throw new Error("Demo match not found");
    }

    const innings = await Innings.findOne({
      matchId: "demo",
      inningsNumber: 1
    });

    if (!innings || innings.status !== "IN_PROGRESS") {
      throw new Error("First innings is not active");
    }

    const initialSeq = match.nextSeq;
    const initialRuns = innings.totalRuns;
    const initialLegalBalls = innings.legalBalls;

    // 1. Legal delivery: four runs
    await recordDelivery({
      matchId: "demo",
      inningsId: innings._id,
      striker: "Rohit Sharma",
      nonStriker: "Ishan Kishan",
      bowler: "Deepak Chahar",
      batterRuns: 4
    });

    // 2. Wide delivery
    await recordDelivery({
      matchId: "demo",
      inningsId: innings._id,
      striker: "Rohit Sharma",
      nonStriker: "Ishan Kishan",
      bowler: "Deepak Chahar",
      extras: {
        wides: 1
      }
    });

    // 3. No-ball + two batter runs
    await recordDelivery({
      matchId: "demo",
      inningsId: innings._id,
      striker: "Rohit Sharma",
      nonStriker: "Ishan Kishan",
      bowler: "Deepak Chahar",
      batterRuns: 2,
      extras: {
        noBalls: 1
      }
    });

    const balls = await Ball.find({
      matchId: "demo",
      seq: { $gte: initialSeq }
    }).sort({ seq: 1 });

    const updatedInnings = await Innings.findById(innings._id);

    console.log("\nDelivery test results:");
    console.log(
      "Sequences:",
      balls.map(ball => ball.seq)
    );

    console.log(
      "Total runs:",
      updatedInnings.totalRuns - initialRuns
    );

    console.log(
      "Legal balls:",
      updatedInnings.legalBalls - initialLegalBalls
    );

    console.log(
      "Delivery positions:",
      balls.map(ball => ({
        over: ball.overNumber,
        ball: ball.ballNumber,
        legal: ball.isLegal
      }))
    );

    console.log("\nExpected:");
    console.log("Runs: 8");
    console.log("Legal balls: 1");
    console.log("All three sequences should be consecutive.");

  } catch (error) {
    console.error("Ball service test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

testBallService();