
const mongoose = require("mongoose");

const inningsSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      ref: "Match",
      required: true
    },

    inningsNumber: {
      type: Number,
      required: true,
      enum: [1, 2]
    },

    battingTeam: {
      type: String,
      required: true,
      trim: true
    },

    bowlingTeam: {
      type: String,
      required: true,
      trim: true
    },

    // Batting lineup in batting order
    battingOrder: {
      type: [String],
      default: []
    },

    // Bowling lineup used by the simulator
    bowlingOrder: {
      type: [String],
      default: []
    },

    // Currently active batters
    striker: {
      type: String,
      default: null,
      trim: true
    },

    nonStriker: {
      type: String,
      default: null,
      trim: true
    },

    // Current bowler
    currentBowler: {
      type: String,
      default: null,
      trim: true
    },

    // Index of the next batter to enter
    nextBatterIndex: {
      type: Number,
      min: 2,
      default: 2
    },

    // Players already dismissed
    dismissedPlayers: {
      type: [String],
      default: []
    },

    totalRuns: {
      type: Number,
      min: 0,
      default: 0
    },

    wickets: {
      type: Number,
      min: 0,
      max: 10,
      default: 0
    },

    // Counts legal deliveries only
    legalBalls: {
      type: Number,
      min: 0,
      default: 0
    },

    target: {
      type: Number,
      min: 1,
      default: null
    },

    status: {
      type: String,
      enum: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED"],
      default: "NOT_STARTED"
    },

    startedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Only one innings of each number per match
inningsSchema.index(
  { matchId: 1, inningsNumber: 1 },
  { unique: true }
);

// Efficiently find active innings
inningsSchema.index({ matchId: 1, status: 1 });

const Innings = mongoose.model("Innings", inningsSchema);

module.exports = Innings;
