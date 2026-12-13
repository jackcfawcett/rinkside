'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const goalReview = require('./goal-review.cjs');

const MAX_LIMIT_CENTS = 49; // strictly below 50c
const MAX_TOTAL_CENTS = 100; // US$1.00 including fees
const DEFAULT_QUOTE_TTL_MS = 3500;
const DEFAULT_CONFIRM_TTL_MS = 16000;
const SECRET_KEY_RE = /(token|secret|password|key|auth|cookie|session|signature|account|email)/i;

// Kalshi general taker fee: ceil(M * 0.07 * C * P * (1 - P)) in cents (July 7, 2026 schedule).
function takerFeeCents(qty, priceCents, multiplier = 1) {
  if (!Number.isInteger(qty) || qty <= 0) throw RangeError('Invalid contract quantity');
  if (!Number.isInteger(priceCents) || priceCents < 1 || priceCents > 99) throw RangeError('Invalid contract price');
  if (!(multiplier > 0) || !Number.isFinite(multiplier)) throw RangeError('Invalid fee multiplier');
  if (multiplier === 1) {
    return Math.floor((7 * qty * priceCents * (100 - priceCents) + 9999) / 10000);
  }
  const raw = Number((multiplier * 0.07 * qty * priceCents * (100 - priceCents) / 100).toFixed(8));
  return Math.ceil(raw);
}

// Conservative sizing: caps cost <= maxTotalCents even if every single contract
// fills as a separate 1-contract partial fill at the worst allowed price (limitCents).
function sizeOrder(displayedCents, { maxTotalCents = MAX_TOTAL_CENTS, multiplier = 1 } = {}) {
  if (!Number.isFinite(displayedCents) || displayedCents <= 0 || displayedCents >= 50) return null;
  const limitCents = Math.min(MAX_LIMIT_CENTS, Math.floor(displayedCents));
  if (limitCents < 1 || limitCents >= 50) return null;
  const unitFeeCents = takerFeeCents(1, limitCents, multiplier);
  const unitWorstCents = limitCents + unitFeeCents;
  const maxContracts = Math.floor(maxTotalCents / unitWorstCents);
  if (maxContracts < 1) return null;
  const worstCaseTotalCents = maxContracts * unitWorstCents;
  const singleFillFeeCents = takerFeeCents(maxContracts, limitCents, multiplier);
  return {
    limitCents,
    maxContracts,
    unitFeeCents,
    unitWorstCents,
    worstCaseTotalCents,
    singleFillTotalCents: maxContracts * limitCents + singleFillFeeCents
  };
}

function scrub(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(scrub);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SECRET_KEY_RE.test(k)) continue;
    out[k] = scrub(v);
  }
  return out;
}

