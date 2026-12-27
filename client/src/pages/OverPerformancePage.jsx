import { useEffect, useState } from "react";
import OverPerformance from "../components/match/OverPerformance";
import matchService from "../services/matchService";

function OverPerformancePage() {
  const [matchState, setMatchState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchState = async () => {
      try {
        const data = await matchService.getMatchState("demo");

        if (active) {
          setMatchState(data);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load match.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchState();

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="p-5 text-gray-400">Loading...</p>;

  if (error || !matchState) {
    return <p className="p-5 text-red-400">{error || "Match unavailable."}</p>;
  }

  return (
    <div className="space-y-4 p-4 pb-24">
      <h1 className="text-xl font-bold">Over Performance</h1>

      <OverPerformance
        matchId={matchState.match._id}
        inningsList={matchState.allInnings || []}
      />
    </div>
  );
}

export default OverPerformancePage;