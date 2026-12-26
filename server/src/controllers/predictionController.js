
const { createPrediction } = require("../services/predictionService");

const submitPrediction = async (req, res, next) => {
  try {
    const { id: matchId } = req.params;
  
    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({
        success: false,
        message: "Request body is required"
      });
    }

    const { innings, over, bucket } = req.body;

    const prediction = await createPrediction({
      matchId,
      userId: req.user.id,
      inningsNumber: innings,
      over,
      bucket
    });

    return res.status(201).json({
      success: true,
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    if (
      error.message === "You have already predicted this over" ||
      error.message === "Predictions for this over are locked"
    ) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }

    if (
      error.message === "Invalid innings number" ||
      error.message === "Invalid over number" ||
      error.message === "Invalid prediction bucket"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    if (
      error.message === "Live match not found" ||
      error.message === "This innings is not currently active"
    ) {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    next(error);
  }
};

module.exports = {
  submitPrediction
};