function atomicWriteJson(file, data) {
  const tmp = file + '.tmp.' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

function clientOrderId(gameKey, score, playerId) {
  const digest = crypto
    .createHash('sha256')
    .update(`rinkside:${gameKey}:${score}:${playerId}`)
    .digest('hex')
    .slice(0, 24);
  return `rs_${gameKey}_${digest}`;
}

// Public read-only orderbook check: best YES ask = 100 - best NO bid.
async function probePublicOrderbook(ticker, fetchImpl = fetch) {
  const observedAtStart = Date.now();
  const url = `https://external-api.kalshi.com/trade-api/v2/markets/${encodeURIComponent(ticker)}/orderbook`;
  try {
    const r = await fetchImpl(url, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return { ok: false, status: r.status, observedAtStart, observedAtEnd: Date.now() };
    const body = await r.json();
    const observedAtEnd = Date.now();
    // The current book quotes dollars to four decimal places. Older fixtures use cents.
    const fixed = body?.orderbook_fp != null;
    const noBids = fixed ? body.orderbook_fp.no_dollars : body?.orderbook?.no;
    if (!Array.isArray(noBids)) throw Error('Unrecognized order book response');
    let bestNoBid = null;
    for (const [rawPrice, rawQty] of noBids) {
      const hundredths = Math.round(Number(rawPrice) * (fixed ? 10000 : 100));
      const qty = Number(rawQty);
      if (!(hundredths > 0 && hundredths < 10000) || !Number.isFinite(qty) || qty < 0) {
        throw Error('Invalid order book level');
      }
      if (qty > 0 && (!bestNoBid || hundredths > bestNoBid.hundredths)) {
        bestNoBid = { hundredths, qty };
      }
    }
    return {
      ok: true,
      observedAtStart,
      observedAtEnd,
      bestYesAskCents: bestNoBid ? (10000 - bestNoBid.hundredths) / 100 : null,
      bestYesAskSize: bestNoBid ? bestNoBid.qty : 0
    };
  } catch (err) {
    return { ok: false, error: String(err?.message || err).slice(0, 120), observedAtStart, observedAtEnd: Date.now() };
  }
}

function createGuard(dataDir, opts = {}) {
  const ledgerFile = path.join(dataDir, 'execution-ledger.json');
  const logFile = path.join(dataDir, 'execution-measurements.jsonl');
  const quoteTtlMs = opts.quoteTtlMs ?? DEFAULT_QUOTE_TTL_MS;
  const confirmTtlMs = opts.confirmTtlMs ?? DEFAULT_CONFIRM_TTL_MS;
  const multiplier = opts.multiplier ?? 1;
  const maxTotalCents = opts.maxTotalCents ?? MAX_TOTAL_CENTS;
  const clock = opts.clock || Date.now;

  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  let state = { byScore: {}, byPlayer: {}, orders: {} };
  if (fs.existsSync(ledgerFile)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(ledgerFile, 'utf8'));
      if (loaded && typeof loaded === 'object') {
        state = {
          byScore: loaded.byScore || {},
          byPlayer: loaded.byPlayer || {},
          orders: loaded.orders || {}
        };
      }
    } catch {
      // Fail closed if ledger is corrupted rather than risking duplicate orders.
      throw Error('Execution ledger is unreadable; refusing to run without reconciliation.');
    }
  }

  function persist() {
    atomicWriteJson(ledgerFile, state);
  }

  function appendMeasurement(entry) {
    const line = JSON.stringify(scrub({ recordedAt: clock(), ...entry })) + '\n';
    fs.appendFileSync(logFile, line, { mode: 0o600 });
  }

  function evaluate(job, now = clock()) {
    const q = job?.goalQuote;
    const c = job?.confirmedGoal;
    if (!job || !c || !q || q.c !== c) return { ok: false, reason: 'missing_confirmation_or_quote' };
    if (job.state !== 'recording' || job.stop || job.shootout || (job.sport || 'NHL') !== 'NHL') {
      return { ok: false, reason: 'ineligible_job_state' };
    }
    const hit = goalReview.recentHit(job, now);
    if (!hit || hit !== c.hit) return { ok: false, reason: 'stale_or_reversed_hit' };
    if (c.scorerChanged) return { ok: false, reason: 'scorer_reassigned_after_initial_credit' };
    if (!c.playerId) return { ok: false, reason: 'missing_player_id' };
    if (now - q.read >= quoteTtlMs || now - job.last >= quoteTtlMs) return { ok: false, reason: 'stale_quote' };
    if (now - c.confirmed > confirmTtlMs) return { ok: false, reason: 'stale_confirmation' };

    const scoreKey = `${job.key}:${hit.score}`;
    const playerKey = `${job.key}:${c.playerId}`;
    if (state.byScore[scoreKey]) return { ok: false, reason: 'duplicate_score_event', existing: state.byScore[scoreKey] };
    if (state.byPlayer[playerKey]) return { ok: false, reason: 'repeat_goal_for_player', existing: state.byPlayer[playerKey] };

    const sizing = sizeOrder(q.cents, { maxTotalCents, multiplier });
    if (!sizing) return { ok: false, reason: 'price_out_of_bounds' };

    return { ok: true, scoreKey, playerKey, sizing, hit, confirmed: c, quote: q };
  }

  // Write-ahead claim + execute (defaults to diagnostic-only unless an authenticated IOC adapter is injected).
  async function attempt(job, { contractTicker = null, executor = null, probeBook = null } = {}) {
    const now = clock();
    const check = evaluate(job, now);
    if (!check.ok) {
      appendMeasurement({
        event: 'rejected',
        gameKey: job?.key,
        score: job?.confirmedGoal?.hit?.score,
        player: job?.confirmedGoal?.player,
        reason: check.reason
      });
      return { status: 'REJECTED', reason: check.reason };
    }

    const { scoreKey, playerKey, sizing, hit, confirmed, quote } = check;
    const cid = clientOrderId(job.key, hit.score, confirmed.playerId);

    // Durable write-ahead lock BEFORE any network or execution side effect.
    const record = {
      clientOrderId: cid,
      gameKey: job.key,
      label: job.label,
      score: hit.score,
      team: hit.team,
      playerId: confirmed.playerId,
      player: confirmed.player,
      contractTicker,
      limitCents: sizing.limitCents,
      requestedQty: sizing.maxContracts,
      worstCaseTotalCents: sizing.worstCaseTotalCents,
      status: executor ? 'SUBMITTING' : 'DIAGNOSTIC_ONLY',
      timestamps: {
        firstScoreChangeMs: hit.time,
        firstNamedScorerMs: confirmed.firstNamedAt ?? confirmed.confirmed,
        officialConfirmMs: confirmed.confirmed,
        websiteReadStartMs: quote.readStarted ?? quote.read,
        websiteReadEndMs: quote.readFinished ?? quote.read,
        claimedMs: now,
        submitSentMs: null,
        ackReceivedMs: null,
        exchangeTsMs: null
      },
      websitePriceCents: quote.cents,
      orderbook: null,
      execution: {
        executedQty: 0,
        unfilledQty: sizing.maxContracts,
        avgFillPriceCents: null,
        totalFeeCents: 0,
        totalCostCents: 0
      }
    };

    state.byScore[scoreKey] = cid;
    state.byPlayer[playerKey] = cid;
    state.orders[cid] = record;
    persist();

    if (contractTicker && probeBook) {
      record.orderbook = await probeBook(contractTicker);
      persist();
    }

    if (!executor) {
      appendMeasurement({ event: 'diagnostic', ...record });
      return record;
    }

    record.timestamps.submitSentMs = clock();
    persist();

    try {
      const reply = await executor({
        clientOrderId: cid,
        ticker: contractTicker,
        side: 'yes',
        action: 'buy',
        timeInForce: 'immediate_or_cancel',
        limitCents: sizing.limitCents,
        count: sizing.maxContracts,
        maxTotalCents
      });
      record.timestamps.ackReceivedMs = clock();
      record.timestamps.exchangeTsMs = reply?.exchangeTsMs ?? null;

      const filled = Number(reply?.executedQty ?? 0);
      const unfilled = Math.max(0, sizing.maxContracts - filled);
      const avgPrice = filled > 0 ? Number(reply.avgFillPriceCents) : null;
      const feeCents = Number(reply?.totalFeeCents ?? 0);
      const totalCost = filled > 0 && Number.isFinite(avgPrice) ? Math.round(filled * avgPrice) + feeCents : feeCents;

      record.execution = {
        executedQty: filled,
        unfilledQty: unfilled,
        avgFillPriceCents: avgPrice,
        totalFeeCents: feeCents,
        totalCostCents: totalCost
      };
      record.status = filled === sizing.maxContracts ? 'FILLED' : filled > 0 ? 'PARTIAL_FILLED' : 'UNFILLED';
      persist();
      appendMeasurement({ event: 'ack', ...record });
      return record;
    } catch (err) {
      // Timeout or transport error leaves exchange state unknown; never auto-retry.
      record.status = 'UNKNOWN_TIMEOUT';
      record.error = String(err?.message || err).slice(0, 140);
      record.timestamps.ackReceivedMs = clock();
      persist();
      appendMeasurement({ event: 'unknown_timeout', ...record });
      return record;
    }
  }

  function reconcile(cid, { status, executedQty, avgFillPriceCents = null, totalFeeCents = 0, exchangeTsMs = null }) {
    const rec = state.orders[cid];
    if (!rec) throw Error('Unknown clientOrderId');
    const filled = Number(executedQty || 0);
    rec.status = status;
    rec.timestamps.exchangeTsMs = exchangeTsMs ?? rec.timestamps.exchangeTsMs;
    rec.execution = {
      executedQty: filled,
      unfilledQty: Math.max(0, rec.requestedQty - filled),
      avgFillPriceCents: filled > 0 ? avgFillPriceCents : null,
      totalFeeCents,
      totalCostCents: filled > 0 && Number.isFinite(avgFillPriceCents) ? Math.round(filled * avgFillPriceCents) + totalFeeCents : totalFeeCents
    };
    persist();
    appendMeasurement({ event: 'reconciled', ...rec });
    return rec;
  }

  return { evaluate, attempt, reconcile, snapshot: () => JSON.parse(JSON.stringify(state)) };
}

module.exports = {
  takerFeeCents,
  sizeOrder,
  scrub,
  clientOrderId,
  probePublicOrderbook,
  createGuard
};
