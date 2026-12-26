
const Match = require("../models/Match");
const Innings = require("../models/Innings");
const { recordDelivery } = require("../services/ballService");

const simulateDelivery = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;

    const match = await Match.findOne({
      _id: matchId,
      status: "LIVE"
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Live match not found"
      });
    }

    const innings = await Innings.findOne({
      matchId,
      inningsNumber: match.currentInnings,
      status: "IN_PROGRESS"
    });

    if (!innings) {
      return res.status(404).json({
        success: false,
        message: "Active innings not found"
      });
    }

    // One test delivery. This will become part of
    // the continuous simulator in the next step.
    const ball = await recordDelivery({
      matchId,
      inningsId: innings._id,
      striker: "Rohit Sharma",
      nonStriker: "Ishan Kishan",
      bowler: "Deepak Chahar",
      batterRuns: 1
    });

    return res.status(201).json({
      success: true,
      message: "Simulated delivery recorded",
      ball
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  simulateDelivery
};
