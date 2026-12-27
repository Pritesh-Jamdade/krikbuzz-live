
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

    const allInnings = await Innings.find({
      matchId: id,
    })
      .sort({ inningsNumber: 1 })
      .lean();

    if (allInnings.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Match innings not found",
      });
    }

    const formattedInnings = allInnings.map((item) => {
      const legalBalls = item.legalBalls || 0;

      const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

      const runRate =
        legalBalls > 0
          ? Number((item.totalRuns / (legalBalls / 6)).toFixed(2))
          : 0;

      return {
        ...item,
        overs,
        runRate,
      };
    });

    const innings = formattedInnings.find(
      (item) => item.inningsNumber === match.currentInnings
    );

    if (!innings) {
      return res.status(404).json({
        success: false,
        message: "Current innings not found",
      });
    }

    return res.status(200).json({
      success: true,
      match,
      innings,
      allInnings: formattedInnings,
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
    const limitValue = req.query.limit ?? "500";

    if (!/^\d+$/.test(since) || !/^\d+$/.test(limitValue)) {
      return res.status(400).json({
        success: false,
        message: "since and limit must be non-negative integers"
      });
    }

    const sinceSeq = Number(since);
    const limit = Number(limitValue);

    if (
      !Number.isSafeInteger(sinceSeq) ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sequence number or limit. Limit must be between 1 and 1000."
      });
    }

    const matchExists = await Match.exists({ _id: id });

    if (!matchExists) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: sinceSeq }
    })
      .sort({ seq: 1 })
      .limit(limit)
      .lean();

    const lastSeq = balls.length
      ? balls[balls.length - 1].seq
      : sinceSeq;

    return res.status(200).json({
      success: true,
      balls,
      pagination: {
        limit,
        count: balls.length,
        lastSeq,
        hasMore: balls.length === limit
      }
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