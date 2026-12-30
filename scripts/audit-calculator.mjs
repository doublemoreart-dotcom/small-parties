import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const modelScript = html.match(
  /<script\s+id=["']calculator-tier-model["']>([\s\S]*?)<\/script>/i,
);

assert.ok(modelScript, 'missing executable calculator tier model');

const context = {};
runInNewContext(modelScript[1], context, { filename: 'index.html#calculator-tier-model' });

const calculator = context.SmallPartiesCalculator;
assert.ok(calculator, 'calculator tier model did not export SmallPartiesCalculator');
assert.equal(typeof calculator.classifyCost, 'function', 'missing classifyCost function');

const cases = [
  [6000, 'under-50000', null],
  [49950, 'under-50000', null],
  [50000, '50000-149999', 0],
  [149950, '50000-149999', 0],
  [150000, '150000-499999', 1],
  [197000, '150000-499999', 1],
  [499950, '150000-499999', 1],
  [500000, '500000-plus', 2],
  [1600000, '500000-plus', 2],
];

for (const [total, expectedId, expectedQuoteIndex] of cases) {
  const tier = calculator.classifyCost(total);
  assert.equal(tier.id, expectedId, `${total} should map to ${expectedId}`);
  assert.equal(
    tier.quoteIndex,
    expectedQuoteIndex,
    `${total} should use quote tier ${expectedQuoteIndex}`,
  );
}

const roundTrip = [197000, 6000, 500000, 49950, 150000, 50000, 1600000];
const roundTripIds = roundTrip.map(total => calculator.classifyCost(total).id).join(',');
assert.equal(
  roundTripIds,
  '150000-499999,under-50000,500000-plus,under-50000,150000-499999,50000-149999,500000-plus',
  'tier classification should remain correct while moving between low and quoted totals',
);

console.log(`OK: calculator tier audit passed (${cases.length} boundary samples).`);
