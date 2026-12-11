const crypto = require('crypto');

const PULL_COST = 160;
const BASE_5STAR_RATE = 0.006;    // 0.6%
const SOFT_PITY_START = 74;       // 74th pull (pulls_since_5star === 73)
const SOFT_PITY_INCREMENT = 0.06; // +6% per pull from 74..89
const HARD_PITY = 90;             // 90th pull (pulls_since_5star === 89)
const BASE_4STAR_RATE = 0.051;    // 5.1%
const PITY_4STAR = 10;            // 10th pull without a 4-star
const SCALE = 1_000_000;

/**
 * Computes 5-star probability for the upcoming pull.
 * @param {number} pullsSince5Star - Number of non-5-star pulls BEFORE this pull (0..89).
 */
function get5StarProbability(pullsSince5Star) {
  const pullNumber = pullsSince5Star + 1;
  if (pullNumber >= HARD_PITY) return 1.0;
  if (pullNumber >= SOFT_PITY_START) {
    const softSteps = pullNumber - (SOFT_PITY_START - 1);
    return Math.min(BASE_5STAR_RATE + softSteps * SOFT_PITY_INCREMENT, 1.0);
  }
  return BASE_5STAR_RATE;
}

/**
 * Cryptographically secure uniform float in [0, 1).
 */
function secureRandomUnit(rng = crypto.randomInt) {
  return rng(0, SCALE) / SCALE;
}

/**
 * Pure single-pull state transition (used by server & unit tests).
 */
function rollSinglePull(state, rng = crypto.randomInt) {
  let { pity5, pity4, lost5050 } = state;
  const prob5 = get5StarProbability(pity5);
  const is5Star = secureRandomUnit(rng) < prob5;

  let rarity = 3;
  let isFeatured = false;

  if (is5Star) {
    rarity = 5;
    if (lost5050) {
      isFeatured = true;
      lost5050 = false;
    } else {
      isFeatured = rng(0, 2) === 0;
      if (!isFeatured) {
        lost5050 = true;
      }
    }
    pity5 = 0;
    pity4 += 1;
  } else {
    pity5 += 1;
    pity4 += 1;
    if (pity4 >= PITY_4STAR || secureRandomUnit(rng) < BASE_4STAR_RATE) {
      rarity = 4;
      pity4 = 0;
      isFeatured = rng(0, 2) === 0;
    } else {
      rarity = 3;
    }
  }

  return {
    rarity,
    isFeatured,
    pity5After: pity5,
    pity4After: pity4,
    lost5050After: lost5050,
  };
}

module.exports = {
  PULL_COST,
  BASE_5STAR_RATE,
  SOFT_PITY_START,
  SOFT_PITY_INCREMENT,
  HARD_PITY,
  BASE_4STAR_RATE,
  PITY_4STAR,
  get5StarProbability,
  rollSinglePull,
};
