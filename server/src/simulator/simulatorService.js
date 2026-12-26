
const Match = require("../models/Match");
const Innings = require("../models/Innings");

const { generateDelivery } = require("./deliveryGenerator");
const { recordDelivery } = require("../services/ballService");

const {
  startSecondInnings,
  completeMatch,
  resetDemoMatch
} = require("../services/matchLifecycleService");

const DELIVERY_INTERVAL = 2500;
const DEMO_RESET_DELAY = 10000;

const activeSimulators = new Map();

const stopSimulator = (matchId) => {
  const simulator = activeSimulators.get(matchId);

  if (!simulator) return;

  simulator.running = false;

  if (simulator.timer) {
    clearTimeout(simulator.timer);
  }

  activeSimulators.delete(matchId);

  console.log(`Simulator stopped for match: ${matchId}`);
};

const startSimulator = async (matchId = "demo") => {
  if (activeSimulators.has(matchId)) {
    console.log(`Simulator already running for match: ${matchId}`);
    return;
  }

  const match = await Match.findById(matchId).lean();

  if (!match) {
    throw new Error(`Match not found: ${matchId}`);
  }

  if (match.status !== "LIVE" &&
      !(matchId === "demo" && match.status === "COMPLETED")) {
    throw new Error(`Match cannot be simulated: ${match.status}`);
  }

  const simulator = {
    running: true,
    timer: null
  };

  activeSimulators.set(matchId, simulator);

  console.log(`Simulator started for match: ${matchId}`);

  const scheduleNextDelivery = () => {
    if (!simulator.running) return;

    simulator.timer = setTimeout(
      runNextDelivery,
      DELIVERY_INTERVAL
    );
  };

  const scheduleDemoReset = () => {
    if (!simulator.running) return;

    console.log(
      `Demo match will reset in ${DEMO_RESET_DELAY / 1000} seconds...`
    );

    simulator.timer = setTimeout(async () => {
      if (!simulator.running) return;

      try {
        await resetDemoMatch(matchId);

        console.log("Demo match reset successfully.");

        // Start the new innings after the normal delivery interval.
        scheduleNextDelivery();
      } catch (error) {
        console.error("Demo reset failed:", error.message);
        stopSimulator(matchId);
      }
    }, DEMO_RESET_DELAY);
  };

  const runNextDelivery = async () => {
    if (!simulator.running) return;

    try {
      const currentMatch = await Match.findById(matchId).lean();

      if (!currentMatch) {
        throw new Error("Match not found");
      }

      // Recover automatically if the server restarted
      // while the demo match was completed.
      if (currentMatch.status === "COMPLETED") {
        if (matchId === "demo") {
          scheduleDemoReset();
        } else {
          stopSimulator(matchId);
        }

        return;
      }

      if (currentMatch.status !== "LIVE") {
        stopSimulator(matchId);
        return;
      }

      const currentInnings = await Innings.findOne({
        matchId,
        inningsNumber: currentMatch.currentInnings
      }).lean();

      if (!currentInnings) {
        throw new Error("Current innings record not found");
      }

      // First innings completed: start the second innings.
      if (
        currentInnings.status === "COMPLETED" &&
        currentMatch.currentInnings === 1
      ) {
        console.log("First innings completed. Starting second innings...");

        await startSecondInnings(matchId);

        console.log("Second innings started.");

        scheduleNextDelivery();
        return;
      }

      // Second innings completed: finalize the match.
      if (currentInnings.status === "COMPLETED") {
        console.log("Second innings completed. Finalizing match...");

        await completeMatch(matchId);

        if (matchId === "demo") {
          scheduleDemoReset();
        } else {
          stopSimulator(matchId);
        }

        return;
      }

      if (currentInnings.status !== "IN_PROGRESS") {
        throw new Error("Current innings is not active");
      }

      const delivery = generateDelivery(currentInnings);

      const ball = await recordDelivery({
        matchId,
        inningsId: currentInnings._id,
        batterRuns: delivery.batterRuns,
        extras: delivery.extras,
        wicket: delivery.wicket
      });

      console.log(
        `Match ${matchId} | Innings ${currentMatch.currentInnings} | ` +
        `Seq ${ball.seq} | ${ball.batterRuns} batter runs | ` +
        `Total ${ball.totalRuns}`
      );

      scheduleNextDelivery();

    } catch (error) {
      console.error(
        `Simulator error for ${matchId}:`,
        error.message
      );

      stopSimulator(matchId);
    }
  };

  // If startup finds a completed demo match, wait for its reset.
  if (match.status === "COMPLETED") {
    scheduleDemoReset();
  } else {
    scheduleNextDelivery();
  }
};

module.exports = {
  startSimulator,
  stopSimulator
};
