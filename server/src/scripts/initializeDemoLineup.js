
require("dotenv").config();

const connectDB = require("../config/db");
const Innings = require("../models/Innings");

const initializeDemoLineup = async () => {
  try {
    await connectDB();

    const battingOrder = [
      "Rohit Sharma",
      "Ishan Kishan",
      "Suryakumar Yadav",
      "Tilak Varma",
      "Hardik Pandya",
      "Tim David",
      "Nehal Wadhera",
      "Piyush Chawla",
      "Jasprit Bumrah",
      "Gerald Coetzee",
      "Akash Madhwal"
    ];

    const bowlingOrder = [
      "Deepak Chahar",
      "Tushar Deshpande",
      "Ravindra Jadeja",
      "Matheesha Pathirana",
      "Maheesh Theekshana"
    ];

    const result = await Innings.updateOne(
      {
        matchId: "demo",
        inningsNumber: 1
      },
      {
        $set: {
          battingOrder,
          bowlingOrder,

          // Latest demo delivery was recorded by Rohit
          // for one run, so Ishan takes strike.
          striker: "Ishan Kishan",
          nonStriker: "Rohit Sharma",

          currentBowler: "Deepak Chahar",
          nextBatterIndex: 2,
          dismissedPlayers: []
        }
      }
    );

    if (result.matchedCount === 0) {
      throw new Error("Demo innings not found. Seed the innings first.");
    }

    console.log("Demo batting and bowling lineups initialized.");
    console.log("Updated documents:", result.modifiedCount);

    process.exit(0);
  } catch (error) {
    console.error("Lineup initialization failed:", error.message);
    process.exit(1);
  }
};

initializeDemoLineup();


// ---------------------------------------------------------------
