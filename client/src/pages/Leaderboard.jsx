
import { useEffect, useState } from "react";
import predictionService from "../services/predictionService";

function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const data = await predictionService.getLeaderboard("demo");
        setPlayers(data.leaderboard || []);
      } catch (err) {
        setError(err.message || "Failed to load leaderboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();

    // Refresh leaderboard every 5 seconds
    const interval = setInterval(fetchLeaderboard, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="p-6 text-white">Loading leaderboard...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 text-white">
      <div>
        <p className="text-sm text-gray-400">KRiKBUZZ LIVE</p>
        <h1 className="mt-1 text-3xl font-bold">Leaderboard</h1>
        <p className="mt-2 text-gray-400">
          See who's leading the prediction game.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-500/10 p-3 text-red-400">
          {error}
        </p>
      )}

      {!error && players.length === 0 && (
        <div className="rounded-xl border border-gray-700 bg-gray-900 p-6 text-center text-gray-400">
          No scored predictions yet. Make predictions and come back!
        </div>
      )}

      {players.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-gray-700 bg-gray-900">
          <div className="grid grid-cols-4 gap-2 border-b border-gray-700 p-4 text-xs font-semibold text-gray-400">
            <span>RANK</span>
            <span>PLAYER</span>
            <span className="text-center">CORRECT</span>
            <span className="text-right">POINTS</span>
          </div>

          {players.map((player) => (
            <div
              key={player.userId}
              className="grid grid-cols-4 items-center gap-2 border-b border-gray-800 p-4 last:border-0"
            >
              <span className="font-bold">#{player.rank}</span>

              <span className="truncate font-medium">
                {player.name || "Unknown"}
              </span>

              <span className="text-center text-gray-300">
                {player.correctPredictions}/{player.totalPredictions}
              </span>

              <span className="text-right font-bold text-yellow-400">
                {player.totalPoints}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Leaderboard;
