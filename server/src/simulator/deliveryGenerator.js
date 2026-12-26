
const randomInt = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const randomChoice = (items) => {
  return items[Math.floor(Math.random() * items.length)];
};

const generateDelivery = (innings) => {
  const roll = Math.random() * 100;

  const result = {
    batterRuns: 0,
    extras: {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      penalty: 0
    },
    wicket: {}
  };

  // 1. Dot ball: 25%
  if (roll < 25) {
    return result;
  }

  // 2. Single: 30%
  if (roll < 55) {
    result.batterRuns = 1;
    return result;
  }

  // 3. Two runs: 15%
  if (roll < 70) {
    result.batterRuns = 2;
    return result;
  }

  // 4. Three runs: 3%
  if (roll < 73) {
    result.batterRuns = 3;
    return result;
  }

  // 5. Four: 15%
  if (roll < 88) {
    result.batterRuns = 4;
    return result;
  }

  // 6. Six: 7%
  if (roll < 95) {
    result.batterRuns = 6;
    return result;
  }

  // 7. Wide: 2%
  if (roll < 97) {
    result.extras.wides = randomInt(1, 2);
    return result;
  }

  // 8. No-ball: 1.5%
  if (roll < 98.5) {
    result.extras.noBalls = 1;
    result.batterRuns = randomChoice([0, 1, 2, 4, 6]);
    return result;
  }

  // 9. Wicket: 1.5%
  const dismissedPlayer = innings.striker;

  if (
    !dismissedPlayer ||
    innings.nextBatterIndex >= innings.battingOrder.length
  ) {
    // No batter available: return a dot ball.
    return result;
  }

  result.wicket = {
    playerOut: dismissedPlayer,
    dismissalType: randomChoice([
      "BOWLED",
      "CAUGHT",
      "LBW",
      "STUMPED"
    ])
  };

  return result;
};

module.exports = {
  generateDelivery
};
