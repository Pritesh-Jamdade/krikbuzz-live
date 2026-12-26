
const mongoose = require("mongoose");

const Match = require("../models/Match");
const Innings = require("../models/Innings");
const Ball = require("../models/Ball");

const {
  generateBallCommentary
} = require("./geminiService");

const {
  broadcastBall,
  broadcastCommentaryUpdate
} = require("../websocket/websocketHub");

const {
  scorePredictionsForOver
} = require("./predictionService");

const VALID_DISMISSALS = [
  "BOWLED",
  "CAUGHT",
  "LBW",
  "RUN_OUT",
  "STUMPED",
  "HIT_WICKET",
  "RETIRED_OUT",
  "OBSTRUCTING_FIELD",
  "OTHER"
];


const generateFallbackCommentary = (ball) => {
  if (ball.isWicket) {
    return `WICKET! ${ball.wicket?.playerOut || "The batter"} is dismissed.`;
  }

  if (ball.totalRuns === 0) {
    return `${ball.bowler} keeps it tight. No runs from this delivery.`;
  }

  if (ball.totalRuns === 4) {
    return `FOUR! ${ball.striker} finds the boundary.`;
  }

  if (ball.totalRuns === 6) {
    return `SIX! ${ball.striker} clears the boundary.`;
  }

  return `${ball.striker} collects ${ball.totalRuns} run(s).`;
};

const generateCommentaryInBackground = async (ball) => {
  try {
    const commentary = await generateBallCommentary(ball);

    const updatedBall = await Ball.findByIdAndUpdate(
      ball._id,
      {
        $set: {
          commentary,
          commentaryStatus: "COMPLETED",
        },
      },
      { returnDocument: "after" }
    );

    if (updatedBall) {
      broadcastCommentaryUpdate(updatedBall);
    }
  } catch (error) {
    if (error.code !== "GEMINI_QUOTA_EXHAUSTED") {
  console.error("AI commentary failed:", error.message);
}

    // Use fallback commentary so the delivery still has commentary.
    try {
      const fallback = generateFallbackCommentary(ball);

      const updatedBall = await Ball.findByIdAndUpdate(
        ball._id,
        {
          $set: {
            commentary: fallback,
            commentaryStatus: "COMPLETED",
          },
        },
        { returnDocument: "after" }
      );

      if (updatedBall) {
        broadcastCommentaryUpdate(updatedBall);
      }
    } catch (fallbackError) {
      console.error("Fallback commentary failed:", fallbackError.message);
    }
  }
};

