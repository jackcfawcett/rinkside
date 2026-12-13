'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { takerFeeCents, sizeOrder, scrub, createGuard, probePublicOrderbook } = require('./execution-guard.cjs');

// 1. Fee formula verification against published Kalshi curve (July 7, 2026)
assert.equal(takerFeeCents(100, 10), 63);
assert.equal(takerFeeCents(100, 25), 132);
assert.equal(takerFeeCents(100, 50), 175);
assert.equal(takerFeeCents(100, 75), 132);
assert.equal(takerFeeCents(100, 90), 63);
assert.equal(takerFeeCents(1, 49), 2);
assert.equal(takerFeeCents(1, 17), 1);
assert.equal(takerFeeCents(1, 18), 2);

// 2. Worst-case partial-fill $1.00 cost cap across every integer price 1c..49c
assert.equal(sizeOrder(0), null);
assert.equal(sizeOrder(-5), null);
assert.equal(sizeOrder(50), null);
assert.equal(sizeOrder(50.1), null);
assert.equal(sizeOrder(49).maxContracts, 1); // 2 x 49c + 4c fee = $1.02 would breach $1
assert.equal(sizeOrder(48).maxContracts, 2); // 2 x (48c + 2c) = $1.00 exact even across 2 fills
assert.equal(sizeOrder(49.5).limitCents, 49);
assert.equal(sizeOrder(49.5).maxContracts, 1);
for (let c = 1; c <= 49; c++) {
  const s = sizeOrder(c);
  assert(s && s.maxContracts >= 1);
  assert(s.worstCaseTotalCents <= 100, `Price ${c}c breached $1 cap: ${s.worstCaseTotalCents}c`);
  // Verify every possible lower fill price p <= c across 1-contract splits stays <= $1.00
  for (let p = 1; p <= c; p++) {
    const worstSplit = s.maxContracts * (p + takerFeeCents(1, p));
    assert(worstSplit <= 100, `Fill at ${p}c under limit ${c}c breached $1 cap: ${worstSplit}c`);
  }
}

// 3. Credential / account scrubbing
const cleaned = scrub({
  player: 'Jeffrey Viel',
  token: 'secret-tok',
  apiKey: 'kalshi-priv',
  nested: { authHeader: 'Bearer x', accountId: 'acct-1', cents: 6 }
});
assert.deepEqual(cleaned, { player: 'Jeffrey Viel', nested: { cents: 6 } });

