
import { useEffect, useRef, useState } from "react";
import matchService from "../services/matchService";

function MatchCentre() {
  const [matchState, setMatchState] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState("Connecting");

  const lastSeqRef = useRef(0);

  const pendingCommentaryRef = useRef(new Map());

  
useEffect(() => {
  let active = true;
  let socket = null;
  let reconnectTimer = null;
  let isConnecting = false;

  const fetchMatchState = async () => {
    try {
      const data = await matchService.getMatchState("demo");

      if (!active) return null;

      setMatchState(data);
      setError("");

      return data;
    } catch (err) {
      if (active) {
        setError(err.message || "Unable to load match.");
      }

      return null;
    } finally {
      if (active) setLoading(false);
    }
  };

  const scheduleReconnect = () => {
    if (!active || reconnectTimer) return;

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWebSocket();
    }, 2000);
  };

  const connectWebSocket = async () => {
    if (!active || isConnecting) return;

    if (
      socket &&
      (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    isConnecting = true;

    const data = await fetchMatchState();

    if (!active) {
      isConnecting = false;
      return;
    }

    if (!data) {
      setConnection("Backend unavailable - retrying");
      isConnecting = false;
      scheduleReconnect();
      return;
    }

    if (lastSeqRef.current === 0) {
      lastSeqRef.current = Math.max(
        0,
        Number(data.match.nextSeq || 1) - 1
      );
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      setConnection("Authentication required");
      isConnecting = false;
      return;
    }

    const WS_URL =
      import.meta.env.VITE_WS_URL || "ws://localhost:5000/ws";

    const params = new URLSearchParams({
      matchId: "demo",
      since: String(lastSeqRef.current),
      token,
    });

    try {
      socket = new WebSocket(
        `${WS_URL}?${params.toString()}`
      );

      socket.onopen = () => {
        if (!active) return;

        isConnecting = false;
        setConnection("Connected");
        console.log("WebSocket connected");
      };

      socket.onmessage = async (event) => {
        if (!active) return;

        try {
          const message = JSON.parse(event.data);

          if (message.type === "error") {
            console.error("WebSocket error:", message.message);
            return;
          }

          if (message.type === "ball") {
            const seq = Number(message.seq);

            if (seq <= lastSeqRef.current) return;

            lastSeqRef.current = seq;

            const pendingCommentary =
              pendingCommentaryRef.current.get(seq);

            if (pendingCommentary) {
              pendingCommentaryRef.current.delete(seq);
            }

            const ballData = {
              ...message,
              ...(pendingCommentary || {}),
              displayKey: `${message.matchId}-${message.seq}`,
            };

            setBalls((previous) =>
              [ballData, ...previous].slice(0, 10)
            );

            await fetchMatchState();
          } else if (message.type === "commentary_update") {
            const seq = Number(message.seq);

            const commentaryData = {
              commentary: message.commentary,
              commentaryStatus: message.commentaryStatus,
            };

            setBalls((previous) => {
              const ballExists = previous.some(
                (ball) => Number(ball.seq) === seq
              );

              if (!ballExists) {
                pendingCommentaryRef.current.set(
                  seq,
                  commentaryData
                );

                return previous;
              }

              return previous.map((ball) =>
                Number(ball.seq) === seq
                  ? { ...ball, ...commentaryData }
                  : ball
              );
            });
          }
        } catch (err) {
          console.error("WebSocket message error:", err);
        }
      };

      socket.onclose = () => {
        if (!active) return;

        socket = null;
        isConnecting = false;

        setConnection("Reconnecting");
        scheduleReconnect();
      };

      socket.onerror = (err) => {
        console.error("WebSocket connection error:", err);

        if (socket) socket.close();
      };
    } catch (err) {
      console.error("WebSocket initialization failed:", err);

      socket = null;
      isConnecting = false;

      setConnection("Reconnecting");
      scheduleReconnect();
    }
  };

  connectWebSocket();

  return () => {
    active = false;

    clearTimeout(reconnectTimer);

    if (socket) {
      socket.close();
    }
  };
}, []);


  if (loading) {
    return <p className="p-6 text-gray-400">Loading live match...</p>;
  }

  if (!matchState) {
  return (
    <div className="p-6">
      <p className="text-gray-400">
        {loading
          ? "Loading live match..."
          : "Connecting to live match..."}
      </p>

      {error && (
        <p className="mt-2 text-sm text-yellow-400">
          {error}
        </p>
      )}
    </div>
  );
}

  const { match, innings } = matchState;

  const getBallLabel = (ball) => {
    if (ball.isWicket) return "WICKET";

    if (ball.extras?.wides) return "WIDE";
    if (ball.extras?.noBalls) return "NO BALL";

    if (ball.totalRuns === 6) return "SIX";
    if (ball.totalRuns === 4) return "FOUR";

    return `${ball.totalRuns} RUN${ball.totalRuns === 1 ? "" : "S"}`;
  };

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-widest text-[#B6F34A]">
          LIVE CRICKET
        </p>

        <h1 className="mt-2 text-2xl font-bold">Match Centre</h1>

        <p className="mt-2 text-sm text-gray-500">
          Follow every delivery, every moment.
        </p>
      </div>

      {/* Connection status */}
      <div className="flex items-center gap-2 text-xs">
        <span
          className={`h-2 w-2 rounded-full ${
            connection === "Connected"
              ? "bg-[#B6F34A]"
              : "bg-yellow-400"
          }`}
        />
        <span className="text-gray-400">
          WebSocket: {connection}
        </span>
      </div>

      {/* Scoreboard */}
      <div className="rounded-2xl border border-white/10 bg-[#111827] p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-400">LIVE MATCH</p>

          <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs text-red-400">
            {match.status}
          </span>
        </div>

        <h2 className="mt-4 text-xl font-bold">
          {match.teamA.shortName} vs {match.teamB.shortName}
        </h2>

        <p className="mt-1 text-sm text-gray-400">{match.venue}</p>

        <div className="mt-6">
          <p className="text-4xl font-black">
            {innings.totalRuns}/{innings.wickets}
          </p>

          <p className="mt-2 text-sm text-gray-400">
            {innings.battingTeam} · {innings.overs} Overs
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
          <div>
            <p className="text-xs text-gray-500">RUN RATE</p>
            <p className="mt-1 text-xl font-bold">{innings.runRate}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">INNINGS</p>
            <p className="mt-1 text-xl font-bold">
              {innings.inningsNumber}/2
            </p>
          </div>
        </div>
      </div>

      {/* Batting information */}
      <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
        <h3 className="font-semibold">Batting</h3>

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Striker</span>
            <span>{innings.striker || "—"}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Non-striker</span>
            <span>{innings.nonStriker || "—"}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Bowler</span>
            <span>{innings.currentBowler || "—"}</span>
          </div>
        </div>
      </div>

      {/* Ball-by-ball feed */}
      <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
        <h3 className="font-semibold">Ball-by-ball commentary</h3>

        {balls.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            Waiting for the next delivery...
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {balls.map((ball) => (
              <div
                key={ball.displayKey}
                className="flex items-start gap-3 border-b border-white/10 pb-3 last:border-0"
              >
                <span className="rounded-lg bg-white/10 px-3 py-2 text-xs font-bold">
                  {ball.overNumber}.{ball.ballNumber}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {getBallLabel(ball)}
                  </p>

                 <p className="mt-1 text-xs text-gray-400">
                  {ball.commentaryStatus === "PENDING"
                    ? "Generating AI commentary..."
                    : ball.commentaryStatus === "FAILED"
                    ? "AI commentary temporarily unavailable."
                    : ball.commentary || "Delivery recorded."}
                </p>

                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
    </section>
  );
}

export default MatchCentre;