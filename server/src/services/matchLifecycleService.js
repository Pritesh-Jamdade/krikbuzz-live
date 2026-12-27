
const mongoose = require("mongoose");

const Match = require("../models/Match");
const Innings = require("../models/Innings");
const Ball = require("../models/Ball");

const startSecondInnings = async (matchId) => {
  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const match = await Match.findById(matchId).session(session);

      if (!match || match.status !== "LIVE") {
        throw new Error("Live match not found");
      }

      if (match.currentInnings !== 1) {
        throw new Error("First innings is not the current innings");
      }

      const firstInnings = await Innings.findOne({
        matchId,
        inningsNumber: 1
      }).session(session);

      if (!firstInnings || firstInnings.status !== "COMPLETED") {
        throw new Error("First innings is not completed");
      }

      // Prevent duplicate second-innings initialization
      let secondInnings = await Innings.findOne({
        matchId,
        inningsNumber: 2
      }).session(session);

      if (secondInnings) {
        if (secondInnings.status === "IN_PROGRESS") {
          result = secondInnings;
          return;
        }

        if (secondInnings.status === "COMPLETED") {
          throw new Error("Second innings is already completed");
        }
      }

      // Demo CSK batting lineup
      const battingOrder = [
        "Ruturaj Gaikwad",
        "Devon Conway",
        "Ajinkya Rahane",
        "Shivam Dube",
        "Ravindra Jadeja",
        "MS Dhoni",
        "Moeen Ali",
        "Deepak Chahar",
        "Tushar Deshpande",
        "Matheesha Pathirana",
        "Maheesh Theekshana"
      ];

      // Demo MI bowling lineup
      const bowlingOrder = [
        "Jasprit Bumrah",
        "Gerald Coetzee",
        "Akash Madhwal",
        "Piyush Chawla",
        "Hardik Pandya"
      ];

      const target = firstInnings.totalRuns + 1;

      if (secondInnings) {
        secondInnings.battingTeam = firstInnings.bowlingTeam;
        secondInnings.bowlingTeam = firstInnings.battingTeam;
        secondInnings.battingOrder = battingOrder;
        secondInnings.bowlingOrder = bowlingOrder;
        secondInnings.striker = battingOrder[0];
        secondInnings.nonStriker = battingOrder[1];
        secondInnings.currentBowler = bowlingOrder[0];
        secondInnings.nextBatterIndex = 2;
        secondInnings.dismissedPlayers = [];
        secondInnings.totalRuns = 0;
        secondInnings.wickets = 0;
        secondInnings.legalBalls = 0;
        secondInnings.target = target;
        secondInnings.status = "IN_PROGRESS";
        secondInnings.startedAt = new Date();
        secondInnings.completedAt = null;

        await secondInnings.save({ session });
      } else {
        [secondInnings] = await Innings.create(
          [
            {
              matchId,
              inningsNumber: 2,
              battingTeam: firstInnings.bowlingTeam,
              bowlingTeam: firstInnings.battingTeam,
              battingOrder,
              bowlingOrder,
              striker: battingOrder[0],
              nonStriker: battingOrder[1],
              currentBowler: bowlingOrder[0],
              nextBatterIndex: 2,
              dismissedPlayers: [],
              totalRuns: 0,
              wickets: 0,
              legalBalls: 0,
              target,
              status: "IN_PROGRESS",
              startedAt: new Date()
            }
          ],
          { session }
        );
      }

      await Match.updateOne(
        { _id: matchId, currentInnings: 1 },
        {
          $set: {
            currentInnings: 2,
            currentOverNumber: 0
          }
        },
        { session }
      );

      result = secondInnings;
    });

    return result;

  } finally {
    await session.endSession();
  }
};


const completeMatch = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found");
  }

  if (match.status === "COMPLETED") {
    return match;
  }

  if (match.currentInnings !== 2) {
    throw new Error("Cannot complete match before second innings");
  }

  const secondInnings = await Innings.findOne({
    matchId,
    inningsNumber: 2
  });

  if (!secondInnings || secondInnings.status !== "COMPLETED") {
    throw new Error("Second innings is not completed");
  }

  match.status = "COMPLETED";
  match.completedAt = new Date();

  await match.save();

  console.log(`Match ${matchId} completed successfully`);

  return match;
};


const resetDemoMatch = async (matchId) => {
  if (matchId !== "demo") {
    throw new Error("Only the demo match can be reset");
  }

  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const match = await Match.findById(matchId).session(session);

      if (!match || match.status !== "COMPLETED") {
        throw new Error("Demo match must be completed before reset");
      }

      const firstInnings = await Innings.findOne({
        matchId,
        inningsNumber: 1
      }).session(session);

      const secondInnings = await Innings.findOne({
        matchId,
        inningsNumber: 2
      }).session(session);

      

      if (!firstInnings || !secondInnings) {
        throw new Error("Both innings must exist before reset");
      }

      await Ball.deleteMany(
        { matchId },
        { session }
      );

      const now = new Date();

      // Restore first innings: MI batting, CSK bowling
      firstInnings.striker = firstInnings.battingOrder[0];
      firstInnings.nonStriker = firstInnings.battingOrder[1];
      firstInnings.currentBowler = firstInnings.bowlingOrder[0];
      firstInnings.nextBatterIndex = 2;
      firstInnings.dismissedPlayers = [];
      firstInnings.totalRuns = 0;
      firstInnings.wickets = 0;
      firstInnings.legalBalls = 0;
      firstInnings.target = null;
      firstInnings.status = "IN_PROGRESS";
      firstInnings.startedAt = now;
      firstInnings.completedAt = null;

      await firstInnings.save({ session });

      // Prepare second innings: CSK batting, MI bowling
      secondInnings.striker = null;
      secondInnings.nonStriker = null;
      secondInnings.currentBowler = null;
      secondInnings.nextBatterIndex = 2;
      secondInnings.dismissedPlayers = [];
      secondInnings.totalRuns = 0;
      secondInnings.wickets = 0;
      secondInnings.legalBalls = 0;
      secondInnings.target = null;
      secondInnings.status = "NOT_STARTED";
      secondInnings.startedAt = null;
      secondInnings.completedAt = null;

      await secondInnings.save({ session });

      // Restore match without resetting nextSeq
      match.status = "LIVE";
      match.currentInnings = 1;
      match.currentOverNumber = 0;
      match.startedAt = now;
      match.completedAt = null;

      await match.save({ session });

      result = match;
    });

    console.log(`Demo match ${matchId} reset successfully`);

    return result;
  } finally {
    await session.endSession();
  }
};


module.exports = {
  startSecondInnings,
  completeMatch,
  resetDemoMatch
};