// 4. End-to-end guard lifecycle: duplicates, reversals, shootouts, scorer flip, timeout, restart
(async () => {
  const probe = body => probePublicOrderbook('fixture', async () => ({ok: true, json: async () => body}));
  const book = await probe({orderbook_fp: {no_dollars: [['0.1500', '100.00'], ['0.5125', '2.50'], ['0.82', '0']]}});
  assert.equal(book.bestYesAskCents, 48.75);
  assert.equal(book.bestYesAskSize, 2.5);
  assert.equal((await probe({orderbook: {no: [[15, 100]]}})).bestYesAskCents, 85);
  assert.equal((await probe({orderbook_fp: {no_dollars: []}})).bestYesAskCents, null);
  assert.equal((await probe({})).ok, false);
  assert.equal((await probe({orderbook_fp: {no_dollars: [['bad', '1']]}})).ok, false);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rinkside-guard-'));
  let now = 1_800_000_000_000;
  const clock = () => now;
  const url = 'https://kalshi.com/markets/kxnhlgoal/nhl-goalscorer/kxnhlgoal-26dec12pittb';

  function makeJob(overrides = {}) {
    const hit = overrides.hit || { time: now - 800, score: '1–1', team: 'TBL' };
    const confirmedGoal = overrides.confirmedGoal === undefined
      ? { hit, playerId: 2, player: 'Jeffrey Viel', firstNamedAt: now - 300, confirmed: now - 200, scorerChanged: false }
      : overrides.confirmedGoal;
    const goalQuote = overrides.goalQuote === undefined
      ? { c: confirmedGoal, cents: 6, read: now - 50, readStarted: now - 60, readFinished: now - 50, readMs: 10 }
      : overrides.goalQuote;
    return {
      key: '2026020516',
      label: 'PIT @ TBL',
      sport: 'NHL',
      teams: ['PIT', 'TBL'],
      started: now - 60_000,
      state: 'recording',
      last: now - 50,
      score: [1, 1],
      hits: [hit],
      urls: ['https://www.realapp.com/test', url],
      confirmedGoal,
      goalQuote,
      ...overrides
    };
  }

  let guard = createGuard(dir, { clock });

  // Reject shootout, score reversal, stale quote, scorer reassignment
  assert.equal((await guard.attempt(makeJob({ shootout: true }))).reason, 'ineligible_job_state');
  assert.equal((await guard.attempt(makeJob({ score: [1, 0] }))).reason, 'stale_or_reversed_hit');
  assert.equal((await guard.attempt(makeJob({ last: now - 4000 }))).reason, 'stale_quote');
  const flipped = makeJob();
  flipped.confirmedGoal.scorerChanged = true;
  assert.equal((await guard.attempt(flipped)).reason, 'scorer_reassigned_after_initial_credit');

  // Partial fill + orderbook probe + IOC verification
  let submitted = 0;
  const res1 = await guard.attempt(makeJob(), {
    contractTicker: 'KXNHLGOAL-26DEC12PITTB-TBJVIEL25-1',
    probeBook: async () => ({ ok: true, bestYesAskCents: 94, bestYesAskSize: 25 }),
    executor: async order => {
      submitted++;
      assert.equal(order.timeInForce, 'immediate_or_cancel');
      assert.equal(order.limitCents, 6);
      assert.equal(order.count, 14); // 14 x (6c + 1c) = 98c <= $1.00
      return { executedQty: 3, avgFillPriceCents: 6, totalFeeCents: 1, exchangeTsMs: now + 12 };
    }
  });
  assert.equal(res1.status, 'PARTIAL_FILLED');
  assert.equal(res1.execution.executedQty, 3);
  assert.equal(res1.execution.unfilledQty, 11);
  assert.equal(res1.execution.totalCostCents, 19);
  assert.equal(res1.orderbook.bestYesAskCents, 94);
  assert.equal(submitted, 1);

  // Duplicate signal on same score is blocked
  const dup = await guard.attempt(makeJob(), { executor: async () => { submitted++; return {}; } });
  assert.equal(dup.reason, 'duplicate_score_event');
  assert.equal(submitted, 1);

  // Process restart: reload guard from disk — repeat goal (2nd goal on 1+ line) for same playerId is blocked
  guard = createGuard(dir, { clock });
  const secondGoalHit = { time: now - 400, score: '1–2', team: 'TBL' };
  const secondGoalJob = makeJob({ score: [1, 2], hit: secondGoalHit, hits: [secondGoalHit] });
  const repeat = await guard.attempt(secondGoalJob, { executor: async () => { submitted++; return {}; } });
  assert.equal(repeat.reason, 'repeat_goal_for_player');
  assert.equal(submitted, 1);

  // Timeout leaves outcome UNKNOWN_TIMEOUT and blocks automatic retry across restart until reconciled
  const otherHit = { time: now - 300, score: '2–2', team: 'PIT' };
  const otherConfirmed = { hit: otherHit, playerId: 99, player: 'Sidney Crosby', firstNamedAt: now - 100, confirmed: now - 50, scorerChanged: false };
  const otherJob = makeJob({
    score: [2, 2],
    hit: otherHit,
    hits: [otherHit],
    confirmedGoal: otherConfirmed,
    goalQuote: { c: otherConfirmed, cents: 48, read: now - 20 }
  });
  const timedOut = await guard.attempt(otherJob, {
    executor: async () => { throw Error('socket timeout'); }
  });
  assert.equal(timedOut.status, 'UNKNOWN_TIMEOUT');

  guard = createGuard(dir, { clock });
  const retryAfterReboot = await guard.attempt(otherJob, { executor: async () => { submitted++; return {}; } });
  assert.equal(retryAfterReboot.reason, 'duplicate_score_event');
  assert.equal(submitted, 1);

  const reconciled = guard.reconcile(timedOut.clientOrderId, { status: 'UNFILLED', executedQty: 0, totalFeeCents: 0 });
  assert.equal(reconciled.status, 'UNFILLED');

  // Verify measurement log contains zero secret fields
  const logLines = fs.readFileSync(path.join(dir, 'execution-measurements.jsonl'), 'utf8').trim().split('\n');
  assert(logLines.length >= 6);
  for (const line of logLines) {
    assert(!/token|secret|password|apiKey/i.test(line));
  }
  console.log('Passed fee rounding, $1 worst-case sizing, partial fills, timeouts, restart deduplication and log scrubbing.');
})().catch(e => { console.error(e); process.exitCode = 1; });
