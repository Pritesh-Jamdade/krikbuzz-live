// const { askCricketQuestion } = require("../services/geminiService");

// const askMatch = async (req, res) => {
//   try {
//     const { question } = req.body;

//     if (typeof question !== "string" || !question.trim()) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide a valid question.",
//       });
//     }

//     if (question.length > 500) {
//       return res.status(400).json({
//         success: false,
//         message: "Question cannot exceed 500 characters.",
//       });
//     }

//     const answer = await askCricketQuestion(question.trim());

//     return res.status(200).json({
//       success: true,
//       answer,
//     });
//   } catch (error) {
//     console.error("Ask Match error:", error.message);

//     const errorMessage = error.message || "";

//     const isQuotaError =
//       error.status === 429 ||
//       error.statusCode === 429 ||
//       errorMessage.includes("429") ||
//       errorMessage.includes("RESOURCE_EXHAUSTED") ||
//       errorMessage.toLowerCase().includes("quota");

//     if (isQuotaError) {
//       return res.status(503).json({
//         success: false,
//         message:
//           "The AI assistant has reached its daily request limit. Please try again later.",
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       message: "Unable to answer your question right now.",
//     });
//   }
// };

// module.exports = { askMatch };



// const Match = require("../models/Match");
// const Innings = require("../models/Innings");
// const Ball = require("../models/Ball");
// const { askCricketQuestion } = require("../services/geminiService");

// const askMatch = async (req, res, next) => {
//   try {
//     const { id: matchId } = req.params;
//     const { question } = req.body;

//     if (typeof question !== "string" || !question.trim()) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide a valid question.",
//       });
//     }

//     if (question.trim().length > 500) {
//       return res.status(400).json({
//         success: false,
//         message: "Question cannot exceed 500 characters.",
//       });
//     }

//     const match = await Match.findById(matchId).lean();

//     if (!match) {
//       return res.status(404).json({
//         success: false,
//         message: "Match not found.",
//       });
//     }

//     const inningsList = await Innings.find({ matchId })
//       .sort({ inningsNumber: 1 })
//       .lean();

//     const currentInnings = inningsList.find(
//       (innings) => innings.inningsNumber === match.currentInnings
//     );

//     if (!currentInnings) {
//       return res.status(404).json({
//         success: false,
//         message: "Match innings data not found.",
//       });
//     }

//     const topScorers = await Ball.aggregate([
//       {
//         $match: {
//           matchId,
//           inningsId: currentInnings._id,
//         },
//       },
//       {
//         $group: {
//           _id: "$striker",
//           runs: { $sum: "$batterRuns" },
//         },
//       },
//       { $sort: { runs: -1, _id: 1 } },
//       { $limit: 5 },
//     ]);

//     const legalBalls = currentInnings.legalBalls || 0;

//     const matchContext = {
//       match: match.name,
//       teamA: match.teamA.name,
//       teamB: match.teamB.name,
//       venue: match.venue,
//       status: match.status,
//       currentInnings: currentInnings.inningsNumber,
//       battingTeam: currentInnings.battingTeam,
//       bowlingTeam: currentInnings.bowlingTeam,
//       score: currentInnings.totalRuns,
//       wickets: currentInnings.wickets,
//       overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
//       runRate:
//         legalBalls > 0
//           ? Number(
//               (currentInnings.totalRuns / (legalBalls / 6)).toFixed(2)
//             )
//           : 0,
//       target: currentInnings.target,
//       striker: currentInnings.striker,
//       nonStriker: currentInnings.nonStriker,
//       currentBowler: currentInnings.currentBowler,
//       topScorers,
//       innings: inningsList.map((innings) => ({
//         inningsNumber: innings.inningsNumber,
//         battingTeam: innings.battingTeam,
//         totalRuns: innings.totalRuns,
//         wickets: innings.wickets,
//         legalBalls: innings.legalBalls,
//         status: innings.status,
//       })),
//     };

//     const answer = await askCricketQuestion(
//       question.trim(),
//       matchContext
//     );

//     return res.status(200).json({
//       success: true,
//       answer,
//     });
//   } catch (error) {
//     console.error("Ask Match error:", error.message);

//     if (
//       error.code === "GEMINI_QUOTA_EXHAUSTED" ||
//       error.status === 429
//     ) {
//       return res.status(503).json({
//         success: false,
//         message:
//           "The AI assistant has reached its daily request limit. Please try again later.",
//       });
//     }

//     next(error);
//   }
// };

// module.exports = { askMatch };




const Match = require("../models/Match");
const Innings = require("../models/Innings");
const Ball = require("../models/Ball");
const AIConversation = require("../models/AIConversation");

const { askCricketQuestion } = require("../services/geminiService");

// Ask a question and save the conversation.
const askMatch = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;
    const { question } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Question must be between 1 and 500 characters.",
      });
    }

    const match = await Match.findById(matchId).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const inningsList = await Innings.find({ matchId })
      .sort({ inningsNumber: 1 })
      .lean();

    const currentInnings = inningsList.find(
      (innings) => innings.inningsNumber === match.currentInnings
    );

    if (!currentInnings) {
      return res.status(404).json({
        success: false,
        message: "Current innings not found.",
      });
    }

    const topScorers = await Ball.aggregate([
      {
        $match: {
          matchId,
          inningsId: currentInnings._id,
        },
      },
      {
        $group: {
          _id: "$striker",
          runs: { $sum: "$batterRuns" },
        },
      },
      { $sort: { runs: -1, _id: 1 } },
      { $limit: 5 },
    ]);

    const legalBalls = currentInnings.legalBalls || 0;

    const matchContext = {
      match: match.name,
      teamA: match.teamA.name,
      teamB: match.teamB.name,
      venue: match.venue,
      status: match.status,
      currentInnings: currentInnings.inningsNumber,
      battingTeam: currentInnings.battingTeam,
      bowlingTeam: currentInnings.bowlingTeam,
      score: currentInnings.totalRuns,
      wickets: currentInnings.wickets,
      overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
      runRate:
        legalBalls > 0
          ? Number(
              (currentInnings.totalRuns / (legalBalls / 6)).toFixed(2)
            )
          : 0,
      target: currentInnings.target,
      striker: currentInnings.striker,
      nonStriker: currentInnings.nonStriker,
      currentBowler: currentInnings.currentBowler,
      topScorers,
      innings: inningsList.map((innings) => ({
        inningsNumber: innings.inningsNumber,
        battingTeam: innings.battingTeam,
        totalRuns: innings.totalRuns,
        wickets: innings.wickets,
        legalBalls: innings.legalBalls,
        status: innings.status,
      })),
    };

    const cleanQuestion = question.trim();

    const answer = await askCricketQuestion(
      cleanQuestion,
      matchContext
    );

    // Save only after a successful AI response.
    const conversation = await AIConversation.create({
      userId: req.user.id,
      matchId,
      question: cleanQuestion,
      answer,
    });

    return res.status(200).json({
      success: true,
      answer,
      conversation,
    });
  } catch (error) {
    console.error("Ask Match error:", error.message);

    if (
      error.code === "GEMINI_QUOTA_EXHAUSTED" ||
      error.status === 429
    ) {
      return res.status(503).json({
        success: false,
        message: "AI service is temporarily unavailable. Please try again later.",
      });
    }

    next(error);
  }
};

// Retrieve the logged-in user's conversation history.
const getAIHistory = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;

    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const conversations = await AIConversation.find({
      userId: req.user.id,
      matchId,
    })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  askMatch,
  getAIHistory,
};
