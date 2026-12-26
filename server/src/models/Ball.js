const mongoose = require("mongoose");

// Extras breakdown
const extrasSchema = new mongoose.Schema(
  {
    wides: {
      type: Number,
      min: 0,
      default: 0
    },

    noBalls: {
      type: Number,
      min: 0,
      default: 0
    },

    byes: {
      type: Number,
      min: 0,
      default: 0
    },

    legByes: {
      type: Number,
      min: 0,
      default: 0
    },

    penalty: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  {
    _id: false
  }
);

// Wicket information
const wicketSchema = new mongoose.Schema(
  {
    playerOut: {
      type: String,
      trim: true,
      default: null
    },

    dismissalType: {
      type: String,
      enum: [
        "BOWLED",
        "CAUGHT",
        "LBW",
        "RUN_OUT",
        "STUMPED",
        "HIT_WICKET",
        "RETIRED_OUT",
        "OBSTRUCTING_FIELD",
        "OTHER",
        null
      ],
      default: null
    }
  },
  {
    _id: false
  }
);

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      ref: "Match",
      required: true
    },

    inningsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Innings",
      required: true
    },

    // Unique sequence across the entire match
    seq: {
      type: Number,
      required: true,
      min: 1
    },

    // One-based over number
    overNumber: {
      type: Number,
      required: true,
      min: 1
    },

    // Legal-ball position within the over (1-6)
    // Illegal deliveries retain the next legal-ball position.
    ballNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 6
    },

    striker: {
      type: String,
      required: true,
      trim: true
    },

    nonStriker: {
      type: String,
      required: true,
      trim: true
    },

    bowler: {
      type: String,
      required: true,
      trim: true
    },

    batterRuns: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    extras: {
      type: extrasSchema,
      default: () => ({})
    },

    // Total runs from this delivery
    totalRuns: {
      type: Number,
      required: true,
      min: 0
    },

    // False for wides and no-balls
    isLegal: {
      type: Boolean,
      required: true
    },

    isWicket: {
      type: Boolean,
      default: false
    },

    wicket: {
      type: wicketSchema,
      default: () => ({})
    },

    // AI commentary is generated asynchronously
    commentary: {
      type: String,
      default: null
    },

    commentaryStatus: {
      type: String,
      enum: ["PENDING", "COMPLETED", "FAILED"],
      default: "PENDING"
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate delivery sequence numbers within a match
ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
);

// Efficient innings delivery history queries
ballSchema.index({
  matchId: 1,
  inningsId: 1,
  seq: 1
});

const Ball = mongoose.model("Ball", ballSchema);

module.exports = Ball;