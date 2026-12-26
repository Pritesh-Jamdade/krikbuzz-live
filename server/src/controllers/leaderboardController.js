
const Prediction = require("../models/Prediction");
const Match = require("../models/Match");

const getLeaderboard = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      return res.status(404).json({
        success: false,
        message: "Match not found"
      });
    }

    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId,
          status: "SCORED"
        }
      },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          totalPredictions: { $sum: 1 },
          correctPredictions: {
            $sum: {
              $cond: [{ $eq: ["$points", 10] }, 1, 0]
            }
          }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $unwind: {
          path: "$user",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: { $ifNull: ["$user.name", "Unknown User"] },
          totalPoints: 1,
          totalPredictions: 1,
          correctPredictions: 1
        }
      },
      {
        $sort: {
          totalPoints: -1,
          correctPredictions: -1,
          name: 1
        }
      }
    ]);

    const rankedLeaderboard = leaderboard.map((player, index) => ({
      rank: index + 1,
      ...player
    }));

    return res.status(200).json({
      success: true,
      count: rankedLeaderboard.length,
      leaderboard: rankedLeaderboard
    });

  } catch (error) {
    next(error);
  }
};

module.exports = { getLeaderboard };
