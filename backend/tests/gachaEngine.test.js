const assert = require('assert');
const {
  get5StarProbability,
  rollSinglePull,
  BASE_5STAR_RATE,
} = require('../src/services/gachaEngine');

assert.strictEqual(get5StarProbability(0), BASE_5STAR_RATE, 'Pull 1 should be 0.6%');
assert.strictEqual(get5StarProbability(72), BASE_5STAR_RATE, 'Pull 73 should be 0.6%');

assert(
  Math.abs(get5StarProbability(73) - 0.066) < 1e-9,
  'Pull 74 should be 6.6% (0.006 + 0.06)'
);

assert.strictEqual(get5StarProbability(89), 1.0, 'Pull 90 must be 100%');

const hardPityOutcome = rollSinglePull({ pity5: 89, pity4: 0, lost5050: false });
assert.strictEqual(hardPityOutcome.rarity, 5, 'Pull 90 must yield a 5-star');
assert.strictEqual(hardPityOutcome.pity5After, 0, '5-star must reset pity5 to 0');

const guaranteedOutcome = rollSinglePull({ pity5: 89, pity4: 0, lost5050: true });
assert.strictEqual(guaranteedOutcome.rarity, 5);
assert.strictEqual(guaranteedOutcome.isFeatured, true, 'Guaranteed 50/50 must yield featured');
assert.strictEqual(guaranteedOutcome.lost5050After, false, 'Guarantee flag must reset after win');

const deterministicLowRng = (min, max) => max - 1;
const fourStarOutcome = rollSinglePull({ pity5: 0, pity4: 9, lost5050: false }, deterministicLowRng);
assert.strictEqual(fourStarOutcome.rarity, 4, 'Pull 10 without 4-star must force a 4-star');
assert.strictEqual(fourStarOutcome.pity4After, 0, '4-star must reset pity4 to 0');

console.log('All gachaEngine tests passed.');
