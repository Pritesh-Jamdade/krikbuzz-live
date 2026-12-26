require("dotenv").config();

const mongoose = require("mongoose");
const Match = require("../models/Match");

const seedDemoMatch = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Database connected");

    const match = await Match.findOneAndUpdate(
      { _id: "demo" },
      {
        $setOnInsert: {
          _id: "demo",
          name: "Mumbai Indians vs Chennai Super Kings",

          teamA: {
            name: "Mumbai Indians",
            shortName: "MI"
          },

          teamB: {
            name: "Chennai Super Kings",
            shortName: "CSK"
          },

          venue: "Demo Cricket Stadium",
          status: "LIVE",
          currentInnings: 1,
          currentOverNumber: 0,
          nextSeq: 1,
          oversLimit: 20
        }
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    console.log("Demo match ready:");
    console.log(match);

  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDemoMatch();