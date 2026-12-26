
import api from "./api";

const matchService = {
  // Fetch all available matches
  async getMatches() {
    return api.get("/matches");
  },

  async getMatchState(matchId) {
  return api.get(`/matches/${matchId}/state`);
  },

  // Fetch ball-by-ball history
  async getBalls(matchId, since = 0) {
    return api.get(`/matches/${matchId}/balls?since=${since}`);
  },

  // Fetch match leaderboard
  async getLeaderboard(matchId) {
    return api.get(`/matches/${matchId}/leaderboard`);
  },
};

export default matchService;
