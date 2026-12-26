
const Match = require("../models/Match");
const Innings = require("../models/Innings");
const Prediction = require("../models/Prediction");

const VALID_BUCKETS = ["0-5", "6-10", "11+"];

const Ball = require("../models/Ball");


const createPrediction = async ({
  matchId,
  userId,
  inningsNumber,
  over,
  bucket
}) => {
  if (!matchId || !userId) {
    throw new Error("Match ID and user ID are required");
  }

  if (!Number.isInteger(inningsNumber) ||
      ![1, 2].includes(inningsNumber)) {
    throw new Error("Invalid innings number");
  }

  if (!Number.isInteger(over) || over < 1) {
    throw new Error("Invalid over number");
  }

  if (!VALID_BUCKETS.includes(bucket)) {
    throw new Error("Invalid prediction bucket");
  }

  const match = await Match.findById(matchId).lean();

  if (!match || match.status !== "LIVE") {
    throw new Error("Live match not found");
  }

  console.log("Prediction innings check:", {
  matchCurrentInnings: match.currentInnings,
  matchType: typeof match.currentInnings,
  requestedInnings: inningsNumber,
  requestedType: typeof inningsNumber
});

  if (match.currentInnings !== inningsNumber) {
    throw new Error("This innings is not currently active");
  }

  console.log("PREDICTION DEBUG:", {
  matchId,
  matchCurrentInnings: match.currentInnings,
  requestedInnings: inningsNumber,
  inningsType: typeof inningsNumber
});
  const innings = await Innings.findOne({
    matchId,
    inningsNumber,
    status: "IN_PROGRESS"
  }).lean();

  if (!innings) {
    throw new Error("Active innings not found");
  }

  if (over > match.oversLimit) {
    throw new Error("Invalid over for this match");
  }

  // A prediction is allowed only before that over's first delivery.
  const existingDelivery = await Ball.findOne({
  matchId,
  inningsId: innings._id,
  overNumber: over,
  createdAt: {
    $gte: innings.startedAt
  }
}).select("_id").lean();

if (existingDelivery) {
  throw new Error("Predictions for this over are locked");
}

  try {
   const prediction = await Prediction.create({
  matchId,
  userId,
  innings: inningsNumber,
  inningsStartedAt: innings.startedAt,
  over,
  bucket,
  status: "PENDING",
  points: 0
});

    return prediction;
  } catch (error) {
    if (error.code === 11000) {
      throw new Error("You have already predicted this over");
    }

    throw error;
  }
};


const scorePredictionsForOver = async ({
  matchId,
  inningsId,
  inningsNumber,
  over,
  inningsStartedAt
}) => {
  // Get deliveries from this specific demo innings cycle.
  const balls = await Ball.find({
    matchId,
    inningsId,
    overNumber: over,
    createdAt: { $gte: inningsStartedAt }
  }).select("totalRuns").lean();

  if (balls.length === 0) {
    return { scored: 0, actualRuns: 0 };
  }

  // Include batter runs and all extras.
  const actualRuns = balls.reduce(
    (total, ball) => total + ball.totalRuns,
    0
  );

  const actualBucket =
    actualRuns <= 5 ? "0-5" :
    actualRuns <= 10 ? "6-10" : "11+";

  const bucketOrder = ["0-5", "6-10", "11+"];

 const predictions = await Prediction.find({
  matchId,
  innings: inningsNumber,
  inningsStartedAt,
  over,
  status: "PENDING"
}).lean();

  let scored = 0;

  for (const prediction of predictions) {
    const predictedIndex = bucketOrder.indexOf(prediction.bucket);
    const actualIndex = bucketOrder.indexOf(actualBucket);

    const difference = Math.abs(predictedIndex - actualIndex);

    const points =
      difference === 0 ? 10 :
      difference === 1 ? 3 : 0;

    // Only score a prediction once.
    const result = await Prediction.updateOne(
      {
        _id: prediction._id,
        status: "PENDING"
      },
      {
        $set: {
          actualRuns,
          points,
          status: "SCORED",
          scoredAt: new Date()
        }
      }
    );

    if (result.modifiedCount === 1) {
      scored++;
    }
  }

  console.log(
    `Predictions scored | Innings ${inningsNumber} | Over ${over} | Runs ${actualRuns} | Bucket ${actualBucket} | Count ${scored}`
  );

  return { scored, actualRuns, actualBucket };
};


module.exports = {
  createPrediction,
  scorePredictionsForOver
};
