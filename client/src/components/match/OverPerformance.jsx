
import { useEffect, useMemo, useRef, useState } from "react";
import matchService from "../../services/matchService";

function OverPerformance({ matchId, inningsList = [] }) {
  const [balls, setBalls] = useState([]);
  const [selectedInnings, setSelectedInnings] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const lastSeqRef = useRef(0);
  const fetchingRef = useRef(false);

  useEffect(() => {
    let active = true;

    lastSeqRef.current = 0;
    fetchingRef.current = false;
    setBalls([]);
    setLoading(true);

    const fetchBalls = async () => {
      if (fetchingRef.current) return;
      fetchingRef.current = true;

      try {
        let hasMore = true;

        while (hasMore && active) {
          const data = await matchService.getBalls(
            matchId,
            lastSeqRef.current
          );

          if (!active) return;

          const newBalls = data.balls || [];
          if (newBalls.length === 0) break;

          const lastBall = newBalls[newBalls.length - 1];
          lastSeqRef.current = Number(lastBall.seq);

          setBalls((previous) => {
            const existing = new Map(
              previous.map((ball) => [Number(ball.seq), ball])
            );

            newBalls.forEach((ball) => {
              existing.set(Number(ball.seq), ball);
            });

            return Array.from(existing.values()).sort(
              (a, b) => Number(a.seq) - Number(b.seq)
            );
          });

          hasMore = newBalls.length === 500;
        }

        if (active) setError("");
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load over performance.");
        }
      } finally {
        fetchingRef.current = false;
        if (active) setLoading(false);
      }
    };

    fetchBalls();
    const interval = setInterval(fetchBalls, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [matchId]);

  const activeInnings = inningsList.find(
    (innings) =>
      Number(innings.inningsNumber) === selectedInnings
  );

  const inningsId = activeInnings?._id;

  const inningsBalls = useMemo(() => {
    if (!inningsId) return [];

    return balls
      .filter(
        (ball) =>
          String(ball.inningsId?._id || ball.inningsId) ===
          String(inningsId)
      )
      .sort((a, b) => Number(a.seq) - Number(b.seq));
  }, [balls, inningsId]);

  const overs = useMemo(() => {
    const grouped = {};

    inningsBalls.forEach((ball) => {
      const overNumber = Number(ball.overNumber);

      if (!grouped[overNumber]) {
        grouped[overNumber] = {
          overNumber,
          runs: 0,
          wickets: 0,
          deliveries: [],
        };
      }

      grouped[overNumber].runs += Number(ball.totalRuns || 0);
      grouped[overNumber].wickets += ball.isWicket ? 1 : 0;
      grouped[overNumber].deliveries.push(ball);
    });

    const sortedOvers = Object.values(grouped).sort(
      (a, b) => a.overNumber - b.overNumber
    );

    return sortedOvers
      .map((over, index) => ({
        ...over,
        cumulativeRuns: sortedOvers
          .slice(0, index + 1)
          .reduce((total, item) => total + item.runs, 0),
        cumulativeWickets: sortedOvers
          .slice(0, index + 1)
          .reduce((total, item) => total + item.wickets, 0),
      }))
      .reverse();
  }, [inningsBalls]);

  const getBallLabel = (ball) => {
    if (ball.isWicket) return "W";
    if (ball.extras?.wides) return `Wd${ball.extras.wides}`;
    if (ball.extras?.noBalls) {
      return ball.batterRuns
        ? `Nb+${ball.batterRuns}`
        : "Nb";
    }
    if (ball.extras?.byes) return `B${ball.extras.byes}`;
    if (ball.extras?.legByes) return `Lb${ball.extras.legByes}`;

    return String(ball.totalRuns || "·");
  };

  const getBatterStats = (deliveries) => {
    const stats = {};

    deliveries.forEach((ball) => {
      const name = ball.striker;
      if (!name) return;

      if (!stats[name]) {
        stats[name] = { runs: 0, balls: 0 };
      }

      stats[name].runs += Number(ball.batterRuns || 0);

      if (!ball.extras?.wides) {
        stats[name].balls += 1;
      }
    });

    return Object.entries(stats);
  };

  const getBowlerStats = (deliveries) => {
    const runs = deliveries.reduce((total, ball) => {
      const extras = ball.extras || {};
      const excluded =
        Number(extras.byes || 0) +
        Number(extras.legByes || 0) +
        Number(extras.penalty || 0);

      return total + Number(ball.totalRuns || 0) - excluded;
    }, 0);

    const wickets = deliveries.filter(
      (ball) =>
        ball.isWicket &&
        ![
          "RUN OUT",
          "RETIRED HURT",
          "OBSTRUCTING THE FIELD",
        ].includes(
          String(ball.wicket?.dismissalType || "").toUpperCase()
        )
    ).length;

    return { runs, wickets };
  };

  if (loading) {
    return (
      <section className="rounded-2xl border border-white/10 bg-[#111827] p-5">
        <p className="text-sm text-gray-400">
          Loading over performance...
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111827] p-4">
      <h2 className="text-lg font-bold">Over Performance</h2>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {[1, 2].map((number) => {
          const innings = inningsList.find(
            (item) => Number(item.inningsNumber) === number
          );

          return (
            <button
              key={number}
              type="button"
              onClick={() => setSelectedInnings(number)}
              className={`rounded-full px-2 py-3 text-xs font-semibold sm:text-sm ${
                selectedInnings === number
                  ? "bg-[#B6F34A] text-black"
                  : "bg-white/10 text-gray-300"
              }`}
            >
              {number === 1 ? "1st Innings" : "2nd Innings"}
              {innings?.battingTeam
                ? ` · ${innings.battingTeam}`
                : ""}
            </button>
          );
        })}
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-400">{error}</p>
      )}

      {!activeInnings ? (
        <p className="mt-4 text-sm text-gray-400">
          Innings data is not available.
        </p>
      ) : overs.length === 0 ? (
        <p className="mt-4 text-sm text-gray-400">
          No over data available yet.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {overs.map((over) => {
            const firstBall = over.deliveries[0];
            const batterStats = getBatterStats(over.deliveries);
            const bowlerStats = getBowlerStats(over.deliveries);

            return (
              <article
                key={over.overNumber}
                className="rounded-xl border border-white/10 bg-[#17202D] p-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">
                      Over {over.overNumber}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Score: {over.cumulativeRuns}-
                      {over.cumulativeWickets}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold text-[#B6F34A]">
                      {over.runs}
                    </p>
                    <p className="text-[10px] text-gray-400">
                      OVER RUNS
                    </p>
                  </div>
                </div>

                <div className="my-3 flex flex-wrap gap-2">
                  {over.deliveries.map((ball) => (
                    <span
                      key={ball.seq}
                      className={`flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-semibold ${
                        ball.isWicket
                          ? "bg-red-500 text-white"
                          : Number(ball.totalRuns) === 4 ||
                            Number(ball.totalRuns) === 6
                          ? "bg-[#B6F34A] text-black"
                          : "bg-[#273244] text-white"
                      }`}
                    >
                      {getBallLabel(ball)}
                    </span>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-3">
                  <p className="mb-2 text-xs font-semibold text-gray-400">
                    BATTERS
                  </p>

                  {batterStats.map(([name, stats]) => (
                    <div
                      key={name}
                      className="mb-1 flex justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-gray-200">
                        {name}
                      </span>
                      <span className="whitespace-nowrap text-gray-300">
                        {stats.runs} ({stats.balls})
                      </span>
                    </div>
                  ))}

                  <div className="mt-3 flex justify-between gap-2 border-t border-white/10 pt-2 text-xs">
                    <span className="truncate text-gray-400">
                      {firstBall?.bowler || "Bowler"}
                    </span>
                    <span className="whitespace-nowrap font-semibold text-gray-200">
                      {bowlerStats.runs} runs ·{" "}
                      {bowlerStats.wickets} wickets
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default OverPerformance;
