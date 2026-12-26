
import api from "./api";

const predictionService = {
  // Submit a prediction
  async submitPrediction(matchId, predictionData) {
    return api.post(`/matches/${matchId}/predictions`, predictionData);
  },

  // Get leaderboard
  async getLeaderboard(matchId) {
    return api.get(`/matches/${matchId}/leaderboard`);
  },
};

export default predictionService;
