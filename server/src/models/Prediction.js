
const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    innings: {
      type: Number,
      required: true,
      enum: [1, 2]
    },

    // Identifies the specific demo innings cycle.
    inningsStartedAt: {
      type: Date,
      required: true
    },

    over: {
      type: Number,
      required: true,
      min: 1,
      max: 50
    },

    bucket: {
      type: String,
      required: true,
      enum: ["0-5", "6-10", "11+"]
    },

    actualRuns: {
      type: Number,
      default: null,
      min: 0
    },

    points: {
      type: Number,
      default: 0,
      min: 0
    },

    status: {
      type: String,
      enum: ["PENDING", "SCORED"],
      default: "PENDING"
    },

    lockedAt: {
      type: Date,
      default: null
    },

    scoredAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// One prediction per user, per over, per innings cycle.
predictionSchema.index(
  {
    matchId: 1,
    userId: 1,
    innings: 1,
    over: 1,
    inningsStartedAt: 1
  },
  {
    unique: true
  }
);

// Efficient retrieval during over scoring.
predictionSchema.index({
  matchId: 1,
  innings: 1,
  inningsStartedAt: 1,
  over: 1,
  status: 1
});

const Prediction = mongoose.model("Prediction", predictionSchema);

module.exports = Prediction;
