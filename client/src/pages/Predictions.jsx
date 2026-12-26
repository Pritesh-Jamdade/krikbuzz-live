
import { useEffect, useState } from "react";
import matchService from "../services/matchService";
import predictionService from "../services/predictionService";

function Predictions() {
  const [match, setMatch] = useState(null);
  const [innings, setInnings] = useState(1);
  const [over, setOver] = useState(1);
  const [bucket, setBucket] = useState("6-10");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const data = await matchService.getMatches();

        const matches = data.matches || [];
        const liveMatch =
          matches.find((item) => item._id === "demo") ||
          matches.find((item) => item.status === "LIVE");

        if (!liveMatch) {
          setError("No live match is currently available.");
          return;
        }

        setMatch(liveMatch);
        setInnings(liveMatch.currentInnings || 1);

        const nextOver = (liveMatch.currentOverNumber || 0) + 1;
        setOver(Math.min(nextOver, liveMatch.oversLimit || 20));
      } catch (err) {
        setError(err.message || "Failed to load match.");
      } finally {
        setLoading(false);
      }
    };

    fetchMatch();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!match) return;

    setSubmitting(true);
    setMessage("");
    setError("");

    try {
      await predictionService.submitPrediction(match._id, {
        innings,
        over,
        bucket,
      });

      setMessage("Your prediction was submitted successfully!");
    } catch (err) {
      setError(err.message || "Failed to submit prediction.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-white">Loading match...</div>;
  }

  if (!match) {
    return <div className="p-6 text-red-400">{error}</div>;
  }

  const teamA = match.teamA?.shortName || "Team A";
  const teamB = match.teamB?.shortName || "Team B";

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 text-white">
      <div>
        <p className="text-sm text-gray-400">KRiKBUZZ LIVE</p>
        <h1 className="mt-1 text-3xl font-bold">Match Predictions</h1>
        <p className="mt-2 text-gray-400">
          Predict the total runs scored in an over.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-700 bg-gray-900 p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-400">LIVE MATCH</span>
          <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs text-red-400">
            {match.status}
          </span>
        </div>

        <h2 className="mt-3 text-xl font-bold">
          {teamA} vs {teamB}
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Innings {match.currentInnings} · {match.oversLimit || 20} overs
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-gray-700 bg-gray-900 p-5"
      >
        <div>
          <label className="mb-2 block text-sm font-medium">
            Select innings
          </label>

          <select
            value={innings}
            onChange={(e) => setInnings(Number(e.target.value))}
            className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3"
          >
            <option value={1}>First Innings</option>
            <option value={2}>Second Innings</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Select over
          </label>

          <select
            value={over}
            onChange={(e) => setOver(Number(e.target.value))}
            className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3"
          >
            {Array.from(
              { length: match.oversLimit || 20 },
              (_, index) => index + 1
            ).map((number) => (
              <option key={number} value={number}>
                Over {number}
              </option>
            ))}
          </select>

          <p className="mt-2 text-xs text-gray-400">
            Predictions are accepted only before the selected over begins.
          </p>
        </div>

        <div>
          <label className="mb-3 block text-sm font-medium">
            How many runs will be scored?
          </label>

          <div className="grid grid-cols-3 gap-3">
            {["0-5", "6-10", "11+"].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setBucket(option)}
                className={`rounded-xl border p-4 font-bold transition ${
                  bucket === option
                    ? "border-blue-500 bg-blue-600 text-white"
                    : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {message && (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
            {message}
          </p>
        )}

        {error && (
          <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Prediction"}
        </button>
      </form>
    </div>
  );
}

export default Predictions;
