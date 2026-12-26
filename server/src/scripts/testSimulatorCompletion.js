require("dotenv").config();

const connectDB = require("../config/db");
const Match = require("../models/Match");
const Innings = require("../models/Innings");

const {
  startSimulator,
  stopSimulator
} = require("../simulator/simulatorService");

const testMatchId = `simulator-test-${Date.now()}`;

const runTest = async () => {
  try {
    await connectDB();

    await Match.create({
      _id: testMatchId,
      name: "Simulator Completion Test",
      teamA: { name: "Mumbai Indians", shortName: "MI" },
      teamB: { name: "Chennai Super Kings", shortName: "CSK" },
      status: "LIVE",
      currentInnings: 2,
      oversLimit: 20,
      nextSeq: 1
    });

    await Innings.create({
      matchId: testMatchId,
      inningsNumber: 2,
      battingTeam: "CSK",
      bowlingTeam: "MI",
      totalRuns: 100,
      wickets: 10,
      legalBalls: 120,
      target: 101,
      status: "COMPLETED",
      completedAt: new Date(),
      battingOrder: [],
      bowlingOrder: [],
      dismissedPlayers: [],
      nextBatterIndex: 11,
      striker: null,
      nonStriker: null,
      currentBowler: null
    });

    console.log("Starting simulator completion test...");

    await startSimulator(testMatchId);

    // Allow the simulator's next scheduled check to execute.
    await new Promise(resolve => setTimeout(resolve, 4000));

    const match = await Match.findById(testMatchId);

    console.log("Final match status:", match.status);
    console.log("Completed at:", match.completedAt);

    if (match.status !== "COMPLETED") {
      throw new Error("Automatic simulator completion failed");
    }

    console.log("SUCCESS: Simulator completed the match automatically.");

  } catch (error) {
    console.error("TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    stopSimulator(testMatchId);

    await Match.deleteOne({ _id: testMatchId });
    await Innings.deleteMany({ matchId: testMatchId });

    const mongoose = require("mongoose");
    await mongoose.disconnect();
  }
};

runTest();