const recordDelivery = async ({
  matchId,
  inningsId,
  batterRuns = 0,
  extras = {},
  wicket = {}
}) => {
  const session = await mongoose.startSession();

  try {
    // 1. Validate input objects
    if (
      !extras ||
      typeof extras !== "object" ||
      Array.isArray(extras) ||
      !wicket ||
      typeof wicket !== "object" ||
      Array.isArray(wicket)
    ) {
      throw new Error("Invalid extras or wicket information");
    }

    if (!matchId || !inningsId) {
      throw new Error("Match ID and innings ID are required");
    }

    if (!Number.isInteger(batterRuns) || batterRuns < 0) {
      throw new Error("Invalid batter runs");
    }

    // 2. Validate extras
    const extraTypes = [
      "wides",
      "noBalls",
      "byes",
      "legByes",
      "penalty"
    ];

    const normalizedExtras = {};

    for (const type of extraTypes) {
      const value = extras[type] ?? 0;

      if (!Number.isInteger(value) || value < 0) {
        throw new Error(`Invalid ${type} extras`);
      }

      normalizedExtras[type] = value;
    }

    const {
      wides,
      noBalls,
      byes,
      legByes,
      penalty
    } = normalizedExtras;

    if (wides > 0 && noBalls > 0) {
      throw new Error("A delivery cannot be both wide and no-ball");
    }

    if (wides > 0 && (batterRuns > 0 || byes > 0 || legByes > 0)) {
      throw new Error("Invalid wide delivery scoring");
    }

    if (byes > 0 && legByes > 0) {
      throw new Error("Byes and leg-byes cannot occur together");
    }

    if ((byes > 0 || legByes > 0) && batterRuns > 0) {
      throw new Error(
        "Batter runs cannot be combined with byes or leg-byes"
      );
    }

    // 3. Validate wicket information
    const hasWicket = Boolean(wicket.playerOut);

    if (hasWicket && typeof wicket.playerOut !== "string") {
      throw new Error("Invalid dismissed player");
    }

    if (hasWicket && !wicket.dismissalType) {
      throw new Error("Dismissal type is required");
    }

    if (
      hasWicket &&
      !VALID_DISMISSALS.includes(wicket.dismissalType)
    ) {
      throw new Error("Invalid dismissal type");
    }

    if (
      !hasWicket &&
      (wicket.dismissalType || wicket.playerOut)
    ) {
      throw new Error("Invalid wicket information");
    }

    if (
      hasWicket &&
      noBalls > 0 &&
      [
        "BOWLED",
        "CAUGHT",
        "LBW",
        "STUMPED",
        "HIT_WICKET"
      ].includes(wicket.dismissalType)
    ) {
      throw new Error("Invalid dismissal on a no-ball");
    }

    if (
      hasWicket &&
      wides > 0 &&
      [
        "BOWLED",
        "CAUGHT",
        "LBW",
        "HIT_WICKET"
      ].includes(wicket.dismissalType)
    ) {
      throw new Error("Invalid dismissal on a wide");
    }

    // 4. Calculate delivery runs
    const totalRuns =
      batterRuns + wides + noBalls + byes + legByes + penalty;

    const isLegal = wides === 0 && noBalls === 0;

    let savedBall;
  let completedOverNumber = null;
  let completedInningsNumber = null;
  let inningsStartedAt = null;

    // 5. Database transaction
    await session.withTransaction(async () => {

      // Allocate unique match-wide sequence
      const match = await Match.findOneAndUpdate(
        {
          _id: matchId,
          status: "LIVE"
        },
        {
          $inc: { nextSeq: 1 }
        },
        {
          returnDocument: "before",
          session
        }
      );

      if (!match) {
        throw new Error("Live match not found");
      }

      // Find active innings
      const innings = await Innings.findOne({
        _id: inningsId,
        matchId
      }).session(session);

      if (!innings || innings.status !== "IN_PROGRESS") {
        throw new Error("Active innings not found");
      }
      
      completedInningsNumber = innings.inningsNumber;
      inningsStartedAt = innings.startedAt;

      if (match.currentInnings !== innings.inningsNumber) {
        throw new Error("This is not the current innings");
      }

      if (innings.wickets >= 10) {
        throw new Error("All wickets have fallen");
      }

      if (innings.legalBalls >= match.oversLimit * 6) {
        throw new Error("Innings overs limit reached");
      }

      // 6. Read current batting state
      let striker = innings.striker;
      let nonStriker = innings.nonStriker;
      let currentBowler = innings.currentBowler;

      const battingOrder = innings.battingOrder || [];
      const bowlingOrder = innings.bowlingOrder || [];

      let nextBatterIndex = innings.nextBatterIndex;
      const dismissedPlayers = [...(innings.dismissedPlayers || [])];

      if (!striker || !nonStriker || !currentBowler) {
        throw new Error("Innings player state is not initialized");
      }

      if (striker === nonStriker) {
        throw new Error("Invalid batting state");
      }

      if (!battingOrder.length || !bowlingOrder.length) {
        throw new Error("Batting or bowling lineup is missing");
      }

      // Ensure the dismissed player is currently batting
      if (
        hasWicket &&
        ![striker, nonStriker].includes(wicket.playerOut.trim())
      ) {
        throw new Error("Dismissed player is not currently batting");
      }

      if (
        hasWicket &&
        dismissedPlayers.includes(wicket.playerOut.trim())
      ) {
        throw new Error("Player has already been dismissed");
      }

      // 7. Calculate ball position
      const overNumber = Math.floor(innings.legalBalls / 6) + 1;
      const ballNumber = (innings.legalBalls % 6) + 1;

      // 8. Save delivery with pre-delivery batting positions
      const [ball] = await Ball.create(
        [
          {
            matchId,
            inningsId,
            seq: match.nextSeq,
            overNumber,
            ballNumber,
            striker,
            nonStriker,
            bowler: currentBowler,
            batterRuns,
            extras: normalizedExtras,
            totalRuns,
            isLegal,
            isWicket: hasWicket,
            wicket: hasWicket
              ? {
                  playerOut: wicket.playerOut.trim(),
                  dismissalType: wicket.dismissalType
                }
              : {}
          }
        ],
        { session }
      );

      // 9. Calculate new innings score
      const newLegalBalls =
        innings.legalBalls + (isLegal ? 1 : 0);

      const newWickets =
        innings.wickets + (hasWicket ? 1 : 0);

      const newTotalRuns = innings.totalRuns + totalRuns;

      // Completed runs determine whether batters change ends.
      // For wides, remove the mandatory one-run wide penalty.
      const completedRuns =
        batterRuns +
        byes +
        legByes +
        Math.max(0, wides - 1);

      // 10. Rotate strike for odd completed runs
      if (completedRuns % 2 === 1) {
        [striker, nonStriker] = [nonStriker, striker];
      }

      // 11. Replace dismissed batter
      if (hasWicket) {
        const dismissedPlayer = wicket.playerOut.trim();

        dismissedPlayers.push(dismissedPlayer);

        if (striker === dismissedPlayer) {
          striker = null;
        } else if (nonStriker === dismissedPlayer) {
          nonStriker = null;
        }

        const nextBatter = battingOrder[nextBatterIndex];

        if (nextBatter) {
          if (striker === null) {
            striker = nextBatter;
          } else {
            nonStriker = nextBatter;
          }

          nextBatterIndex += 1;
        }
      }

      // 12. Change ends after a completed over
      const overCompleted =
        isLegal && newLegalBalls % 6 === 0;

      if (overCompleted) {
        if (striker && nonStriker) {
          [striker, nonStriker] = [nonStriker, striker];
        }

        // Change bowler for the next over
        if (bowlingOrder.length > 1) {
          const currentBowlerIndex = bowlingOrder.indexOf(currentBowler);

          const nextBowlerIndex =
            currentBowlerIndex === -1
              ? 0
              : (currentBowlerIndex + 1) % bowlingOrder.length;

          currentBowler = bowlingOrder[nextBowlerIndex];
        }
      }

      // 13. Determine innings completion
      const targetReached =
        innings.target !== null &&
        innings.target !== undefined &&
        newTotalRuns >= innings.target;

      const inningsCompleted =
        newWickets >= 10 ||
        newLegalBalls >= match.oversLimit * 6 ||
        targetReached;

        if (overCompleted || inningsCompleted) {
        completedOverNumber = overNumber;
      }

      // Clear unused batting positions after innings ends
      if (inningsCompleted) {
        striker = null;
        nonStriker = null;
      }

      // 14. Update innings score and batting state
      await Innings.updateOne(
        { _id: inningsId },
        {
          $inc: {
            totalRuns: totalRuns,
            wickets: hasWicket ? 1 : 0,
            legalBalls: isLegal ? 1 : 0
          },

          $set: {
            striker,
            nonStriker,
            currentBowler,
            nextBatterIndex,
            dismissedPlayers,
            ...(inningsCompleted
              ? {
                  status: "COMPLETED",
                  completedAt: new Date()
                }
              : {})
          }
        },
        { session }
      );

      // 15. Update match's completed overs
      await Match.updateOne(
        { _id: matchId },
        {
          $set: {
            currentOverNumber: Math.floor(newLegalBalls / 6)
          }
        },
        { session }
      );

      savedBall = ball;
    });

 // 16. Broadcast ball immediately after transaction commits
broadcastBall(savedBall);

const isImportantDelivery =
  savedBall.isWicket ||
  savedBall.totalRuns >= 4 ||
  savedBall.ballNumber === 6;

if (isImportantDelivery) {
  generateCommentaryInBackground(savedBall);
} else {
  const fallback = generateFallbackCommentary(savedBall);

  Ball.findByIdAndUpdate(
    savedBall._id,
    {
      $set: {
        commentary: fallback,
        commentaryStatus: "COMPLETED"
      }
    },
    { returnDocument: "after" }
  )
    .then((updatedBall) => {
      if (updatedBall) {
        broadcastCommentaryUpdate(updatedBall);
      }
    })
    .catch((error) => {
      console.error("Fallback commentary failed:", error.message);
    });
}

// 17. Score predictions after the over or innings completes
if (completedOverNumber !== null) {
  try {
    await scorePredictionsForOver({
      matchId,
      inningsId,
      inningsNumber: completedInningsNumber,
      over: completedOverNumber,
      inningsStartedAt
    });
  } catch (error) {
    console.error(
      "Prediction scoring failed:",
      error.message
    );
  }
}

return savedBall;

  } finally {
    await session.endSession();
  }
};

module.exports = {
  recordDelivery
};
