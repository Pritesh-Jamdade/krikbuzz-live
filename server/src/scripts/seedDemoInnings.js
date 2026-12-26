require("dotenv").config();

const mongoose = require("mongoose");
const Match = require("../models/Match");
const Innings = require("../models/Innings");

const seedDemoInnings = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Database connected");

    // Find the demo match
    const match = await Match.findById("demo");

    if (!match) {
      throw new Error("Demo match not found. Seed the match first.");
    }

    // Create first innings only if it doesn't exist
    const innings = await Innings.findOneAndUpdate(
      {
        matchId: match._id,
        inningsNumber: 1
      },
      {
        $setOnInsert: {
          matchId: match._id,
          inningsNumber: 1,
          battingTeam: match.teamA.shortName,
          bowlingTeam: match.teamB.shortName,
          totalRuns: 0,
          wickets: 0,
          legalBalls: 0,
          status: "IN_PROGRESS",
          startedAt: new Date()
        }
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    console.log("First innings ready:");
    console.log(innings);

  } catch (error) {
    console.error("Innings seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDemoInnings();