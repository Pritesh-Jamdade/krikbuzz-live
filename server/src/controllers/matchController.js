
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const Innings = require("../models/Innings");

// GET /api/matches
const getMatches = async (req, res, next) => {
  try {
    const matches = await Match.find()
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches
    });
  } catch (error) {
    next(error);
  }
};


const getMatchState = async (req, res, next) => {
  try {
    const { id } = req.params;

    const match = await Match.findById(id).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const innings = await Innings.findOne({
      matchId: id,
      inningsNumber: match.currentInnings,
    }).lean();

    if (!innings) {
      return res.status(404).json({
        success: false,
        message: "Current innings not found",
      });
    }

    const legalBalls = innings.legalBalls || 0;
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    const runRate =
      legalBalls > 0
        ? Number((innings.totalRuns / (legalBalls / 6)).toFixed(2))
        : 0;

    return res.status(200).json({
      success: true,
      match,
      innings: {
        ...innings,
        overs,
        runRate,
      },
    });
  } catch (error) {
    next(error);
  }
};


// GET /api/matches/:id/balls?since=0
const getBalls = async (req, res, next) => {
  try {
    const { id } = req.params;
    const since = req.query.since ?? "0";

    // Validate sequence number
    if (!/^\d+$/.test(since)) {
      return res.status(400).json({
        success: false,
        message: "since must be a non-negative integer"
      });
    }

    const sinceSeq = Number(since);

    if (!Number.isSafeInteger(sinceSeq)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sequence number"
      });
    }

    // Check whether match exists
    const matchExists = await Match.exists({ _id: id });

    if (!matchExists) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    // Retrieve balls after the supplied sequence
    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: sinceSeq }
    })
      .sort({ seq: 1 })
      .limit(500)
      .lean();

    return res.status(200).json({
      success: true,
      balls
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMatches,
  getBalls,
  getMatchState,
};