
const mongoose = require("mongoose");

const aiConversationSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    question: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },

    answer: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Efficiently fetch one user's latest conversation history.
aiConversationSchema.index({
  userId: 1,
  matchId: 1,
  createdAt: -1,
});

const AIConversation = mongoose.model(
  "AIConversation",
  aiConversationSchema
);

module.exports = AIConversation;
