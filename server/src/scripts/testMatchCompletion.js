require("dotenv").config();

const connectDB = require("../config/db");
const Match = require("../models/Match");
const Innings = require("../models/Innings");

const {
  completeMatch
} = require("../services/matchLifecycleService");

const testMatchId = `completion-test-${Date.now()}`;

const testMatchCompletion = async () => {
  try {
    await connectDB();

    // Create an isolated test match
    await Match.create({
      _id: testMatchId,
      name: "Match Completion Test",
      teamA: {
        name: "Mumbai Indians",
        shortName: "MI"
      },
      teamB: {
        name: "Chennai Super Kings",
        shortName: "CSK"
      },
      status: "LIVE",
      currentInnings: 2,
      oversLimit: 20,
      nextSeq: 1
    });

    // Create an already-completed second innings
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
      nextBatterIndex: 2,
      striker: null,
      nonStriker: null,
      currentBowler: "Jasprit Bumrah"
    });

    // Test match completion
    const completedMatch = await completeMatch(testMatchId);

    console.log("\nMATCH COMPLETION TEST:");
    console.log("Status:", completedMatch.status);
    console.log("Completed At:", completedMatch.completedAt);

    if (completedMatch.status !== "COMPLETED") {
      throw new Error("Match completion test failed");
    }

    console.log("\nSUCCESS: Match completed correctly.");

  } catch (error) {
    console.error("TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    // Remove only the test documents created by this script
    await Match.deleteOne({ _id: testMatchId });
    await Innings.deleteMany({ matchId: testMatchId });
    process.exit();
  }
};

testMatchCompletion();