# Rinkside · Pair Recorder 1.0.6

Rinkside captures Real Sports play-by-play beside Kalshi player markets. A MacBook records live games and a Windows viewer serves the dashboard, multiview, and replays. This repository contains the recorder and viewer source, a December 12, 2026 NHL case study, and offline tests. Snapshot prepared December 13, 2026.

**If you can read only one file, open [AI-HANDOFF.md](AI-HANDOFF.md).** It contains this brief, the source, setup notes, tests and text evidence. The individual files here are the editable originals for this snapshot. The [frame comparison PDF](Goal-price-frames.pdf) provides the visual evidence.

## Repository update after the 1.0.6 snapshot

The repository includes the scorer refresh and timing changes and a standalone [execution guard](execution-guard.cjs). The installed service is a separate deployment. The recorder has hooks for confirmation and quote observations. The server supplies no executor or authenticated trading connection. Guard tests use local fixtures. A passing test says nothing about live liquidity or whether an order could fill.

The guard uses a local ledger to remember prior claims by score and player, persists unknown outcomes and records timing measurements. Use a dedicated private directory for each test and a single writer. Diagnostic attempts also claim a score in that directory. The fee calculation is a test assumption. The optional public book reader accepts both fixed-point dollars and older cent-based data. Its tests cover fractional prices, empty books and malformed responses. [Order book response format](https://docs.kalshi.com/api-reference/market/get-market-orderbook)

## Question for the next developer

Can a player’s displayed 1+ goal YES price still be available after Real shows a goal and the NHL credits the scorer? Investigate how much of the apparent delay comes from the scoreboard, the scorer feed, browser rendering, the capture loop and the viewer. The owner wants to evaluate actual website execution. Previous API attempts often received zero fills. The recorder currently issues manual review alerts. It has no order-submission component or paper-trading mode.

The requested experiment concerns live NHL goals only. The intended target is the exact player’s first credited goal in that game, at a YES price strictly below 50¢ per contract and at most US$1 total including fees per qualifying goal. The requested interaction is through the website. The owner wants automated placement because manual reaction time affects the result. Paper trading was explicitly declined. Treat this as a feasibility and engineering brief. Verify platform rules, supported controls and the limits of the available evidence. This snapshot provides no authenticated trading access.

- Reject ambiguous games or players, score reversals, shootouts, repeat goals on the 1+ line, late replay events and duplicates. A change of scorer after the initial credit is possible.
- Account for stale prices, fee rounding, partial fills, unfilled quantities, delayed acknowledgments, repeated signals, reconnects and process restarts. A timeout alone leaves the outcome unknown. A displayed price cannot enforce a maximum cost.
- The requested measurements are the first observed score change, first named scorer, official confirmation, website price and its observation time, any submission and acknowledgment timestamps, executed quantity, transaction prices and fees. Identify which timestamps are actually available. Protect credentials and avoid writing account data into public logs.
- Preserve live streaming, clips, replay markers, NFL prioritization and the existing CPU and memory limits. Return a reviewable code diff with tests and state which claims require live verification. This repository is the only available project context. No access to the operator’s machines, browser sessions or Server Hub should be assumed.

## What the recordings show

The review covered 16 goals. Real showed the score change in 15 recordings. Anton Lundell’s goal fell in a gap. Twelve of the 15 had a numeric YES price. Each of those twelve showed the same price three seconds later. The other three showed no numeric YES price. Some clips repeated the entire market panel, and some repeated both panels. Lawson Crouse’s second goal appears for completeness, although the 1+ line had already been satisfied.

Nine observations displayed YES below 40¢. In eight, the most recent timestamp with a non-block YES taker purchase during the preceding 180 seconds included a price of 89–99¢. The ninth, Teuvo Teravainen, had no such prior purchase in the window. Five YES purchases appeared from the score frame through three seconds later, all at 89¢ or higher.

| Player | Website at first score frame | Website +3 s | Public YES purchases relative to that frame |
|---|---:|---:|---|
| Michael McCarron | 5¢ | 5¢ | 92¢ at −11.431 s |
| Colton Sissons | 11¢ | 11¢ | 99¢ at −1.487 s |
| Sam Reinhart | 36¢ | 36¢ | 95¢ at +0.200 s |
| Dmitri Simashev | 12¢ | 12¢ | 89¢, 95¢, 96¢ and 97¢ at +2.442 s |

The first new score frame is an estimate based on segment start and frame offset. Historical captures run at one or two frames per second. The time of the actual goal, the first player attribution and the recorder’s marker can differ. The decimals above reproduce timestamp arithmetic. Accuracy is limited by capture cadence, repeated frames, clock alignment and segment timing. Trade history gives completed trades. Whether an offer was still resting at the displayed price and in what size remains unknown.

### Evidence and reproducibility

- [Goal-prices.csv](Goal-prices.csv) contains both button prices, the separate displayed percentage, scorer, score, game clock, source filename, frame offsets, FPS and notes. Quoted prices were transcribed from the frames. Empty fields mean unavailable.
- [Goal-clip-exchange-comparison.csv](Goal-clip-exchange-comparison.csv) joins the observed frames to the exact 1+ contracts, annotated with source URLs and UTC timestamps. The game date is the North American schedule date. UTC can fall on December 13.
- [exchange-windows.json](exchange-windows.json) contains the 15 matched windows with 403 public trade rows across both sides. Each array holds UTC time, taker side, YES price in dollars, quantity and block flag. A window is tied to a game, score and scorer. The same player can appear twice. Original queries used whole seconds around −180 to +60 s. Public trade identifiers were omitted.
- [verify-evidence.cjs](verify-evidence.cjs) recomputes the counts offline. The historical CSV chose the highest price when several trades shared the latest rounded timestamp. The script also shows the distinct prices at that instant. For Seth Jones they span 88–91¢. Their execution sequence is unknown.
- [Goal-price-frames.pdf](Goal-price-frames.pdf) shows cropped scoreboard digits and player lines at both times. The raw videos and signed-in browser content stay on the operator’s devices.

### Earlier execution history

These figures come from a separate November 22 review of the previous Waterfall system. They provide context only. The original account journals are outside this repository.

- In an early NFL sample, 10 of 12 immediate-or-cancel orders filled zero contracts. Two filled at the 97¢ cap. Signal to submission took about 6.5–93.9 ms. Submission to reply took about 75–84 ms.
- In a Carolina–Rangers sample, seven automated buys across goals, points and assists filled nine contracts at a weighted 94.03¢ before fees. Scorer contracts included Eric Robinson at 93¢ and Mika Zibanejad at 97¢.
- For a Denver defensive touchdown the observed best YES ask moved from 39¢ to 87¢ between checks 100 ms apart. The explicit Real touchdown arrived about 5.9 s after the jump. A team-credit matching bug added about 39.3 s. These timings belong to the older system. The December clips alone cannot establish the cause of each missed fill.

## Code map and timing

| Files | Responsibility |
|---|---|
| [server.cjs](server.cjs), [hockey.cjs](hockey.cjs), [football.cjs](football.cjs) | Select current games, map teams and dates to Real and Kalshi, schedule work, expose status and media. Public market discovery uses a read-only event listing. |
| [capture.cjs](capture.cjs), [views.cjs](views.cjs) | Open Real in a dedicated persistent Chrome profile. Open the market in a separate unsigned context. Expand the scorer list, fit two columns, capture paired JPEGs and read scoreboard digits. |
| [archive.cjs](archive.cjs), [goal-review.cjs](goal-review.cjs) | Reconcile the screen observation with official scoring. Validate the scorer, market and quote. Index video, match clips to goals and persist timeline metadata. |
| [clips.cjs](clips.cjs) | Maintain a rolling JPEG buffer, collect a post-score window and encode one fragmented MP4 per event. |
| [connect.cjs](connect.cjs), [replay.cjs](replay.cjs), [Launcher.cs](Launcher.cs) | Run the PC loopback viewer, proxy authenticated requests to the Mac, cache recent frames in memory and open the dashboard. |
| [index.html](index.html), [multiview.html](multiview.html), [player.js](player.js), [replays.html](replays.html) | Dashboard, full-screen layout, live review cards, replay timeline, seeking and searchable clip archive. |

The capture loop targets 1 fps and timestamps the pair after the screenshots return. Real supplies the score digits. The NHL feed supplies the credited full name and player ID. A one-goal change requests a fresh scoring refresh, queuing one follow-up if the current poll is busy. The archive rechecks about every four seconds near a goal and about every twelve seconds otherwise. ESPN enrichment runs independently. The archive timestamps confirmation after the NHL response arrives, retains the first attribution time on consecutive confirmations, and flags direct changes of player ID for the same hit.

The review code requires the current game, matching teams and score, a complete goal list, a unique full-name match on a visible 1+ line and an enabled YES button with a numeric price strictly between 0 and 50¢. Confirmation triggers a read, and frames continue sampling. Each qualifying quote includes the start and end of DOM evaluation. A re-read of an unchanged page can still return a stale price. Quote expiry is 3.5 seconds, confirmation expiry is 16 seconds and the overall window is 30 seconds from the screen change. Status refresh adds about 2.2–2.3 seconds. The viewer displays a $1 reminder and opens a game market. Dismissal state is local to a viewer page.

The recorder defaults to two games and allows one to four. Multiview uses quarters through four games. A layout for five or more exists in the viewer, beyond the present capture cap. It supports a pinned main game and automatic selection by time remaining outside intermission. Active NFL drives get priority, first in the red zone, then beyond midfield, then by combined record. A pending clip can retain its slot. Scores outside active slots can go unrecorded.

## Running the checks

Use Node.js 22 or newer. The snapshot was tested on Windows with Node 24 and playwright-core 1.62.1. Install dependencies in the repository root with npm install. The two commands below use Node built-ins and can also run before installation.

~~~sh
node verify-evidence.cjs
node score-test.cjs
~~~

For the browser test install Chrome and set PAIR_CHROME to the executable if it is outside the default Windows or macOS paths. The test uses a local synthetic page, intercepts viewer requests, and needs no user profile. The clip checks require an FFmpeg binary with MJPEG, lavfi and libx264 available. Set PAIR_FFMPEG to its absolute path. These tests generate blank image pairs and place test recordings in the OS temporary directory.

~~~sh
npm test
npm run test:clips
~~~

The browser tests cover matching, eligibility, disabled prices, the 50¢ boundary, reversals, stale data, dismissal, and dashboard, multiview and player links. The clip checks cover overlapping windows, reversals, footage timing and timeline persistence. Real-world DOM changes and the next live goal still require field verification.

## Operator environment

See [OPERATIONS.md](OPERATIONS.md) for the installed viewer and [DEPLOYMENT.md](DEPLOYMENT.md) for the machine-specific configuration, API routes and packaging layout. Server Hub is external infrastructure. This repository includes the recorder and viewer implementation. Local credentials, profiles, TLS key material, private addresses, trading journals, recorded sessions, executable binaries and dependency folders are excluded. The tests use synthetic input and the included historical evidence.

