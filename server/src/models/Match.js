const mongoose = require("mongoose");

// Reusable team structure
const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    shortName: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 5
    }
  },
  {
    _id: false
  }
);

const matchSchema = new mongoose.Schema(
  {
    // Allows our demo match to use the exact ID "demo"
    _id: {
      type: String,
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    teamA: {
      type: teamSchema,
      required: true
    },

    teamB: {
      type: teamSchema,
      required: true
    },

    venue: {
      type: String,
      trim: true,
      default: "Demo Stadium"
    },

    status: {
      type: String,
      enum: ["UPCOMING", "LIVE", "COMPLETED"],
      default: "UPCOMING"
    },

    currentInnings: {
      type: Number,
      min: 1,
      max: 2,
      default: 1
    },

    currentOverNumber: {
      type: Number,
      min: 0,
      default: 0
    },

    // Next sequence number to allocate to a delivery
    nextSeq: {
      type: Number,
      min: 1,
      default: 1
    },

    oversLimit: {
      type: Number,
      min: 1,
      max: 50,
      default: 20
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

// Useful when fetching live matches
matchSchema.index({ status: 1, updatedAt: -1 });

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;