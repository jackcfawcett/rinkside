'use strict';
const assert = require('node:assert/strict');
const windows = require('./exchange-windows.json');

const observations = windows.map(goal => {
  const frame = Date.parse(goal.estimatedScoreUTC);
  assert.equal(new URL(goal.source).searchParams.get('ticker'), goal.contract);
  const buys = goal.trades
    .filter(([,side,,,block]) => side === 'yes' && !block)
    .map(([utc,,price,quantity]) => ({
      offsetMs: Date.parse(utc) - frame,
      cents: Number((Number(price) * 100).toFixed(3)),
      quantity: Number(quantity)
    }))
    // Match the CSV's deterministic tie-break. Equal timestamps have no known sequence.
    .sort((a,b) => a.offsetMs - b.offsetMs || a.cents - b.cents);
  const before = buys.filter(buy => buy.offsetMs >= -180000 && buy.offsetMs < 0);
  const latest = before.filter(buy => buy.offsetMs === before.at(-1)?.offsetMs);
  return {
    scorer: goal.scorer,
    score: goal.score,
    screen: goal.displayedYesCents,
    prior: latest.at(-1)?.cents,
    sameTimePrices: [...new Set(latest.map(t => t.cents))].join(', '),
    following: buys.filter(buy => buy.offsetMs >= 0 && buy.offsetMs <= 3000)
  };
});
const low = observations.filter(row => row.screen > 0 && row.screen < 40);
const prior = low.filter(row => row.prior >= 89 && row.prior <= 99);
const following = observations.flatMap(row => row.following);
console.table(observations.map(({following,...row}) => ({
  ...row, nextThreeSeconds: following.map(t => t.cents).join(', ')
})));
assert.deepEqual([observations.length,low.length,prior.length,following.length],[15,9,8,5]);
assert.equal(following.filter(t => t.cents < 50).length,0);
console.log('Verified 15 score changes, 9 low displays, 8 high prior trades, and 5 subsequent YES purchases.');

