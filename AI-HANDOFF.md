# Single-file project handoff

This snapshot includes 29 named text files. The first section is the project brief. The standalone PDF contains the corresponding visual crops. The exchange data at the end is compacted to one line per game and score.

## README.md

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

## DEPLOYMENT.md

# Rinkside installation reference

The source snapshot reflects Server Hub project pair-recorder 1.0.6. The viewer and recorder are deployed separately. A GitHub commit has no deployment effect. Use the offline checks in README.md for a fresh checkout.

## MacBook service

Server Hub runs the Intel macOS package with Node as entry point, the release directory in SERVERHUB_RELEASE_DIR and persistent storage in SERVERHUB_PROJECT_DATA. Its Node expression is require(process.env.SERVERHUB_RELEASE_DIR + '/server.cjs'). The health check targets loopback port 47926. Server Hub forwards its private 47924 listener to that port. The project uses stop.request for graceful termination. The observed release packaging sets autostart to false.

The release root contains node, ffmpeg, node_modules/playwright-core with its runtime files, and these project files together.

~~~text
server.cjs       hockey.cjs      football.cjs
capture.cjs      views.cjs       goal-review.cjs
archive.cjs      clips.cjs       index.html
~~~

The recorder uses Chrome at /Applications/Google Chrome.app/Contents/MacOS/Google Chrome, overridable with PAIR_CHROME. The dedicated signed-in Real profile is resolved relative to the data directory at ../../printer-real/data/Browser. The older Printer 2 backend must release that profile first. A separate ephemeral context displays the public Kalshi site.

The host reads access.json from project data. Its fields are token, key and cert. TLS uses the service name pair-recorder.local. The recorder creates videos/ and timeline/ in that persistent directory. game-limit stores the selected count, paused records a paused state and an optional import.json can supply verified historical clip timing. A file with a .partial suffix is still being encoded. Successful encodes are renamed before indexing. Plan for 5 GB free space to start recording and a 3 GB stop threshold.

For isolated development, the unmanaged server can run with node server.cjs, PAIR_DATA pointing to a disposable directory, PAIR_TEST_PROFILE pointing to a dedicated Chrome data directory and PAIR_PORT choosing an unused loopback port. This starts real schedule polling and can start capture on live games. The unmanaged server exposes the recorder routes. Full viewer routing requires connect.cjs. The offline tests cover the UI with local fixtures.

## Windows viewer

The deployed desktop shortcut launches a compiled version of Launcher.cs. Its node.exe path is specific to the original installation. To use an existing paired installation with Node on PATH, run node connect.cjs from the directory containing the viewer files. The viewer defaults to http://127.0.0.1:47925/ and honors RINKSIDE_PORT. The compiled launcher expects the default port.

The Windows folder includes connect.cjs, replay.cjs, index.html, multiview.html, replays.html and player.js. It reads two existing Server Hub configuration files from the current user's Local AppData folder, under ServerHub/Control. pair-recorder-client.json supplies token and cert, and mac-node.json supplies address. The viewer checks the local host and request origin, attaches the bearer token on the server side and verifies the Mac certificate. Management keys and pairing files belong to the local Server Hub installation.

## Route reference

| Request | Purpose |
|---|---|
| GET /api/status | Capture settings, free space, warnings and selected games with optional review data. |
| GET /api/clocks | Viewer-side NHL game clocks for prioritization. |
| GET /live/{game} | Two concatenated JPEGs. X-Left-Size separates them and X-Time is the capture timestamp in milliseconds. |
| GET /replay/{game}/window | Viewer buffer bounds in X-First and X-Last. |
| GET /replay/{game}/now or /replay/{game}/{epochMs} | Current or historical buffered pair. The PC keeps around two minutes in RAM with a shared 384 MiB budget. |
| GET /api/library | Games with recordings, available goals and file metadata. |
| GET /timeline/{key} | Segment offsets, video codec, markers, source and live state. |
| GET /videos/{filename} | MP4 range responses. The viewer reads bounded pieces over HTTPS. |
| POST /api/pause and /api/resume | Change capture state. Require JSON content type. |
| POST /api/limit-one through /api/limit-four | Persist a capture cap. Use the spelled-out number and JSON content type. |

Capture and playback rely on timestamps across asynchronous services. A Real screen observation, a feed detection, a play wall clock and a clip index are distinct events. When investigating a missing goal, check the active slot, profile sign-in, loaded market, capture timestamp, current score, NHL identity match, archive and clip duration in that order.

## OPERATIONS.md

# Rinkside

Open **Rinkside** on this Windows desktop. The viewer connects to the MacBook over your home network. If the [live link](http://127.0.0.1:47925/) ever stops responding after this PC restarts, reopen the shortcut. Leave the files in this folder together.

## Recording limits

The MacBook streams two games by default. Set **Game limit** on the dashboard to choose one to four games. The limit persists across recorder restarts. Raising it increases CPU and memory use.

The limit is shared across the NFL and NHL. During live NFL games the Mac checks the scoreboard about every eight seconds. It gives the highest priority to drives on or inside the opponent’s 20-yard line, then to drives past midfield. The 50-yard line counts as midfield. Closer drives rank first in each group. For other games it uses the two teams’ combined winning percentage, with ties counting as half a win.

Active NFL games take priority. The recorder uses remaining slots for live NHL games and gives NFL halftime lower priority. A pending clip keeps its slot through the 30-second follow-up. The Mac opens a single pair at a time. Switching to a new drive can shorten the lead-in or miss a quick score. The camera only sees the games it has open.

## NHL goal alerts

While the dashboard or multiview is open, a live goal can show a **Review on Kalshi** link. This also works in the full-screen player opened from either page. The link opens the game's Goalscorer market. You choose the player and submit any order yourself. The recorder never signs in to Kalshi, creates an order or spends money.

The recorder requires a new one-goal score change on Real, a matching team and score with a named scorer in the NHL feed, and a single matching full name on the website's 1+ Goals line. It checks only the player's first goal of the game. It skips shootouts, replays, and NFL touchdowns. The YES button must display a positive price below 50¢. No trading API is used for alerts or orders.

The alert lasts up to 30 seconds from the observed score change. Feed delays, an incomplete name or a missing website price can prevent it from appearing. The displayed price can be stale even when freshly read. The website may reprice before an order fills. For the $1 test, check the exact player and game, a limit strictly below 50¢ per contract, and a total of $1 or less including fees. The alert is a reminder and cannot enforce these limits on the website. A limit order can remain open.

## NFL coverage

The football panel pairs Real Sports with Kalshi’s Anytime Touchdown market. The recorder uses six-point score changes and matches them to ESPN’s touchdown plays. If the score jumps by seven or eight it counts one touchdown. A field goal, safety, extra point or conversion by itself does not create a clip. The touchdown score is shown before the conversion. Times on football markers are quarter clocks.

## Full-screen multiview

Open [Multiview](http://127.0.0.1:47925/multiview) in a new tab, or use the expand icon next to Multiview on the dashboard. Press **F** to toggle full screen. **Esc** exits full screen.

- With one to four live games, each gets one quarter of the screen. Spare quarters stay empty. Only current games appear.
- Layout changes only affect viewing. Each selected game can save its own goal clips.

## Full-screen game replay

Click a game to open the full-screen player. The dashboard’s live picture and **Full screen & replay** button open the same player.

- **Start** plays the first available footage. Drag the timeline to seek. The arrow keys skip ten seconds. **Space** pauses or resumes. **Go live** returns to the newest frame while a game is in progress.
- The live timeline includes the PC’s recent memory buffer and saved footage. Striped areas have no video. Hollow diamonds identify goals without footage.
- The Mac keeps about 30 seconds of compressed images in memory for each game. After a goal or touchdown it collects 30 seconds more, then writes one silent MP4. The Real Sports and Kalshi panels stay together. A goal near startup, a pause or a lost feed can shorten a clip. Slow pages can repeat frames.
- The recorder matches visible score changes against NHL or NFL scoring updates. It uses the observed scoring update as a fallback. A reversal can cancel a pending clip. The replay list follows the scoring feed and excludes shootout attempts.
- In [Replays](http://127.0.0.1:47925/replays) search by team or scorer. Select a goal to play its clip. Newly saved clips offer individual downloads. Existing full-game files stay on the Mac, with replay playback limited to the goal window.

## Watching and saving games

- Pick a matchup to switch views. Full screen enlarges the Real Sports play-by-play and Kalshi Goalscorer panels. All selected games continue streaming whichever view you select.
- The Mac checks the NHL scoreboard every 30 seconds and checks for new NFL games every 30 seconds when no football games are live. It matches the teams and date to Real and Kalshi. Games that have no open goal-scorer market wait for one. The recorder checks again and retries page failures. A missing feed can leave gaps.
- Kalshi’s player section opens in two columns with the default goal threshold for each player. The panel checks the fit again during capture. Other thresholds and first-goal markets are separate.
- **Pause recording** finishes pending clips and pauses automatic starts. **Resume recording** starts new files for live games. Closing this page or turning off this desktop does not stop the Mac.
- The Mac stores 1728 × 1152 MP4 clips in the Pair Recorder project's data/videos folder. A clip appears after the score is confirmed and processing finishes.
- There is no automatic deletion. New recordings require 5 GB of free space and existing recordings stop below 3 GB. Downloading a copy leaves the original on the Mac.

## Operation

In **Server Hub → Projects → Manage deployments**, select the Mac and **Pair Recorder** to stop or start the service. Keep **Printer 2 backend** stopped while this runs. They use the same dedicated Real Chrome profile. If a sign-in notice appears, pause and stop the service before renewing the session in that profile.

The viewer requests the latest paired images over a private connection. It is read-only on Kalshi. The app targets one frame per second. Slow page rendering can repeat frames. Use this for watching play-by-play and prices. Frame timing is too coarse for subsecond measurements.

## Installed components

The Mac runs Server Hub project pair-recorder 1.0.6 with Node, Playwright, Chrome and FFmpeg. The Windows launcher opens a local viewer connection over authenticated TLS. Connection files stay in this PC's Server Hub Control folder. No public web address or port forwarding on the router is needed.

## Goal-prices.csv

~~~~~csv
Game date,Matchup,Scorer,Team,Period,Elapsed in period,Score away-home,Line,Yes at goal (cents),Yes +3s (cents),No at goal (cents),No +3s (cents),Displayed % at goal,Displayed % +3s,Video fps,First new score in file (seconds),Comparison in file (seconds),Video file,Notes
2026-12-12,VGK @ TOR,Colton Sissons,TOR,2,00:29,0–1,1+,11,11,99,99,6,6,1,407.0,410.0,VGK-TOR_2026-12-13T01-04-22-906Z_10520661.mp4,No visible change across the Kalshi panel.
2026-12-12,VGK @ TOR,William Nylander,TOR,2,06:46,0–2,1+,92,92,75,75,91,91,1,868.0,871.0,VGK-TOR_2026-12-13T01-04-22-906Z_10520661.mp4,No visible change across the Kalshi panel.
2026-12-12,VGK @ TOR,Mark Stone,VGK,2,17:28,2–2,1+,,,1,1,99,99,1,30.0,33.0,VGK-TOR_2026-12-13T01-54-34-914Z_954b37ea.mp4,Yes button shows no numeric price.
2026-12-12,UTA @ CHI,Teuvo Teravainen,CHI,1,06:10,0–1,1+,17,17,93,93,16,16,2,647.5,650.5,UTA-CHI_2026-12-13T00-06-46-945Z_78e6de15.mp4,No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Dmitri Simashev,UTA,1,10:20,1–1,1+,12,12,99,99,12,12,2,1248.0,1251.0,UTA-CHI_2026-12-13T00-06-46-945Z_78e6de15.mp4,No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Lawson Crouse,UTA,1,18:40,2–1,1+,17,17,90,90,20,20,2,2081.5,2084.5,UTA-CHI_2026-12-13T00-06-46-945Z_78e6de15.mp4,No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Lawson Crouse,UTA,2,07:45,3–1,1+,,,2,2,99,99,2,4290.0,4293.0,UTA-CHI_2026-12-13T00-06-46-945Z_78e6de15.mp4,Yes button shows no numeric price. Second goal. Only the 1+ contract is visible. No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Kevin Stenlund,UTA,2,08:44,4–1,1+,8,8,99,99,7,7,2,4421.5,4424.5,UTA-CHI_2026-12-13T00-06-46-945Z_78e6de15.mp4,No visible change across the Kalshi panel.
2026-12-12,FLA @ DET,Michael Brandsegg-Nygård,DET,1,00:32,0–1,1+,90,90,75,75,90,90,2,46.5,49.5,FLA-DET_2026-12-13T00-08-17-358Z_8c4657ff.mp4,No visible change across the Kalshi panel.
2026-12-12,FLA @ DET,Sam Reinhart,FLA,1,10:12,1–1,1+,36,36,76,76,35,35,2,1066.0,1069.0,FLA-DET_2026-12-13T00-08-17-358Z_8c4657ff.mp4,Both panels look frozen over these 3 seconds.
2026-12-12,FLA @ DET,Seth Jones,FLA,2,10:45,2–1,1+,9,9,96,96,14,14,1,1.0,4.0,FLA-DET_2026-12-13T01-20-46-621Z_20c170f8.mp4,
2026-12-12,FLA @ DET,Anton Lundell,FLA,2,13:25,3–1,1+,,,,,,,1,,,FLA-DET_2026-12-13T01-23-35-275Z_58f8e6c0.mp4,Recording gap. Real never shows the new score in this clip.
2026-12-12,ANA @ BUF,Peyton Krebs,BUF,1,12:54,0–1,1+,95,95,79,79,92,92,2,1590.0,1593.0,ANA-BUF_2026-12-13T00-05-16-697Z_8c5bd95f.mp4,No visible change across the Kalshi panel.
2026-12-12,ANA @ BUF,Cutter Gauthier,ANA,1,14:14,1–1,1+,,,1,1,99,99,2,1766.0,1769.0,ANA-BUF_2026-12-13T00-05-16-697Z_8c5bd95f.mp4,Yes button shows no numeric price. Both panels look frozen over these 3 seconds.
2026-12-12,WPG @ MIN,Michael McCarron,MIN,3,14:48,1–3,1+,5,5,99,99,11,11,2,3480.0,3483.0,WPG-MIN_2026-12-12T22-08-07-554Z_0d397397.mp4,No visible change across the Kalshi panel.
2026-12-12,PIT @ TBL,Jeffrey Viel,TBL,3,10:18,1–1,1+,6,6,99,99,13,13,2,2320.0,2323.0,PIT-TBL_2026-12-12T22-08-06-552Z_1c715b86.mp4,No visible change across the Kalshi panel.
~~~~~

## Goal-clip-exchange-comparison.csv

~~~~~csv
Game date,Matchup,Scorer,Score away-home,Line,Yes at goal (cents),Yes +3s (cents),First video score change UTC (estimated),Recorder marker UTC,Latest YES taker price in prior 180s (cents),Seconds before score frame,YES taker prints from 0 to +3s (price in cents at offset in seconds),Contract,Public trade history,Video notes
2026-12-12,VGK @ TOR,Colton Sissons,0–1,1+,11,11,2026-12-13T01:13:02.824Z,2026-12-13T01:13:08.948Z,99.0,1.487,None observed,KXNHLGOAL-26DEC12VGKTOR-TORCSISSONS15-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12VGKTOR-TORCSISSONS15-1&min_ts=1797124202&max_ts=1797124443&limit=1000,No visible change across the Kalshi panel.
2026-12-12,VGK @ TOR,William Nylander,0–2,1+,92,92,2026-12-13T01:20:43.824Z,2026-12-13T01:20:45.874Z,98.0,2.706,None observed,KXNHLGOAL-26DEC12VGKTOR-TORWNYLANDER88-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12VGKTOR-TORWNYLANDER88-1&min_ts=1797124663&max_ts=1797124904&limit=1000,No visible change across the Kalshi panel.
2026-12-12,VGK @ TOR,Mark Stone,2–2,1+,,,2026-12-13T01:55:04.914Z,2026-12-13T01:55:04.914Z,99.0,87.355,None observed,KXNHLGOAL-26DEC12VGKTOR-VGKMSTONE61-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12VGKTOR-VGKMSTONE61-1&min_ts=1797126724&max_ts=1797126965&limit=1000,Yes button shows no numeric price.
2026-12-12,UTA @ CHI,Teuvo Teravainen,0–1,1+,17,17,2026-12-13T00:18:02.148Z,2026-12-13T00:18:05.737Z,,,None observed,KXNHLGOAL-26DEC12UTACHI-CHITTERAVAINEN86-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-CHITTERAVAINEN86-1&min_ts=1797120902&max_ts=1797121143&limit=1000,No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Dmitri Simashev,1–1,1+,12,12,2026-12-13T00:28:02.648Z,2026-12-13T00:28:05.549Z,89.0,3.206,89c at 2.442s | 95c at 2.442s | 96c at 2.442s | 97c at 2.442s,KXNHLGOAL-26DEC12UTACHI-UTADSIMASHEV26-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTADSIMASHEV26-1&min_ts=1797121502&max_ts=1797121743&limit=1000,No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Lawson Crouse,2–1,1+,17,17,2026-12-13T00:41:56.148Z,2026-12-13T00:42:05.854Z,91.0,9.183,None observed,KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1&min_ts=1797122336&max_ts=1797122577&limit=1000,No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Lawson Crouse,3–1,1+,,,2026-12-13T01:18:44.648Z,2026-12-13T01:18:46.437Z,,,None observed,KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1&min_ts=1797124544&max_ts=1797124785&limit=1000,Yes button shows no numeric price. Second goal. Only the 1+ contract is visible. No visible change across the Kalshi panel.
2026-12-12,UTA @ CHI,Kevin Stenlund,4–1,1+,8,8,2026-12-13T01:20:56.148Z,2026-12-13T01:21:09.121Z,92.0,13.5,None observed,KXNHLGOAL-26DEC12UTACHI-UTAKSTENLUND82-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTAKSTENLUND82-1&min_ts=1797124676&max_ts=1797124917&limit=1000,No visible change across the Kalshi panel.
2026-12-12,FLA @ DET,Michael Brandsegg-Nygård,0–1,1+,90,90,2026-12-13T00:09:41.952Z,2026-12-13T00:09:45.789Z,90.0,17.454,None observed,KXNHLGOAL-26DEC12FLADET-DETMBRANDSEGGNYGRD28-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12FLADET-DETMBRANDSEGGNYGRD28-1&min_ts=1797120401&max_ts=1797120642&limit=1000,No visible change across the Kalshi panel.
2026-12-12,FLA @ DET,Sam Reinhart,1–1,1+,36,36,2026-12-13T00:26:41.452Z,2026-12-13T00:26:45.720Z,92.0,24.546,95c at 0.2s,KXNHLGOAL-26DEC12FLADET-FLASREINHART13-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12FLADET-FLASREINHART13-1&min_ts=1797121421&max_ts=1797121662&limit=1000,Both panels look frozen over these 3 seconds.
2026-12-12,FLA @ DET,Seth Jones,2–1,1+,9,9,2026-12-13T01:22:06.973Z,2026-12-13T01:22:10.521Z,91.0,14.353,None observed,KXNHLGOAL-26DEC12FLADET-FLASJONES3-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12FLADET-FLASJONES3-1&min_ts=1797124746&max_ts=1797124987&limit=1000,
2026-12-12,FLA @ DET,Anton Lundell,3–1,1+,,,,,,,,,,Recording gap. Real never shows the new score in this clip.
2026-12-12,ANA @ BUF,Peyton Krebs,0–1,1+,95,95,2026-12-13T00:32:02.458Z,2026-12-13T00:32:04.596Z,92.0,27.203,None observed,KXNHLGOAL-26DEC12ANABUF-BUFPKREBS19-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12ANABUF-BUFPKREBS19-1&min_ts=1797121742&max_ts=1797121983&limit=1000,No visible change across the Kalshi panel.
2026-12-12,ANA @ BUF,Cutter Gauthier,1–1,1+,,,2026-12-13T00:34:58.458Z,2026-12-13T00:35:09.628Z,95.0,32.686,None observed,KXNHLGOAL-26DEC12ANABUF-ANACGAUTHIER61-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12ANABUF-ANACGAUTHIER61-1&min_ts=1797121918&max_ts=1797122159&limit=1000,Yes button shows no numeric price. Both panels look frozen over these 3 seconds.
2026-12-12,WPG @ MIN,Michael McCarron,1–3,1+,5,5,2026-12-12T23:06:43.437Z,2026-12-12T23:06:43.437Z,92.0,11.431,None observed,KXNHLGOAL-26DEC12WPGMIN-MINMMCCARRON47-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12WPGMIN-MINMMCCARRON47-1&min_ts=1797116623&max_ts=1797116864&limit=1000,No visible change across the Kalshi panel.
2026-12-12,PIT @ TBL,Jeffrey Viel,1–1,1+,6,6,2026-12-12T22:47:23.432Z,2026-12-12T22:47:23.432Z,92.0,28.903,None observed,KXNHLGOAL-26DEC12PITTB-TBJVIEL25-1,https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12PITTB-TBJVIEL25-1&min_ts=1797115463&max_ts=1797115704&limit=1000,No visible change across the Kalshi panel.
~~~~~

## package.json

~~~~~json
{
  "name": "rinkside",
  "private": true,
  "version": "1.0.6",
  "engines": {
    "node": ">=22"
  },
  "dependencies": {
    "playwright-core": "1.62.1"
  },
  "scripts": {
    "test": "node score-test.cjs && node goal-review-test.cjs && node execution-guard-test.cjs && node verify-evidence.cjs",
    "test:clips": "node testclips.cjs && node clipintegration.cjs"
  }
}
~~~~~

## goal-review.cjs

~~~~~javascript
'use strict';
// Read the public Goalscorer panel only. No account, order form or trading endpoint.
const norm = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z]/g,'');
const market = /^https:\/\/kalshi\.com\/markets\/kxnhlgoal\/nhl-goalscorer\/kxnhlgoal-\d\d[a-z]{3}\d\d[a-z]{4,8}$/;
const ttl = 30000;

function recentHit(job,now) {
  const hit=job?.hits?.at(-1);
  if(!hit || job.stop || job.shootout || (job.sport||'NHL')!=='NHL' ||
     hit.time<job.started || hit.time>now || now-hit.time>=ttl ||
     job.score?.join('–')!==hit.score || !market.test(job.urls?.[1]))return null;
  return hit;
}

// A Real score change must be the exact goal credited by the NHL, including team.
function confirm(job,game,now) {
  const hit=recentHit(job,now);
  if(!hit || String(game.id)!==job.key || !['LIVE','CRIT'].includes(game.gameState) ||
     game.periodDescriptor?.periodType==='SO' || game.awayTeam.abbrev!==job.teams[0] ||
     game.homeTeam.abbrev!==job.teams[1] ||
     game.awayTeam.score+'–'+game.homeTeam.score!==hit.score)return null;
  const goals=(game.goals||[]).filter(g=>g.periodDescriptor?.periodType!=='SO');
  const g=goals.at(-1);
  if(!g?.playerId || g.teamAbbrev!==hit.team || g.awayScore+'–'+g.homeScore!==hit.score ||
     goals.length!==g.awayScore+g.homeScore || goals.some(p=>!p.playerId) ||
     goals.filter(p=>p.playerId===g.playerId).length!==1 ||
     !g.firstName?.default || !g.lastName?.default)return null;
  return {
    hit,
    playerId:g.playerId,
    player:g.firstName.default+' '+g.lastName.default,
    firstNamedAt:now,
    confirmed:now,
    scorerChanged:false
  };
}

// Executed inside the existing isolated, signed-out market tab.
function visibleRows() {
  const panels=[...document.querySelectorAll('[data-goals]')];
  if(panels.length!==1 || panels[0].querySelector('h2')?.textContent.trim()!=='Goalscorer')return [];
  const clean=s=>s.replace(/\s+/g,' ').trim();
  return [...panels[0].querySelectorAll('.list-item-hover')].flatMap(row=>{
    const text=clean(row.innerText);
    const name=text.match(/^([^:]+):\s*1\s*\+(?!\d)/)?.[1];
    if(!name || !row.getClientRects().length)return [];
    const yes=[...row.querySelectorAll('button')].filter(b=>/^Yes/i.test(clean(b.innerText)) &&
      b.getClientRects().length && getComputedStyle(b).visibility==='visible');
    const b=yes[0];
    const price=yes.length===1 && !b.matches(':disabled,[aria-disabled="true"]') &&
      clean(b.innerText).match(/^Yes\s*(\d{1,2}(?:\.\d{1,2})?)\s*¢$/i);
    return [{name,cents:price?Number(price[1]):null}];
  });
}
function match(rows,player) {
  const found=rows.filter(row=>norm(row.name)===norm(player));
  const cents=found[0]?.cents;
  return found.length===1 && Number.isFinite(cents) && cents>0 && cents<50 ? cents : null;
}
// Do not let a busy market page hold up either the stream or the clip writer.
function sample(job,page,now,clock=Date.now) {
  const c=job.confirmedGoal;
  if(!c || recentHit(job,now)!==c.hit || now-c.confirmed>16000 || job.readingPrice)return;
  job.readingPrice=true;
  const readStarted=clock();
  page.evaluate(visibleRows).then(rows=>{
    if(job.confirmedGoal!==c)return;
    const readFinished=clock();
    const cents=match(rows,c.player);
    job.goalQuote=cents===null?null:{
      c,cents,read:now,readStarted,readFinished,readMs:Math.max(0,readFinished-readStarted)
    };
    if(cents!==null)job.onQuote?.(job.goalQuote);
  }).catch(()=>{job.goalQuote=null}).finally(()=>{job.readingPrice=false});
}
function review(job,now) {
  const q=job?.goalQuote;
  if(!q || job.state!=='recording' || q.c!==job.confirmedGoal || recentHit(job,now)!==q.c.hit ||
     now-q.read>=3500 || now-job.last>=3500 || now-q.c.confirmed>16000)return null;
  return {player:q.c.player,score:q.c.hit.score,team:q.c.hit.team,cents:q.cents,
    url:job.urls[1],read:q.read,expires:Math.min(q.c.hit.time+ttl,q.read+3500,q.c.confirmed+16000)};
}
module.exports={recentHit,confirm,visibleRows,match,sample,review};
~~~~~

## capture.cjs

~~~~~javascript
const {chromium} = require('playwright-core');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const {setTimeout: sleep} = require('node:timers/promises');
const {performance} = require('node:perf_hooks');

const encoder = process.env.PAIR_FFMPEG || path.join(__dirname,process.platform==='win32'?'ffmpeg.exe':'ffmpeg');
const chrome = process.env.PAIR_CHROME || (process.platform==='darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
    .filter(Boolean).map(base=>path.join(base,'Google','Chrome','Application','chrome.exe')).find(p=>fs.existsSync(p)));
// Send left and right JPEGs together. A single timeline keeps both panels in step.
function writer(output,fps) {
  const proc=spawn(encoder,['-hide_banner','-loglevel','error','-nostdin','-n',
    '-threads','1','-f','image2pipe','-framerate',String(fps*2),'-c:v','mjpeg','-i','pipe:0',
    '-vf','tile=2x1,format=yuv420p','-an','-c:v','libx264','-preset','ultrafast',
    '-threads','1','-crf','21','-g',String(fps*2),'-r',String(fps),
    '-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4',output],
    {windowsHide:true,stdio:['pipe','ignore','pipe']});
  let failed=false;
  proc.stderr.on('data',chunk=>console.error('Encoder:',chunk.toString().slice(0,250)));
  proc.stdin.on('error',()=>{failed=true});
  proc.on('error',()=>{failed=true});
  const closed=new Promise(resolve=>proc.once('close',code=>{failed=true;resolve(code)}));
  return {
    async push(frame) {
      if(failed||proc.stdin.destroyed) throw Error('Encoder stopped unexpectedly.');
      if(!proc.stdin.write(frame)) {
        const signal=AbortSignal.timeout(8000);
        await once(proc.stdin,'drain',{signal}).catch(()=>{throw Error('Encoder could not keep up.')});
      }
    },
    async finish() {
      proc.stdin.end();
      const timer=setTimeout(()=>proc.kill(),8000);
      const code=await closed;
      clearTimeout(timer);
      if(code!==0) throw Error('Encoding failed. Check free space and encoder support.');
    }
  };
}

const {prepareReal,prepareMarket,fit,viewport,clip}=require('./views.cjs');
const {change}=require('./football.cjs');
const goalReview=require('./goal-review.cjs');
function sameMarket(url,expected){
 const current=new URL(url),target=new URL(expected);
 return current.origin===target.origin&&current.pathname.split('/').filter(Boolean).at(-1)?.toLowerCase()===target.pathname.split('/').at(-1).toLowerCase();
}
let shared;
const data=process.env.SERVERHUB_PROJECT_DATA;
const profile=data?path.resolve(data,'../../printer-real/data/Browser'):process.env.PAIR_TEST_PROFILE;
async function startBrowser(){
 if(!profile||!fs.existsSync(profile))throw Error('The Mac Real profile is missing.');
 const context=await chromium.launchPersistentContext(profile,{executablePath:chrome,chromiumSandbox:true,
  headless:true,viewport:{width:1040,height:1240},timeout:65000,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 .catch(()=>{throw Error('Could not open Real. Check that the old Printer backend is stopped.')});
 context.once('close',()=>{shared=null});
 return context;
}
async function getBrowser(){
 if(!shared)shared=startBrowser().catch(e=>{shared=null;throw e});
 return shared;
}
async function closeBrowser(){
 if(shared){const context=await shared.catch(()=>null);await context?.close().catch(()=>{});shared=null}
}
// Read only the two large scoreboard digits in the captured Real game panel.
function readScore(){
  const ok=n=>n?.isConnected&&/^\d{1,2}$/.test(n.textContent.trim());
  let pair=window.__rinkScoreNodes;
  if(!pair?.every(ok)){
    // Re-scan immediately if previously tracked nodes detached during a scoreboard re-render.
    const detached=Boolean(pair);
    window.__rinkScoreNodes=null;
    if(!detached&&performance.now()<(window.__rinkNextScan||0))return null;
    window.__rinkNextScan=performance.now()+(detached?500:3000);
    const rows=[];
    for(const n of document.querySelectorAll('div,span,b,h1,h2')){
      if(n.childElementCount||!ok(n))continue;
      const r=n.getBoundingClientRect();
      if(r.width>0&&r.height>=24&&r.top>=0&&r.bottom<330&&r.x>=0&&r.right<=864&&parseFloat(getComputedStyle(n).fontSize)>=25)
        rows.push({node:n,x:r.x+r.width/2,y:r.top});
    }
    const left=rows.filter(r=>r.x<300),right=rows.filter(r=>r.x>485);
    if(left.length!==1||right.length!==1||Math.abs(left[0].y-right[0].y)>4)return null;
    window.__rinkScoreNodes=pair=[left[0].node,right[0].node];
  }
  return pair.map(n=>Number(n.textContent.trim()));
}
async function capture(job,dir) {
 let left,right,publicContext;
 const clips=require('./clips.cjs').clips(job,dir,writer);
 job.fallback=hit=>clips.goal({...hit,fallback:true});
 try {
  const ctx=await getBrowser();
  if(job.stop)return;
  left=await ctx.newPage();
  publicContext=await ctx.browser().newContext({viewport:{width:1440,height:1300},colorScheme:'light',acceptDownloads:false});
  right=await publicContext.newPage();
  job.cancelLoad=()=>Promise.allSettled([left.close(),publicContext.close()]);
  if(job.stop)return;
  async function open(p,i){
   const response=await p.goto(job.urls[i],{waitUntil:'domcontentloaded',timeout:65000});
   if(!response?.ok())throw Error((i?'Kalshi':'Real')+' page failed to load.');
  }
  await Promise.all([open(left,0),open(right,1)]);
  const [,stats]=await Promise.all([prepareReal(left,{label:job.label,teams:job.teams}),prepareMarket(right,job.sport==='NFL')]);
  job.verified=true;
  Object.assign(job,stats);
  if(job.stop)return;
  job.onConfirmed=()=>{
    if(!job.stop&&right&&!right.isClosed())goalReview.sample(job,right,Date.now());
  };
  let checked=0;
  async function snapshot(){
   if(new URL(left.url()).hostname!=='www.realapp.com'||!sameMarket(right.url(),job.urls[1]))throw Error('Page changed. Checking the matchup again.');
   if(Date.now()-checked>12000){
    if(await left.getByText(/Login with Real Pro|Sign up or Log in/i).first().isVisible()&&!process.env.PAIR_PUBLIC_TEST)throw Error('Real needs sign-in on the Mac.');
    Object.assign(job,await fit(right,job.sport==='NFL'));checked=Date.now();
   }
   const [pair,score]=await Promise.all([
    Promise.all([left,right].map(p=>p.screenshot({clip,type:'jpeg',quality:80,timeout:18000}))),
    left.evaluate(readScore).catch(()=>null)
   ]);
   job.pair=pair;
   job.last=Date.now();job.samples++;
   job.started ||= job.last;
   clips.frame(job.last,Buffer.concat(pair));
   if(score){
    const prev=job.score;
    if(prev){
      for(const side of [0,1]){
        const value=change(prev,score,side,job.sport==='NFL');
        if(value){
          const hit={time:job.last,score:value,team:job.teams[side]};
          if(!job.shootout){(job.hits||=[]).push(hit);clips.goal(hit)}
        }
      }
      if(score[0]<prev[0]||score[1]<prev[1]){
        clips.reverse(prev.join('–'));
        job.hits=job.hits?.filter(x=>x.score!==prev.join('–'));
      }
    }
    job.score=score;
    if(job.hits?.at(-1)?.time===job.last)job.checkScorer?.();
    goalReview.sample(job,right,job.last);
   }else{
    job.goalQuote=null;
   }
   job.frames=job.samples;
  }
  while(!job.stop){
    const start=performance.now();
    await snapshot();
    if(job.stop)break;
    job.cancelLoad=null;job.state='recording';
    await sleep(Math.max(120,1000-(performance.now()-start)));
  }
 }catch(e){
  if(!job.stop)job.error=e.message.split('\n')[0].slice(0,170);
 }finally{
  job.state='saving';job.cancelLoad=null;
  job.fallback=null;
  job.onConfirmed=null;
  await clips.finish();
  await Promise.allSettled([left?.close(),publicContext?.close()]);
  job.pair=null;
  job.state=job.error?'error':'stopped';
 }
}
module.exports={capture,closeBrowser,chrome,encoder,viewport,readScore,writer};
~~~~~

## archive.cjs

~~~~~javascript
'use strict';
const fs=require('node:fs'),path=require('node:path');
const goalReview=require('./goal-review.cjs');
const index=new Map();
// Read only the headers of completed fMP4 fragments. An unfinished mdat is retried.
function inspect(file,name){
 const stat=fs.statSync(file);
 let r=index.get(name);
 if(!r||r.pos>stat.size){
  r={pos:0,offsets:[],duration:0,scale:0};
  index.set(name,r);
 }
 if(r.done||r.size===stat.size)return r;
 const fd=fs.openSync(file,'r');
 const header=Buffer.alloc(8);
 const read=(pos,size)=>{const b=Buffer.alloc(size);if(fs.readSync(fd,b,0,size,pos)!==size)throw Error('Short video read');return b};
 try{
  while(r.pos+8<=stat.size){
    if(fs.readSync(fd,header,0,8,r.pos)!==8)break;
    const size=header.readUInt32BE(),type=header.toString('ascii',4,8);
    if(size<8||r.pos+size>stat.size)break;
    if(type==='moov'&&size<1048576){
      const b=read(r.pos,size),m=b.indexOf('mdhd'),a=b.indexOf('avcC');
      if(m<0||a<0)throw Error('Unexpected MP4 format');
      r.scale=b.readUInt32BE(m+(b[m+4]?24:16));
      r.codec='avc1.'+b.toString('hex',a+5,a+8);
    }
    if(type==='moof'&&size<65536){
      const b=read(r.pos,size),f=b.indexOf('tfhd'),d=b.indexOf('tfdt'),t=b.indexOf('trun');
      if(f<0||d<0||t<0||!r.scale)throw Error('Missing MP4 timing');
      const start=b[d+4]?Number(b.readBigUInt64BE(d+8)):b.readUInt32BE(d+8);
      const count=b.readUInt32BE(t+8),duration=b.readUInt32BE(f+12);
      r.pending={offset:r.pos,start:start*1000/r.scale,end:(start+count*duration)*1000/r.scale};
    }
    if(type==='mdat'&&r.pending){
      const p=r.pending;
      if(!r.offsets.length)r.offsets.push(p.offset);
      if(r.offsets.at(-1)!==p.offset||p.end<=p.start)throw Error('Non-contiguous fragments');
      r.offsets.push(r.pos+size);r.duration=p.end;
      r.pending=null;
    }
    r.pos+=size;
    if(type==='mfra'){r.done=true;break}
  }
  r.size=stat.size;
  return r;
 }finally{fs.closeSync(fd)}
}
const valid=/^[A-Z]{2,4}-[A-Z]{2,4}_\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z_[a-f0-9]{8}\.mp4$/;
const fileTime=name=>Date.parse(name.split('_')[1].replace(/T(\d+)-(\d+)-(\d+)-(\d+)Z/,'T$1:$2:$3.$4Z'));
const gameDate=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(ms);
const ESPN='https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/';
const abbr=t=>({NJD:'NJ',TBL:'TB',LAK:'LA',SJS:'SJ'}[t]||t);
const cache=new Map();
async function api(url,ttl=10000,fresh=false){
 let item=cache.get(url);
 if(fresh||!item||Date.now()>item.until){
  const req=fetch(url,{signal:AbortSignal.timeout(9000)}).then(r=>{if(!r.ok)throw Error('Feed offline');return r.json()});
  item={req,until:Date.now()+ttl};cache.set(url,item);
  for(const [key,v] of cache)if(v.until<Date.now())cache.delete(key);
 }
 return item.req;
}
function official(rows){
 return rows.filter(g=>g.periodDescriptor?.periodType!=='SO').map(g=>({
   period:g.period,gameClock:g.timeInPeriod,team:g.teamAbbrev,scorer:g.name?.default||g.lastName?.default||'Goal',
   score:g.awayScore+'–'+g.homeScore
 }));
}
function merge(rows,plays,previous,now,start,observing){
 const out=[];
 for(const g of rows){
   const before=previous.find(p=>p.period===g.period&&p.team===g.team&&p.score===g.score);
   const found=plays.find(p=>p.scoringPlay&&p.period?.number===g.period&&p.awayScore+'–'+p.homeScore===g.score);
   const clock=Date.parse(found?.wallclock);
   const at=Number.isFinite(clock)&&clock>=start-600000&&clock<=now+30000?clock:null;
   const detected=before?before.detected:(observing?now:null);
   out.push({...g,time:at||before?.time||detected,detected,source:at?'play':before?.source||'observed'});
 }
 return out;
}
function create(dir,jobs){
 const meta=path.join(path.dirname(dir),'timeline');fs.mkdirSync(meta,{recursive:true,mode:0o700});
 // Optional verified start times and score changes from pre-index recordings.
 let imported={};
 try{imported=JSON.parse(fs.readFileSync(path.join(path.dirname(dir),'import.json'),'utf8'))}catch{}
 function verified(file){
  const entry=imported[file];
  return Number.isFinite(entry?.start)&&Array.isArray(entry.hits)?{file,start:entry.start,hits:entry.hits}:null;
 }
 const matches=new Map(),owners=new Map(),busy=new Map(),espnBusy=new Map(),pendingFresh=new Set();
 function remember(m){
  matches.set(m.key,m);for(const f of m.files)owners.set(f.file,m);
 }
 for(const name of fs.readdirSync(meta).filter(f=>/^\d+\.json$/.test(f))){
   try{
    const m=JSON.parse(fs.readFileSync(path.join(meta,name),'utf8'));
    const files=m.files.map(item=>verified(item.file)||item);
    if(JSON.stringify(files)!==JSON.stringify(m.files))save({...m,files});
    else remember(m);
   }catch{}
 }
 function save(m){
  const file=path.join(meta,m.key+'.json');
  fs.writeFileSync(file+'.tmp',JSON.stringify(m),{mode:0o600});fs.renameSync(file+'.tmp',file);
  remember(m);
 }
 function match(key,label,date,start){
  return matches.get(key)||{key,label,date,start,goals:[],files:[]};
 }
 function track(j){
   const m=match(j.key,j.label,gameDate(Date.parse(j.start)),Date.parse(j.start));
   m.sport=j.sport||'NHL';
  if(!matches.has(j.key))save(m);
   j.onClip=item=>{m.files.push(item);save(m)};
   if(m.sport==='NHL')j.checkScorer=()=>poll(m,true);
   poll(m);
 }
 function register(j){
  if(!j.started||!valid.test(j.file))return;
  const owner=owners.get(j.file);
  if(owner){
   const info=owner.files.find(f=>f.file===j.file);
   if(j.hits&&JSON.stringify(info.hits)!==JSON.stringify(j.hits)){
     info.hits=j.hits.slice();save(owner);
   }
   return;
  }
  const m=match(j.key,j.label,gameDate(Date.parse(j.start)),Date.parse(j.start));
  m.files.push({file:j.file,start:j.started});save(m);
 }
 async function migrate(){
  for(const file of fs.readdirSync(dir).filter(f=>valid.test(f)&&!owners.has(f))){
   try{
    const at=fileTime(file),label=file.split('_')[0].replace('-',' @ '),date=gameDate(at);
    const board=await api('https://api-web.nhle.com/v1/score/'+date);
    const g=board.games.find(g=>g.awayTeam.abbrev+' @ '+g.homeTeam.abbrev===label);
    if(!g||owners.has(file))continue;
    const m=match(String(g.id),label,date,Date.parse(g.startTimeUTC));
    const p=path.join(dir,file),i=inspect(p,file);
    const estimated=fs.statSync(p).mtimeMs-i.duration;
    m.files.push(verified(file)||{file,start:Math.round(estimated>=at&&estimated<at+180000?estimated:at),estimated:true});
    save(m);
   }catch{}
  }
  for(const m of matches.values())if(!m.checked)poll(m);
 }
 function refreshEspn(m,observing){
   if(espnBusy.has(m.key))return;
   const task=(async()=>{
    try{
     if(!m.espn){
       const scores=await api(ESPN+'scoreboard?dates='+m.date.replaceAll('-',''),600000);
       const pair=m.label.split(' @ ').map(abbr).join(' @ ');
       const event=scores.events.find(e=>e.shortName===pair&&Math.abs(Date.parse(e.date)-m.start)<3600000);
       if(event)m.espn=event.id;
     }
     if(m.espn){
       const summary=await api(ESPN+'summary?event='+m.espn);
       const plays=summary.plays||[];
       const stamp=Date.parse(plays.find(p=>p.period?.number===1&&p.wallclock)?.wallclock);
       if(stamp>=m.start-600000&&stamp<=m.start+7200000)m.puck=stamp;
       const latestRows=m.goals.map(({period,gameClock,team,scorer,score})=>({period,gameClock,team,scorer,score}));
       m.goals=merge(latestRows,plays,m.goals,Date.now(),m.start,observing);m.espnChecked=Date.now();
       save(m);
     }
    }catch{}
   })().finally(()=>espnBusy.delete(m.key));
   espnBusy.set(m.key,task);
 }
 async function refresh(m,fresh=false){
   if(m.sport==='NFL'){await require('./football.cjs').refresh(m,jobs.get(m.key));save(m);return}
   const nhl=await api('https://api-web.nhle.com/v1/score/'+m.date,1800,fresh);
   // Stamp confirmation after the feed response arrives rather than before fetch.
   const now=Date.now();
   const game=nhl.games.find(x=>String(x.id)===m.key);
   if(!game)return;
   const rows=official(game.goals||[]);
   const final=['FINAL','OFF','OVER'].includes(game.gameState);
   m.result=Number.isInteger(game.awayTeam.score)&&Number.isInteger(game.homeTeam.score)?
    game.awayTeam.score+'–'+game.homeTeam.score:null;
   m.periodType=game.periodDescriptor?.periodType;
   const observing=!!m.checked&&now-m.checked<65000;
   const old=m.goals;
   m.goals=merge(rows,[],old,now,m.start,observing);
   m.checked=now;m.final=final;
   const live=jobs.get(m.key);
   if(live){
     const c=goalReview.confirm(live,game,now);
     if(c && live.confirmedGoal?.hit===c.hit && live.confirmedGoal.playerId===c.playerId){
       live.confirmedGoal.confirmed=now;
     }else if(c && live.confirmedGoal?.hit===c.hit && live.confirmedGoal.playerId!==c.playerId){
       live.confirmedGoal={...c,firstNamedAt:live.confirmedGoal.firstNamedAt,scorerChanged:true,
         previousPlayerId:live.confirmedGoal.playerId};
     }else{
       live.confirmedGoal=c;
     }
     if(live.confirmedGoal)live.onConfirmed?.(live.confirmedGoal);
   }
   if(live?.started&&live.fallback){
    for(const goal of m.goals){
     if(goal.detected!==now||now<=live.started)continue;
     if(live.hits?.some(h=>h.score===goal.score)||m.files.some(f=>f.hits?.some(h=>h.score===goal.score)))continue;
     if(live.score&&live.score.join('–')===goal.score)continue;
     live.fallback({...goal,time:now});
    }
   }
   if(final&&!m.finished)m.finished=now;
   if(!final)m.finished=null;
   save(m);
   // Keep ESPN enrichment off the NHL confirmation lock so slow summary fetches never stall goal checks.
   if(!m.puck||m.goals.some(g=>g.source!=='play')||!m.espnChecked||now-m.espnChecked>120000){
     refreshEspn(m,observing);
   }
 }
 function poll(m,fresh=false){
   if(busy.has(m.key)){
     if(fresh)pendingFresh.add(m.key);
     return busy.get(m.key);
   }
   const run=refresh(m,fresh).catch(()=>{}).finally(()=>{
     busy.delete(m.key);
     if(pendingFresh.delete(m.key))poll(m,true);
   });
   busy.set(m.key,run);
   return run;
 }
 function check(){
   for(const j of jobs.values())register(j);
   for(const m of matches.values()){
    const active=jobs.has(m.key);
    const recent=goalReview.recentHit(jobs.get(m.key),Date.now());
    const interval=recent?3500:m.sport==='NFL'&&!active?90000:10500;
    if((active||!m.finished||Date.now()-m.finished<300000)&&Date.now()-(m.checked||0)>interval)poll(m);
   }
 }
 function filePath(name){
   if(!valid.test(name))return null;
   const file=path.join(dir,name);
   if(fs.existsSync(file))return file;
   if([...jobs.values()].some(j=>j.file===name)&&fs.existsSync(file+'.partial'))return file+'.partial';
   return null;
 }
 function timeline(key){
   for(const j of jobs.values())register(j);
   const m=matches.get(key)||owners.get(key);
   if(!m)return null;
   if(!m.checked||m.goals.some(g=>!g.time)&&Date.now()-m.checked>60000)poll(m);
   const job=jobs.get(m.key);
   const segments=[];
   for(const item of m.files){
     const file=filePath(item.file);if(!file)continue;
     const i=inspect(file,item.file);
     if(i.duration)segments.push({...item,end:item.start+i.duration,offsets:i.offsets,codec:i.codec});
   }
   segments.sort((a,b)=>a.start-b.start);
   const active=job?.state==='recording';
   const last=active?job.last:segments.length?Math.max(...segments.map(s=>s.end)):null;
   const hits=m.files.flatMap(f=>f.hits||[]).concat(job?.hits||[]);
   const goals=m.goals.map(g=>{
    const hit=hits.findLast(h=>h.score===g.score&&h.team===g.team&&(!g.time||Math.abs(g.time-h.time)<180000));
    return hit?{...g,time:hit.time,source:hit.fallback?'observed':'screen'}:g;
   });
   for(const hit of hits)if(!m.final&&Date.now()-hit.time<120000&&!goals.some(g=>g.score===hit.score)){
     goals.push({...hit,source:'screen',scorer:'Score change',pending:true});
   }
   return {key:m.key,sport:m.sport||'NHL',label:m.label,segments,goals,checked:m.checked,puck:m.puck,
     active,started:job?.started,last,now:Date.now(),final:m.final};
 }
 function library(){
  const list=[];
  for(const m of matches.values()){
   if(!m.files.length)continue;
   try{
    const t=timeline(m.key);
    const files=t.segments.filter(p=>fs.existsSync(path.join(dir,p.file))).map(p=>({
      name:p.file,start:p.start,end:p.end,clip:p.clip,score:p.hits?.[0]?.score,bytes:fs.statSync(path.join(dir,p.file)).size
    }));
    if(!files.length)continue;
    list.push({key:m.key,sport:m.sport||'NHL',label:m.label,date:m.date,start:m.puck||m.start,files,final:m.final,result:m.result,periodType:m.periodType,
      goals:t.goals.map(g=>({...g,available:files.some(p=>p.start<=g.time&&p.end>g.time)}))});
   }catch{}
  }
  return list.sort((a,b)=>b.start-a.start);
 }
 setInterval(()=>{try{check()}catch{}},2000).unref();
 setInterval(()=>migrate().catch(()=>{}),120000).unref();
 migrate().catch(()=>{});
 return {timeline,track,register,filePath,migrate,owners,library};
}
module.exports={create,inspect,official,merge};
~~~~~

## views.cjs

~~~~~javascript
const viewport={width:864,height:1152};
const clip={x:0,y:0,...viewport};
async function prepareReal(page,job) {
 await page.getByText(job.label,{exact:true}).first().waitFor({timeout:20000}).catch(()=>{});
 await page.waitForTimeout(1200);
 const result=await page.evaluate(({label,teams})=>{
  const body=document.body.innerText.replace(/\bWAS\b/g,'WSH').replace(/\bJAC\b/g,'JAX');
  const header=Array.from(document.querySelectorAll('div,span,h1,h2,h3')).find(n=>n.innerText?.trim()===label&&n.getBoundingClientRect().width);
  const box=header?.getBoundingClientRect();
  if(!body.includes(label)&&!(teams.every(t=>body.includes(t))&&body.includes('Feed')))return {error:'Game was not confirmed on Real.'};
  if(/Sign up or Log in|Login with Real Pro|Start using Real/i.test(body))return {error:'Real needs sign-in on the Mac.'};
  let pane=header;
  while(pane&&pane.parentElement&&pane.getBoundingClientRect().height<500)pane=pane.parentElement;
  const r=pane?.getBoundingClientRect();
  if(r&&r.width>=400&&r.width<860&&box?.x<850){
   const z=864/r.width;
   document.body.style.transformOrigin='0 0';
   document.body.style.transform='translate('+(-r.x*z)+'px,0px) scale('+z+')';
  }
  return {ok:true};
 },job);
 if(result.error&&!process.env.PAIR_PUBLIC_TEST)throw Error(result.error);
 return result;
}
async function prepareMarket(page,nfl=false){
 const heading=page.locator('h2').filter({hasText:nfl?/^\s*Touchdowns\s*$/i:/^\s*Goalscorer\s*$/}).first();
 await heading.waitFor({timeout:45000});
 await heading.evaluate(h=>h.scrollIntoView({block:'center',behavior:'instant'}));
 const group=heading.locator('..');
 const expand=group.getByText('Show more',{exact:true});
 await expand.first().waitFor({timeout:10000}).catch(()=>{});
 // Scope expansion to the Goalscorer accordion. Never interact with price controls.
 if(await expand.count()){
   await expand.first().evaluate(el=>{
     const control=el.closest('button');
     if(control?.innerText.trim()==='Show more')control.click();
   });
   await group.getByText('Show less',{exact:true}).first().waitFor({timeout:25000});
 }
 await page.waitForTimeout(1300);
 await page.addStyleTag({content:[
 'body[data-focus] * {visibility:hidden!important}',
 'body[data-focus] [data-goals],body[data-focus] [data-goals] * {visibility:visible!important;content-visibility:visible!important;animation:none!important;transition:none!important}',
 '[data-goals]{position:fixed!important;inset:0 auto auto 0!important;z-index:2147483647!important;background:var(--color-background-base,white);padding:0 14px!important;width:1290px!important;transform-origin:top left!important}',
 '[data-goals] [data-list]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;column-gap:22px!important;align-items:center!important}',
 '[data-list]>div>div{padding-top:2px!important;padding-bottom:2px!important}',
 '[data-list] .list-item-hover{min-height:52px!important;margin-top:0!important;margin-bottom:0!important;padding-block:0!important}',
 '[data-list]>div:not(:has(.list-item-hover)){display:none!important}',
 '[data-goals] h2{font-size:22px!important}',
 '[data-goals] [data-list] img{opacity:1!important}'
 ].join('\n')});
 return fit(page,nfl);
}
async function fit(page,nfl=false){
 return page.evaluate(({width,height,nfl})=>{
  const h=[...document.querySelectorAll('h2')].find(el=>el.textContent.trim()===(nfl?'Touchdowns':'Goalscorer'));
  if(!h)throw Error('Scorer section not found.');
  const group=h.parentElement;
  if(nfl&&!/Anytime Touchdown/i.test(group.innerText))throw Error('Anytime touchdown panel unavailable.');
  if([...group.querySelectorAll('button')].some(el=>el.textContent.trim()==='Show more'))throw Error('Goalscorer list is collapsed.');
  const rows=[...group.querySelectorAll('.list-item-hover')];
  const list=[...group.querySelectorAll('div')].find(el=>el.children.length>=rows.length&&[...el.children].filter(n=>n.querySelector('.list-item-hover')).length===rows.length);
  if(!list||!rows.length)throw Error('No player lines found.');
  if(rows.length<=3&&!group.innerText.includes('Show less'))throw Error('Waiting for full scorer list.');
  document.body.dataset.focus='yes';group.dataset.goals='yes';list.dataset.list='yes';
  group.style.backgroundColor='white';group.style.color='#121722';
  for(const row of rows){
    for(const btn of row.querySelectorAll('button')){
     if(/^(Yes|No)\b/.test(btn.textContent.trim())){
      btn.style.setProperty('width','96px','important');btn.style.setProperty('min-width','76px','important');
     }
    }
  }
  const scale=Math.min(width/group.offsetWidth,(height-6)/group.offsetHeight);
  group.style.transform='scale('+scale+')';
  const r=group.getBoundingClientRect();
  if(Math.abs(r.x)>1||Math.abs(r.y)>1)group.style.transform='translate('+(-r.x)+'px,'+(-r.y)+'px) scale('+scale+')';
  const bounds=rows.map(r=>r.getBoundingClientRect());
  if(bounds.some(b=>!b.height||b.bottom>height+1||b.y<0||b.left< -1||b.right>width+1))throw Error('Some player lines are outside the frame.');
  return {players:rows.length,zoom:Math.round(scale*100)};
 },{...viewport,nfl});
}
module.exports={prepareReal,prepareMarket,fit,viewport,clip};
~~~~~

## server.cjs

~~~~~javascript
const http=require('node:http'),https=require('node:https'),fs=require('node:fs'),path=require('node:path');

const {capture,chrome,encoder}=require('./capture.cjs');
const managed=!!process.env.SERVERHUB_PROJECT_DATA;
const data=process.env.SERVERHUB_PROJECT_DATA || process.env.PAIR_DATA || path.join(__dirname,'data');
const dir=path.join(data,'videos');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
if(managed)fs.chmodSync(encoder,0o700);
const config=managed?JSON.parse(fs.readFileSync(path.join(data,'access.json'),'utf8')):null;
const port=managed?47926:Number(process.env.PAIR_PORT||47925);
function videos(){
  return fs.readdirSync(dir).filter(f=>f.endsWith('.mp4')).map(file=>{
    const s=fs.statSync(path.join(dir,file));return {file,bytes:s.size,date:s.mtimeMs}
  }).sort((a,b)=>b.date-a.date);
}
function download(req,res,file){
  check(/^[a-zA-Z0-9_.-]+\.mp4$/.test(file),'Invalid recording.');
  const p=archive.filePath(file); check(p,'Recording unavailable.');
  const size=fs.statSync(p).size;
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(start>end){res.writeHead(416);return res.end()}
  const headers={'Content-Type':'video/mp4','Content-Length':end-start+1,'Accept-Ranges':'bytes',
    'Content-Disposition':'inline; filename="'+file+'"'};
  if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  res.writeHead(m?206:200,headers);
  const stream=fs.createReadStream(p,{start,end});
  stream.on('error',()=>res.destroy());res.once('close',()=>stream.destroy());stream.pipe(res);
}


const {slate,isLive,final}=require('./hockey.cjs');
const football=require('./football.cjs');
const goalReview=require('./goal-review.cjs');
const {closeBrowser}=require('./capture.cjs');
const free=()=>{const s=fs.statfsSync(dir);return s.bavail*s.bsize};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const jobs=new Map(),retry=new Map(),errors=new Map();
const archive=require('./archive.cjs').create(dir,jobs);
const ready=g=>isLive(g.state);
const settings=path.join(data,'game-limit');
let limit=Number(fs.existsSync(settings)&&fs.readFileSync(settings,'utf8'))||2;
function selected(){return football.choose(games,jobs,retry,limit)}
const pauseFile=path.join(data,'paused');
let games=[],checked=0,warning='',closing=false,paused=fs.existsSync(pauseFile);
const feeds=[{name:'NHL',fetch:slate,rows:[]},{name:'NFL',fetch:football.slate,rows:[]}];
function stop(j){
 if(j&&!j.stop){j.stop=true;j.state='saving';j.cancelLoad?.()}
}
function add(g){
 const key=g.key;
 const job={...g,state:'loading',samples:0,frames:0,created:Date.now(),fps:1};
 errors.delete(key);jobs.set(key,job);archive.track(job);
 job.run=capture(job,dir).finally(()=>{
   try{archive.register(job)}catch{} jobs.delete(key);
   if(job.error){
     errors.set(key,job.error);
     retry.set(key,Date.now()+(job.error.includes('sign-in')?180000:45000));
   }
 });
}
function reconcile(){
 const now=Date.now();
 games=feeds.flatMap(f=>now-f.checked<180000?f.rows:[]);
 warning=feeds.map(f=>f.error).filter(Boolean).join(' ');
 for(const j of jobs.values()){
   const g=games.find(g=>g.key===j.key);
   if(g)j.shootout=g.shootout;
   if(g&&final(g.state)){
     j.reviewSince ||= now;
     if(now-j.reviewSince>=(g.state==='OVER'?180000:45000)&&!(now<j.keepUntil))stop(j);
   }else j.reviewSince=null;
   if(!g||(!ready(g)&&!final(g.state))){
     j.missingSince ||= now;
     if(now-j.missingSince>120000&&!(now<j.keepUntil))stop(j);
   }else j.missingSince=null;
   if(g?.sport==='NFL'&&g.scores){
    if(j.scores?.some((v,i)=>g.scores[i]-v>=6))
      j.keepUntil=Math.max(j.keepUntil||0,now+45000);
    j.scores=g.scores;
   }
 }
 const keep=new Set(selected().map(g=>g.key));
 for(const j of jobs.values()){
   if(!keep.has(j.key)&&games.some(g=>ready(g)&&g.key===j.key)&&!(now<j.keepUntil))stop(j);
 }
}
async function poll(feed){
 if(!feed){for(const f of feeds)poll(f);return}
 if(closing||feed.busy)return;
 feed.busy=true;clearTimeout(feed.timer);
 try{
  feed.rows=await feed.fetch();feed.checked=checked=Date.now();feed.error='';
 }catch{feed.error=feed.name+' schedule unavailable. Retrying…'}
 finally{
   feed.busy=false;reconcile();
   const delay=feed.name==='NFL'&&feed.rows.some(ready)?8000:30000;
   if(!closing)feed.timer=setTimeout(()=>poll(feed),delay);
 }
}
function tick(){
 if(closing)return;
 if(fs.existsSync(path.join(data,'stop.request')))return shutdown();
 if(free()<3e9){warning='Disk almost full. Capture stopped.';jobs.forEach(stop);return}
 if(paused||free()<5e9||Date.now()-checked>180000)return;
 if(jobs.size>=limit||[...jobs.values()].some(j=>j.state==='loading'))return;
 const game=selected().find(g=>ready(g)&&g.urls.every(Boolean)&&!jobs.has(g.key)&&!(Date.now()<retry.get(g.key)));
 if(game)add(game);
}
function status(){
 const rows=selected();
 return {now:Date.now(),goalReview:true,checked,paused,limit,total:games.filter(ready).length,warning:warning||[...jobs.values()].find(j=>j.clipError)?.clipError||'',free:free(),videos:[],games:rows.map(g=>{
  const j=jobs.get(g.key);
  return {key:g.key,label:g.label,sport:g.sport||'NHL',info:g.info,tier:g.tier,scores:g.scores,period:g.period,clock:g.clock,start:g.start,live:true,state:j?.state||(paused?'paused':'waiting'),
    error:!paused?(errors.get(g.key)||(!g.urls[0]?'Waiting for Real':!g.urls[1]?'Waiting for Kalshi':null)):null,
    review:!paused&&ready(g)?goalReview.review(j,Date.now()):null,
    last:j?.last,players:j?.players,zoom:j?.zoom,frames:j?.frames,samples:j?.samples,fps:j?.fps,started:j?.started};
 })};
}
async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
 const json=(body,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))};
 try{
  if(managed?req.headers.authorization!=='Bearer '+config.token:req.headers.host!=='127.0.0.1:'+port)return json({error:'Denied'},403);
  const route=req.url;
  if(req.method==='GET'){
   if(route==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'index.html')))}
   if(route==='/api/status')return json(status());
   if(route==='/api/library')return json(archive.library());
   if(route.startsWith('/timeline/')){const data=archive.timeline(route.slice(10));return data?json(data):json({error:'No timeline yet.'},404)}
   if(route.startsWith('/videos/'))return download(req,res,route.slice(8));
   const frame=/^\/live\/(\d+)$/.exec(route);
   if(frame){
    const j=jobs.get(frame[1]);
    if(!j?.pair)return json({error:'No frame yet.'},404);
    res.writeHead(200,{'Content-Type':'application/octet-stream','X-Left-Size':j.pair[0].length,'X-Time':j.last});
    return res.end(Buffer.concat(j.pair));
   }
  }
  if(req.method==='POST'&&req.headers['content-type']==='application/json'){
   if(/^\/api\/limit-(one|two|three|four)$/.test(route)){
     limit=['one','two','three','four'].indexOf(route.slice(11))+1;fs.writeFileSync(settings,String(limit));
     const keep=new Set(selected().map(g=>g.key));
     for(const j of jobs.values())if(!keep.has(j.key))stop(j);
     return json({ok:true,limit});
   }
   if(route==='/api/pause'){fs.writeFileSync(pauseFile,'paused');paused=true;jobs.forEach(stop);return json({ok:true})}
   if(route==='/api/resume'){
     if(fs.existsSync(pauseFile))fs.unlinkSync(pauseFile);
     paused=false;retry.clear();errors.clear();poll();return json({ok:true});
   }
  }
  return json({error:'Not found'},404);
 }catch(e){if(!res.headersSent)json({error:'Request unavailable'},400);else res.destroy()}
}
const server=managed?https.createServer({key:config.key,cert:config.cert},handler):http.createServer(handler);
server.listen(port,'127.0.0.1',()=>console.log('NHL Pair Recorder ready'));
async function shutdown(){
 if(closing)return;
 closing=true;server.close();jobs.forEach(stop);
 await Promise.allSettled([...jobs.values()].map(j=>j.run));
 await closeBrowser();process.exit(0);
}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
setInterval(tick,1000);poll();
~~~~~

## hockey.cjs

~~~~~javascript
const team=t=>({NJD:'NJ',LAK:'LA',TBL:'TB',SJS:'SJ'}[t]||t);
const dayCode=date=>date.slice(2,4)+'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[Number(date.slice(5,7))-1]+date.slice(8);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
function realGames(html){
 const all=[];
 for(const [,data] of html.matchAll(/<script[^>]*ld\+json[^>]*>([^<]*)/gi)){
   for(const l of [JSON.parse(data)].flat())for(const {item} of l.itemListElement||[]){
     if(item?.['@type']==='SportsEvent'&&/^https:\/\/www\.realapp\.com\/[\w-]+$/.test(item.url))all.push(item);
   }
 }
 return all;
}
function pair(g,reals,events){
 const {awayTeam:a,homeTeam:h}=g;
 const matches=reals.filter(r=>{
   const [away,home]=r.name.split(' @ ');
   return away&&home&&norm(away).endsWith(norm(a.name.default))&&norm(home).endsWith(norm(h.name.default))&&Math.abs(Date.parse(r.startDate)-Date.parse(g.startTimeUTC))<3600000;
 });
 const tickers=new Set(events.map(e=>e.event_ticker));
 const symbol=[...new Set([team(a.abbrev),a.abbrev])].flatMap(x=>[...new Set([team(h.abbrev),h.abbrev])].map(y=>'KXNHLGOAL-'+dayCode(g.gameDate)+x+y)).find(k=>tickers.has(k));
 return {key:String(g.id),label:a.abbrev+' @ '+h.abbrev,teams:[a.abbrev,h.abbrev],state:g.gameState,start:g.startTimeUTC,
  shootout:g.periodDescriptor?.periodType==='SO',intermission:!!g.clock?.inIntermission,
  remaining:(3-(g.period||1))*1200+(g.clock?.secondsRemaining??1200),
  urls:[matches.length===1?matches[0].url:null,symbol?'https://kalshi.com/markets/kxnhlgoal/nhl-goalscorer/'+symbol.toLowerCase():null]};
}
async function get(url,json=true){
 const r=await fetch(url,{signal:AbortSignal.timeout(13500)});
 if(!r.ok)throw Error(new URL(url).hostname+' returned '+r.status);
 return json?r.json():r.text();
}
const isLive=s=>s==='LIVE'||s==='CRIT';
const final=s=>['OFF','FINAL','OVER'].includes(s);
const cache=new Map();
async function slate(){
 const today=await get('https://api-web.nhle.com/v1/score/now');
 const dates=[today];
 if(new Date().getUTCHours()<9){
   const prev=await get('https://api-web.nhle.com/v1/score/'+today.prevDate);
   if(prev.games.some(g=>isLive(g.gameState)))dates.push(prev);
 }
 const games=[];
 for(const d of dates){
   // Final scores still close existing jobs. Only live games need website matching.
   if(!d.games.some(g=>isLive(g.gameState))){
     for(const g of d.games)if(final(g.gameState))games.push(pair(g,[],[]));
     continue;
   }
   let data=cache.get(d.currentDate);
   if(!data||Date.now()-data.time>120000){
     const [html,kalshi]=await Promise.all([get('https://www.realapp.com/nhl/'+d.currentDate,false),get('https://api.elections.kalshi.com/trade-api/v2/events?series_ticker=KXNHLGOAL&status=open&limit=200')]);
     const reals=realGames(html);
     if(d.games.length&&!reals.length)throw Error('Real schedule unavailable');
     data={time:Date.now(),reals,events:kalshi.events};cache.set(d.currentDate,data);
   }
   for(const g of d.games)if(isLive(g.gameState)||final(g.gameState))games.push(pair(g,data.reals,data.events));
 }
 return games;
}
module.exports={slate,pair,realGames,isLive,final};
~~~~~

## football.cjs

~~~~~javascript
'use strict';
const {realGames}=require('./hockey.cjs');
const root='https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
const east=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(ms);
const dayCode=d=>d.slice(2,4)+'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[Number(d.slice(5,7))-1]+d.slice(8);
const alias=t=>({WSH:'WAS',JAX:'JAC',LA:'LAR'}[t]||t);
const norm=s=>s.normalize('NFD').replace(/[^a-z0-9]/gi,'').toLowerCase();
function record(teams){
 let w=0,l=0,t=0;
 for(const team of teams){
  const r=team.records?.find(r=>r.type==='total'||r.name==='overall')?.summary||team.record;
  const m=/^(\d+)-(\d+)(?:-(\d+))?$/.exec(r);
  if(!m)return {pct:-1,record:'Record unavailable'};
  w+=+m[1];l+=+m[2];t+=Number(m[3]||0);
 }
 return {pct:(w+t/2)/Math.max(1,w+t+l),record:w+'–'+l+(t?'–'+t:'')};
}
function field(s={},teams){
 const offense=teams.find(t=>s.possession!=null&&String(t.id??t.team.id)===String(s.possession));
 const end=s.lastPlay?.end;
 const pos=offense?.team.abbreviation;
 const spot=(s.possessionText||s.downDistanceText||'').toUpperCase().match(/\b([A-Z]{2,4})\s+(\d{1,2})\s*$/);
 let yards=null;
 if(pos&&spot&&+spot[2]<=50&&teams.some(t=>alias(t.team.abbreviation)===alias(spot[1]))){
  yards=alias(spot[1])===alias(pos)?100-Number(spot[2]):Number(spot[2]);
 }else if(pos&&String(end?.team?.id)===String(s.possession)&&Number.isFinite(end.yardsToEndzone)){
  yards=end.yardsToEndzone;
 }else if(Number.isFinite(s.yardsToEndzone))yards=s.yardsToEndzone;
 const red=yards===null?s.isRedZone===true:yards>0&&yards<=20;
 return {pos,yards,tier:red?2:yards!==null&&yards>0&&yards<50?1:0};
}
function pair(event,reals,markets){
 const c=event.competitions[0],teams=['away','home'].map(side=>c.competitors.find(a=>a.homeAway===side));
 const codes=teams.map(t=>t.team.abbreviation);
 const start=Date.parse(event.date),date=east(start);
 const real=reals.filter(r=>Math.abs(Date.parse(r.startDate)-start)<3600000&&
  r.name.split(' @ ').length===2&&r.name.split(' @ ').every((name,i)=>norm(name).endsWith(norm(teams[i].team.name))));
 const ticker=markets.find(m=>[codes[0],alias(codes[0])].some(a=>[codes[1],alias(codes[1])].some(b=>m.event_ticker==='KXNFLTD-'+dayCode(date)+a+b)))?.event_ticker;
 const st=event.status||c.status;
 const intermission=/HALFTIME|DELAY|SUSPEND/i.test(st.type.name);
 const zone=field(c.situation,teams),combined=record(teams);
 const tag=intermission?st.type.description:zone.tier===2?'Red zone':zone.tier===1?'Past midfield':'Combined '+combined.record;
 const info=[zone.pos,tag,zone.tier&&zone.yards>0?zone.yards+' yd':''].filter(Boolean).join(' · ');
 return {key:String(event.id),sport:'NFL',teams:codes,label:codes.join(' @ '),start:event.date,
   state:st.type.state==='in'?'LIVE':st.type.state==='post'?'FINAL':'PRE',intermission,...zone,...combined,info,
   scores:teams.map(t=>Number(t.score)),period:st.period,clock:st.displayClock,
   urls:[real.length===1?real[0].url:null,ticker?'https://kalshi.com/markets/kxnfltd/nfl-touchdowns/'+ticker.toLowerCase():null]};
}
const cache=new Map();
async function load(url,ttl=0,html=false){
 const item=cache.get(url);
 if(item&&item.until>Date.now())return item.data;
 const r=await fetch(url,{signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error('NFL feed unavailable');
 const data=html?await r.text():await r.json();
 if(ttl)cache.set(url,{data,until:Date.now()+ttl});
 return data;
}
async function slate(){
 const board=await load(root+'scoreboard');
 const live=board.events.filter(e=>e.status.type.state==='in');
 const dates=[...new Set(live.map(e=>east(Date.parse(e.date))))];
 const games=board.events.filter(e=>e.status.type.state==='post').map(e=>({key:String(e.id),sport:'NFL',state:'FINAL'}));
 if(!dates.length)return games;
 const [markets,...pages]=await Promise.all([
  load('https://api.elections.kalshi.com/trade-api/v2/events?series_ticker=KXNFLTD&status=open&limit=200',90000),
  ...dates.map(d=>load('https://www.realapp.com/nfl/'+d,300000,true))
 ]);
 const reals=pages.flatMap(realGames);
 if(!reals.length)throw Error('Real NFL games unavailable');
 return games.concat(live.map(e=>pair(e,reals,markets.events)));
}
// Protect a clip in progress. Otherwise prefer NFL drives, with NHL filling spare slots.
function choose(games,jobs,retry,limit,now=Date.now()){
 const live=games.filter(g=>g.state==='LIVE'||g.state==='CRIT');
 const available=g=>jobs.has(g.key)||g.urls.every(Boolean)&&!(now<retry.get(g.key));
 const safe=g=>jobs.get(g.key)?.keepUntil>now;
 const compare=(a,b)=>{
  const rank=Number(safe(b))-Number(safe(a))||Number(available(b))-Number(available(a))||
   Number(b.sport==='NFL'&&!b.intermission)-Number(a.sport==='NFL'&&!a.intermission)||
   Number(a.sport==='NFL'&&a.intermission)-Number(b.sport==='NFL'&&b.intermission);
  if(rank)return rank;
  if(a.sport==='NFL'){
    const tier=b.tier-a.tier||(a.tier?(a.yards??20)-(b.yards??20):0);
    if(tier)return tier;
    if(b.pct!==a.pct)return b.pct-a.pct;
  }
  return Number(jobs.has(b.key))-Number(jobs.has(a.key))||Number(a.intermission)-Number(b.intermission)||
   (a.remaining||0)-(b.remaining||0)||a.key.localeCompare(b.key);
 };
 return live.sort(compare).slice(0,limit);
}
function change(prev,score,side,nfl){
 if(score[1-side]!==prev[1-side])return null;
 const diff=score[side]-prev[side];
 if(nfl?![6,7,8].includes(diff):diff!==1)return null;
 const raw=score.slice();
 if(nfl)raw[side]=prev[side]+6;
 return raw.join('–');
}
function touchdowns(summary,teams,previous,now,observing){
 const plays=[...(summary.drives?.previous||[]),summary.drives?.current].flatMap(d=>d?.plays||[]);
 const rows=[];let totals=[0,0];
 for(const p of summary.scoringPlays||[]){
  const side=teams.indexOf(p.team?.abbreviation);
  const score=[p.awayScore,p.homeScore],prior=totals;totals=score;
  if(side<0||!(p.scoringType?.abbreviation==='TD'||/\btouchdown\b/i.test(p.type?.text||'')))continue;
  const td=change(prior,score,side,true)||score.join('–');
  const old=previous.find(g=>g.id===p.id||g.score===td&&g.team===teams[side]);
  const clock=Date.parse(plays.find(a=>a.id===p.id)?.wallclock||p.wallclock);
  const detected=old?old.detected:observing?now:null;
  const scorer=(p.text||'').split(/\s+\d+\s+(?:Yd|Yard)|\s+for\s+|\s+\(/i)[0].trim();
  rows.push({id:p.id,team:teams[side],period:p.period.number,gameClock:p.clock.displayValue,score:td,
   scorer:scorer||'Touchdown',detected,time:clock||old?.time||detected,source:clock?'play':'observed'});
 }
 return rows;
}
async function refresh(m,job){
 const s=await load(root+'summary?event='+m.key);
 const c=s.header.competitions[0],now=Date.now(),teams=m.label.split(' @ ');
 const goals=touchdowns(s,teams,m.goals,now,!!m.checked&&now-m.checked<65000);
 const totals=['away','home'].map(side=>c.competitors.find(t=>t.homeAway===side)?.score);
 m.result=totals.join('–');m.goals=goals;m.checked=now;m.puck=m.start;
 m.final=c.status.type.state==='post';m.finished=m.final?(m.finished||now):null;
 m.periodType=c.status.period>4?'OT':'REG';
 if(job?.started&&job.fallback)for(const g of goals){
   if(g.detected!==now||job.hits?.some(h=>h.score===g.score)||m.files.some(f=>f.hits?.some(h=>h.score===g.score)))continue;
   if(g.time<job.started-30000)continue;
   job.fallback({...g,time:now});
 }
}
module.exports={pair,slate,field,choose,change,touchdowns,refresh};
~~~~~

## clips.cjs

~~~~~javascript
'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const half=30000;
let encoding=Promise.resolve();
// Keep compressed pairs in RAM. Encode only the windows around goals, one at a time.
function clips(job,dir,writer){
 const ring=[],pending=new Map(),saved=new Set();
 let latest=0,tail=Promise.resolve();
 function goal(hit){
  if(!job.started||hit.time<job.started||saved.has(hit.score)||job.shootout)return;
  const before=pending.get(hit.score);
  if(before&&!before.fallback)return;
  const start=hit.time-half;
  pending.set(hit.score,{...hit,frames:ring.filter(f=>f.t>=start-1000&&f.t<hit.time+half)});
  job.keepUntil=Math.max(job.keepUntil||0,hit.time+half);
 }
 function reverse(score){pending.delete(score)}
 async function write(hit){
  const {time,team,score,frames}=hit;
  if(!frames.length)return;
  const pre=Math.min(30,Math.max(0,Math.floor((time-frames[0].t)/1000)));
  const start=time-pre*1000,end=Math.min(time+half,latest+1000);
  const file=job.label.replace(' @ ','-')+'_'+new Date(start).toISOString().replace(/[:.]/g,'-')+'_'+randomUUID().slice(0,8)+'.mp4';
  const target=path.join(dir,file),temp=target+'.partial';
  const out=writer(temp,1);
  let cursor=0;
  try{
   for(let t=start;t<end;t+=1000){
    while(cursor+1<frames.length&&frames[cursor+1].t<=t)cursor++;
    await out.push(frames[cursor].pair);
   }
  }finally{await out.finish()}
  if(fs.statSync(temp).size<1024)throw Error('Empty clip');
  fs.renameSync(temp,target);
  job.onClip({file,start,hits:[{time,team,score,fallback:!!hit.fallback}],clip:true});
  job.clips=(job.clips||0)+1;
 }
 function flush(force=false){
  for(const [key,hit] of pending){
   if(!force&&latest<hit.time+half)continue;
   pending.delete(key);saved.add(key);
   tail=encoding=encoding.then(()=>write(hit)).catch(e=>{job.clipError=e.message.slice(0,130)});
  }
  return tail;
 }
 function frame(t,pair){
  latest=t;
  const f={t,pair};ring.push(f);
  while(ring.length>36||ring[0].t<t-half-1500)ring.shift();
  for(const hit of pending.values())if(t<hit.time+half)hit.frames.push(f);
  flush();
 }
 return {frame,goal,reverse,finish:()=>flush(true)};
}
module.exports={clips};
~~~~~

## connect.cjs

~~~~~javascript
const fs=require('node:fs'),path=require('node:path'),https=require('node:https'),http=require('node:http');
const base=path.join(process.env.LOCALAPPDATA,'ServerHub','Control');
const {token,cert}=JSON.parse(fs.readFileSync(path.join(base,'pair-recorder-client.json')));
const {address}=JSON.parse(fs.readFileSync(path.join(base,'mac-node.json')));
const port=Number(process.env.RINKSIDE_PORT||47925);
const remote={hostname:address,port:47924,servername:'pair-recorder.local',ca:cert};
const pages=new Map([['/','index.html'],['/multiview','multiview.html'],['/replays','replays.html']]);
const replay=require('./replay.cjs')(remote,token);
let latest, pending, nextCheck=0;
async function clocks(){
  if(!pending&&Date.now()>=nextCheck){
    nextCheck=Date.now()+8000;
    pending=(async()=>{
      const read=async day=>{
        const r=await fetch('https://api-web.nhle.com/v1/score/'+day,{signal:AbortSignal.timeout(6500)});
        if(!r.ok)throw Error('Scoreboard unavailable');
        return r.json();
      };
      const today=await read('now');
      const boards=[today];
      if(new Date().getUTCHours()<9&&/^\d{4}-\d{2}-\d{2}$/.test(today.prevDate)){
        const prev=await read(today.prevDate).catch(()=>null);
        if(prev)boards.push(prev);
      }
      const games={};
      for(const g of boards.flatMap(b=>b.games)){
        if(!['LIVE','CRIT'].includes(g.gameState))continue;
        const p=g.periodDescriptor||{},c=g.clock||{};
        games[g.id]={period:p.number||g.period,type:p.periodType,regulation:p.maxRegulationPeriods||3,
          seconds:c.secondsRemaining,intermission:c.inIntermission,away:g.awayTeam.score,home:g.homeTeam.score};
      }
      latest={games,time:Date.now()};
    })().catch(()=>{}).finally(()=>{pending=null});
  }
  await pending;
  return latest&&Date.now()-latest.time<45000?latest:{games:{},time:0};
}
// Server Hub closes long connections after five minutes. Read bounded pieces
// over fresh connections so a full-game download can resume at its last byte.
async function video(req,res,headers){
  const range=/^bytes=(\d+)-(\d*)$/.exec(headers.range||'');
  let offset=Number(range?.[1]||0),end=range?.[2]?Number(range[2]):Infinity;
  let attempts=0,active;
  res.once('close',()=>active?.destroy());
  while(!res.destroyed&&offset<=end){
    try{
      const last=Math.min(end,offset+4194303);
      const response=await new Promise((resolve,reject)=>{
        active=https.get({...remote,agent:false,path:req.url,headers:{...headers,range:'bytes='+offset+'-'+last},timeout:30000},resolve);
        active.once('timeout',()=>active.destroy(Error('timeout'))).once('error',reject);
      });
      const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers['content-range']||'');
      if(!m||response.statusCode!==206||Number(m[1])!==offset){
        response.destroy();
        if(!res.headersSent){res.writeHead(response.statusCode===416?416:404);return res.end()}
        return res.destroy();
      }
      end=Math.min(end,Number(m[3])-1);
      if(!res.headersSent){
        const h={...response.headers,'content-length':String(end-offset+1)};
        if(range)h['content-range']='bytes '+offset+'-'+end+'/'+m[3];
        else delete h['content-range'];
        delete h.connection;
        res.writeHead(range?206:200,h);
      }
      for await(const chunk of response){
        if(res.destroyed)return;
        offset+=chunk.length;
        if(!res.write(chunk))await new Promise(resolve=>{
          const done=()=>{res.off('drain',done);res.off('close',done);resolve()};
          res.once('drain',done);res.once('close',done);
        });
      }
      attempts=0;
    }catch{
      if(++attempts>=4)return res.destroy();
      await new Promise(r=>setTimeout(r,700*attempts));
    }
  }
  res.end();
}
const s=http.createServer((req,res)=>{
  const host='127.0.0.1:'+port;
  if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=='http://'+host)||
     (req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))||
     !/^\/(?:multiview|replays|player\.js|api\/[a-z-]+|timeline\/[\w.-]+|live\/\d+|replay\/\d+\/(?:now|window|\d{1,16})|videos\/[\w.-]+\.mp4)?$/.test(req.url)||!['GET','POST'].includes(req.method)){
    res.writeHead(403);return res.end('Denied');
  }
  if(replay(req,res))return;
  if(req.url==='/player.js'){
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
    return fs.createReadStream(path.join(__dirname,'player.js')).on('error',()=>res.destroy()).pipe(res);
  }
  if(req.method==='GET'&&pages.has(req.url)){
    const file=path.join(__dirname,pages.get(req.url));
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
    return fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }
  if(req.url==='/api/clocks'){
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    clocks().then(data=>res.end(JSON.stringify(data)));
    return;
  }
  const headers={authorization:'Bearer '+token};
  for(const key of ['range','content-type'])if(req.headers[key])headers[key]=req.headers[key];
  if(req.method==='GET'&&req.url.startsWith('/videos/'))return video(req,res,headers);
  const upstream=https.request({...remote,
    method:req.method,path:req.url,headers,timeout:20000},reply=>{
      res.writeHead(reply.statusCode,reply.headers);
      reply.on('error',()=>res.destroy());reply.pipe(res);
  });
  upstream.once('timeout',()=>upstream.destroy());
  upstream.once('error',()=>{
    if(res.headersSent)return res.destroy();
    res.writeHead(503,{'Content-Type':'application/json'});
    res.end(JSON.stringify({error:'Mac unavailable. Start Pair Recorder in Server Hub and try again.'}));
  });
  res.once('close',()=>upstream.destroy());req.pipe(upstream);
});
s.on('error',e=>{if(e.code!=='EADDRINUSE')throw e;process.exit(1)});
s.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
~~~~~

## replay.cjs

~~~~~javascript
// Rolling JPEG pairs, keyed by the host capture timestamp. Never written to disk.
const https=require('node:https');
const WINDOW=125000;
const BUDGET=384*1024*1024;
module.exports=function replay(remote,token){
 const streams=new Map();
 let bytes=0,refreshing=false;
 function get(path){
  return new Promise((resolve,reject)=>{
   const req=https.get({...remote,path,headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(9500)},r=>{
    if(r.statusCode!==200){r.resume();reject(Error('Unavailable'));return}
    const pieces=[];let count=0;
    r.on('error',reject);
    r.on('data',b=>{count+=b.length;if(count>6000000)r.destroy(Error('Oversize frame'));else pieces.push(b)});
    r.on('end',()=>resolve({headers:r.headers,bytes:Buffer.concat(pieces)}));
   });
   req.on('error',reject);
  });
 }
 function prune(s,cutoff){
  while(s.frames.length&&s.frames[0].time<cutoff)bytes-=s.frames.shift().bytes.length;
 }
 function bound(){
  while(bytes>BUDGET){
   const s=[...streams.values()].sort((a,b)=>b.frames.length-a.frames.length)[0];
   if(!s||s.frames.length<3)break;
   // Thin the busiest history first, preserving the oldest and newest samples.
   s.frames=s.frames.filter((x,i,a)=>{
    if(i%2===0||i===a.length-1)return true;
    bytes-=x.bytes.length;return false;
   });
  }
 }
 async function sample(s){
  s.busy=true;
  const start=Date.now();
  try{
   const r=await get('/live/'+s.key);
   const time=Number(r.headers['x-time']),split=Number(r.headers['x-left-size']);
   if(!s.active||!Number.isFinite(time)||!(split>0&&split<r.bytes.length))return;
   if(time<=(s.frames.at(-1)?.time||0))return;
   s.frames.push({bytes:r.bytes,time,split});bytes+=r.bytes.length;
   s.updated=Date.now();prune(s,time-WINDOW);bound();
  }catch{}finally{s.busy=false;s.next=Math.max(Date.now()+30,start+s.interval)}
 }
 function poll(){
  const now=Date.now();
  for(const [key,s] of streams){
   if(now-s.seen>18000)s.active=false;
   if(!s.active){
    if(now-s.seen>WINDOW){prune(s,Infinity);streams.delete(key)}
    continue;
   }
   if(!s.busy&&now>=s.next)sample(s);
  }
 }
 async function sync(){
  if(refreshing)return;refreshing=true;
  try{
   const r=JSON.parse((await get('/api/status')).bytes);
   const active=r.games.filter(g=>g.live&&g.state==='recording'&&/^\d+$/.test(g.key));
   for(const s of streams.values())s.active=false;
   for(const g of active){
    let s=streams.get(g.key);
    if(!s){s={key:g.key,frames:[],next:0};streams.set(g.key,s)}
    if(s.started!==g.started){prune(s,Infinity);s.started=g.started}
    s.seen=Date.now();s.active=true;
    s.interval=active.length>4?Math.max(950,active.length*115):g.fps===1?900:450;
   }
   poll();
  }catch{}finally{refreshing=false}
 }
 setInterval(poll,50).unref();setInterval(sync,2800).unref();sync();
 return function serve(req,res){
  const m=/^\/(live|replay)\/(\d+)(?:\/(\d{1,16}|now|window))?$/.exec(req.url);
  if(!m||req.method!=='GET')return false;
  const s=streams.get(m[2]),a=s?.frames;
  const live=m[1]==='live';
  if(!a?.length||(live&&(!s.active||Date.now()-s.updated>10000))){
   if(live)return false;
   res.writeHead(404,{'Cache-Control':'no-store'});res.end();return true;
  }
  const newest=a.at(-1).time,first=Math.max(a[0].time,newest-120000);
  const headers={'Cache-Control':'no-store','X-First':first,'X-Last':newest,'X-Stream':s.active?'live':'ended','X-Age':Date.now()-s.updated};
  if(m[3]==='window'){res.writeHead(204,headers);res.end();return true}
  const time=Number(m[3])||newest;
  const frame=a.findLast(f=>f.time<=time)||a[0];
  res.writeHead(200,{...headers,'Content-Type':'application/octet-stream','Content-Length':frame.bytes.length,
    'X-Time':frame.time,'X-Left-Size':frame.split});
  res.end(frame.bytes);return true;
 };
};
~~~~~

## Launcher.cs

~~~~~csharp
using System;
using System.IO;
using System.Net;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;

class Launcher {
    const string Link="http://127.0.0.1:47925/";
    static bool Ready() {
        try {
            var r=(HttpWebRequest)WebRequest.Create(Link);
            r.Proxy=null; r.Timeout=6000;
            using(var reply=r.GetResponse())
            using(var reader=new StreamReader(reply.GetResponseStream()))
                return reader.ReadToEnd().Contains("Rinkside");
        }catch{return false;}
    }
    [STAThread]
    static void Main(){
        try{
            if(!Ready()){
                var dir=AppDomain.CurrentDomain.BaseDirectory;
                string node=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),@".cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe");
                var info=new ProcessStartInfo(node,"connect.cjs");
                info.WorkingDirectory=dir; info.UseShellExecute=false; info.CreateNoWindow=true;
                var p=Process.Start(info);
                Thread.Sleep(650);
                if(!Ready() && !Ready())throw new Exception("The MacBook is unavailable. Check that Pair Recorder is running in Server Hub, then reopen this shortcut.");
            }
            Process.Start(new ProcessStartInfo(Link){UseShellExecute=true});
        }catch(Exception e){MessageBox.Show(e.Message,"Rinkside",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
    }
}
~~~~~

## index.html

~~~~~html
<!doctype html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rinkside · NHL & NFL Pair Recorder</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c131e;color:#edf5ff;font:15px/1.5 "Segoe UI",system-ui,sans-serif}main,nav{max-width:1500px;padding:0 4%;margin:auto}header{border-bottom:1px solid #253445;background:#101b29}nav,.row,.bar,.meta{display:flex;align-items:center;gap:14px}nav{height:70px}strong{font-size:21px;letter-spacing:-.7px}small,.dim{color:#a4b8cb;font-size:13px}.grow{flex:1}.green{color:#63e5c0}.dot{display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:currentColor}.bar{justify-content:space-between;flex-wrap:wrap;margin:26px 0 14px}h1,h2,p{margin:0}h1{font-size:29px;letter-spacing:-.8px}h2{font-size:20px}
button,a{cursor:pointer;display:inline-block;text-decoration:none;color:#e2edfa;background:#192838;border:1px solid #33475e;padding:9px 15px;border-radius:8px;font:600 14px "Segoe UI",system-ui}button:hover,a:hover{background:#263e54}button:disabled{opacity:.55}
#tabs{display:flex;gap:12px;overflow-x:auto;margin-bottom:16px}#tabs button{text-align:left;white-space:nowrap;min-width:164px;padding:12px 17px}#tabs .selected{background:#133635;border-color:#55d3b2}#tabs small{display:block;margin-top:4px;font-weight:500}.screen{border-radius:12px;border:1px solid #2c4155;overflow:hidden;background:#111d2b}.meta{padding:14px 18px;flex-wrap:wrap}.tag{font:600 12px "Segoe UI";color:#6de7c3;letter-spacing:1.2px}.bad{color:#ffba81}canvas{width:100%;display:block;max-height:calc(100vh - 245px);object-fit:contain;background:#050b11}.screen:fullscreen canvas{max-height:calc(100vh - 110px);flex:1;min-height:0}.screen:fullscreen{display:flex;flex-direction:column;justify-content:center}#empty{padding:70px 24px;text-align:center;background:#0e1925;color:#a8bed3}
#warning:not(:empty){margin:12px 0;color:#ffc388}footer{margin:28px 0 40px;color:#93aac1;font-size:13px}#timer{font-variant-numeric:tabular-nums}.title{font-size:17px}#logo{width:36px;height:26px;display:flex;gap:4px;transform:skew(-16deg)}#logo i{flex:1;border-radius:3px;background:#60e0bb}#logo i:last-child{background:#f3fafc}
[hidden]{display:none!important}@media(max-width:650px){nav{gap:10px}#logo{display:none}#status{font-size:11px}.replaylink{padding:3px 7px!important}nav strong{font-size:17px}#pause{font-size:12px;padding:7px}.meta{gap:8px}h1{font-size:22px}button{padding:8px 10px}.meta .title{width:100%}canvas{max-height:none}.dim{font-size:12px}}
.limit{color:#bbccde;display:flex;gap:9px;align-items:center;font-size:14px}#cap{font:600 14px "Segoe UI";background:#162735;border:1px solid #436076;color:#eff6ff;border-radius:7px;padding:8px}
.multi{display:flex;align-items:center;gap:0}.multi a,.multi button{display:flex;align-items:center;gap:9px;height:39px;color:#83f1d4;background:#102f32;border-color:#30645e}.multi a{border-radius:8px 0 0 8px}.multi button{border-radius:0 8px 8px 0;border-left:none;padding:0 12px}.multi a:hover,.multi button:hover{background:#19504c}
#wall{position:fixed;inset:0;width:100%;height:100%;border:0;background:#060d14;z-index:50}
.replaylink{background:transparent;border:0;border-left:1px solid #364c62;border-radius:0;padding:3px 14px;color:#c3d4e6}.replaylink:hover{color:#6de7c3;background:transparent}</style>
<header><nav><span id="logo"><i></i><i></i></span><strong>Rinkside</strong><a class="replaylink" href="/replays">Replays</a><span id="status" class="grow" style="text-align:right">Connecting…</span><button id="pause" disabled>Pause recording</button></nav></header>
<main>
<div class="bar"><h1>Live games</h1><div id="summary" class="dim grow"></div>
<label class="limit">Game limit<select id="cap" disabled><option value="1">1 game</option><option value="2" selected>2 games</option><option value="3">3 games</option><option value="4">4 games</option></select></label>
<div class="multi"><a target="_blank" href="/multiview" rel="noopener" title="Open all games in a new tab"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>Multiview ↗</a><button id="multiFull" aria-label="Full screen multiview" title="Full screen multiview"><svg width="17" height="17" viewBox="0 0 18 18" stroke="currentColor" stroke-width="1.7" fill="none"><path d="M2 7V2h5m4 0h5v5M2 11v5h5m4 0h5v-5"/></svg></button></div></div>
<div id="warning" role="alert"></div><div id="tabs"></div>
<section class="screen" id="panel">
<div class="meta"><b class="title grow" id="game">NHL + NFL</b><span class="tag" id="state"></span><span id="timer" class="dim"></span><button id="full">Full screen</button></div>
<div id="empty">Checking the game schedule…</div>
<canvas width="1728" height="1152" id="screen" style="cursor:zoom-in" title="Full screen and replay" hidden></canvas>
<div class="meta dim"><span class="grow">Real Sports · Play-by-play</span><span id="lines">Kalshi · Goalscorer</span></div>
</section>
<footer><div id="reviewInfo"></div>NFL priority goes to red-zone drives, then drives past midfield, then the best combined record. Other slots show live NHL games. The MacBook saves up to 30 seconds before and after a touchdown or goal.</footer></main>
<script src="/player.js"></script>
<script>
const $=id=>document.getElementById(id),canvas=$('screen'),ctx=canvas.getContext('2d');
let data,choice,source,stamp=0,rendered=0,online=false;
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text||'';n.className=cls||'';return n}
function update(id,sig,create){const root=$(id);if(root.dataset.sig===sig)return;root.dataset.sig=sig;root.replaceChildren(...create())}
function empty(text){$('empty').hidden=false;$('empty').textContent=text;canvas.hidden=true;stamp=0}
function duration(ms){const n=Math.floor(Math.max(0,ms)/1000);return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')}
function show(d){
 data=d;
 const live=d.games.filter(g=>g.live);
 const rec=live.filter(g=>g.state==='recording');
 $('status').textContent=d.paused?'MacBook · Paused':'●  MacBook online';$('status').className='green';
 $('pause').textContent=d.paused?'Resume recording':'Pause recording';$('pause').disabled=false;
 $('summary').textContent=rec.length+' streaming  /  '+(d.total??live.length)+' live  ·  Touchdown & goal clips';
 if(!setting){$('cap').value=String(d.limit||2);$('cap').disabled=!d.limit}
 $('warning').textContent=d.warning||(d.free<5e9?'Low disk space. New recordings are paused.':'');
 if(!live.some(g=>g.key===choice))choice=rec[0]?.key||live[0]?.key;
 update('tabs',JSON.stringify([choice,live.map(g=>[g.key,g.state,g.error,g.info])]),()=>live.map(g=>{
   const b=el('button',g.label,choice===g.key?'selected':'');
   if(g.sport==='NFL')b.append(el('small','NFL · '+g.info,g.tier===2?'green':''));
   b.append(el('small',g.error?'Needs attention':g.state==='recording'?'●  Streaming':g.state,g.error?'bad':g.state==='recording'?'green':''));b.onclick=()=>{choice=g.key;show(data)};return b
 }));
 const g=live.find(g=>g.key===choice);
 $('full').disabled=!g||g.state!=='recording';
 $('full').textContent='Full screen & replay';
 $('game').textContent=g?.sport==='NFL'?g.label+'  '+g.scores.join('–')+'  ·  '+(g.period>4?'OT':'Q'+g.period)+' '+g.clock+'  ·  '+g.info:g?.label||'NHL + NFL';
 $('state').textContent=g?.state==='recording'?'LIVE':g?.state.toUpperCase()||'';
 $('timer').textContent=g?.started?duration(d.now-g.started)+'  •  '+g.fps+' fps':'';
 $('lines').textContent=(g?.sport==='NFL'?'Kalshi · Anytime Touchdown':'Kalshi · Goalscorer')+(g?.players?' · '+g.players+' players':'');
 if(source!==choice){source=choice;empty('Connecting to rink…')}
 if(!g||g.state!=='recording')empty(g?.error||(d.paused?'Recording is paused.':g?'Opening the game and expanding player lines…':d.checked?'No games live. Open Replays to watch saved games.':'Checking the game schedule…'));
 if(g?.last&&d.now-g.last>12000)empty('Feed delayed. Waiting for a fresh frame…');
}
async function refresh(){
 const start=performance.now();
 try{const response=await fetch('/api/status');if(!response.ok)throw Error();show(await response.json());online=true;
  window.showGoalReviews?.(data,performance.now()-start);
  $('reviewInfo').textContent=data.goalReview&&!data.paused?'NHL goal alerts · First goal per player · Displayed YES under 50¢ · Manual review only':'';
 }
 catch{window.showGoalReviews?.(null);$('reviewInfo').textContent='';online=false;$('status').textContent='Disconnected';$('status').className='bad';$('pause').disabled=true;empty('Reconnecting to the MacBook…')}
 setTimeout(refresh,2200)
}
async function frames(){
 try{
  const key=choice,g=data?.games.find(x=>x.key===key);
  if(online&&key&&g?.state==='recording'&&!document.hidden&&!$('wall')&&!window.RinkReplay?.active){
   const r=await fetch('/live/'+key),t=Number(r.headers.get('x-time')),split=Number(r.headers.get('x-left-size'));
   if(r.ok&&t>stamp&&split>0&&t>data.now-12000){
    const bytes=await r.arrayBuffer(),imgs=await Promise.all([bytes.slice(0,split),bytes.slice(split)].map(x=>createImageBitmap(new Blob([x],{type:'image/jpeg'}))));
    if(choice===key&&online){ctx.drawImage(imgs[0],0,0);ctx.drawImage(imgs[1],864,0);canvas.hidden=false;$('empty').hidden=true;stamp=t;rendered=Date.now()}
    imgs.forEach(img=>img.close())
   }else await r.body?.cancel();
   if(!canvas.hidden&&Date.now()-rendered>12000)empty('Waiting for fresh frames…')
  }
 }catch{if(!canvas.hidden&&Date.now()-rendered>8000)empty('Reconnecting to video…')}
 setTimeout(frames,390)
}
$('full').onclick=canvas.onclick=()=>{
 const g=data?.games.find(g=>g.key===choice);
 if(g?.state==='recording')RinkReplay.open(g.key,g.label);
};
function closeWall(){
 if(document.fullscreenElement===$('wall')&&$('wall'))document.exitFullscreen().catch(()=>{});
 $('wall')?.remove();$('multiFull').focus();
}
$('multiFull').onclick=()=>{
 if($('wall'))return;
 const frame=document.createElement('iframe');
 frame.src='/multiview';frame.id='wall';frame.title='NHL & NFL Multiview';frame.allowFullscreen=true;
 document.body.append(frame);
 frame.requestFullscreen?.().catch(()=>{});
 frame.onload=()=>frame.focus();
};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&$('wall'))closeWall()});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('wall')?.contentWindow&&e.data==='exit-wall')closeWall()});
$('pause').onclick=async()=>{
 if(!data.paused&&!confirm('Pause streams and finish pending clips?'))return;
 $('pause').disabled=true;
 try{const r=await fetch('/api/'+(data.paused?'resume':'pause'),{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error()}
 catch{$('warning').textContent='Could not reach the recorder.'}
};
let setting=false;
$('cap').onchange=async()=>{
 const cap=$('cap'),next=Number(cap.value);
 cap.disabled=true;setting=true;
 try{
  const name=['','one','two','three','four'][next];
  const r=await fetch('/api/limit-'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  if(!r.ok)throw Error();
  data.limit=(await r.json()).limit;
 }catch{cap.value=String(data.limit);$('warning').textContent='Could not update the game limit.'}
 finally{setting=false;cap.disabled=false}
};
refresh();frames();
</script>
</html>
~~~~~

## multiview.html

~~~~~html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Multiview · Rinkside</title>
<style>
*{box-sizing:border-box} [hidden]{display:none!important}
:root{color-scheme:dark;--mint:#6ee7c3;--dim:#9bafc6;--line:#27394c;--gap:6px}
body{height:100vh;height:100dvh;margin:0;background:#070e16;color:#f2f7ff;font:14px/1.3 "Segoe UI",system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden}
header,.brand,button,.info,.teams,.live{display:flex;align-items:center}
header{gap:16px;padding:0 16px;height:50px;flex:none;background:#101b29;border-bottom:1px solid var(--line)}
.brand{gap:10px;font-size:18px;font-weight:700;letter-spacing:-.5px;color:inherit;text-decoration:none}
.mark{display:flex;gap:3px;transform:skew(-15deg);margin:0 1px}
.mark:before,.mark:after{content:"";width:11px;height:20px;background:var(--mint);border-radius:2px}.mark:after{background:#e7f3ff}
h1{margin:0;font-size:14px;font-weight:550;padding-left:15px;border-left:1px solid #3f5163}
.live{gap:7px;color:var(--mint);font-size:13px;font-weight:600;white-space:nowrap}
.live:before{content:"";width:7px;height:7px;background:currentColor;border-radius:50%}
#notice{margin-left:auto;font-size:12px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#notice.warn,.warn{color:#ffbd80}
button{flex:none;cursor:pointer;color:inherit;font:600 13px "Segoe UI",system-ui;gap:8px;border-radius:6px;background:#1b2b3d;border:1px solid #364b62;padding:6px 11px}
button:hover{background:#2d4054}button:focus-visible,.other:focus-visible{outline:2px solid var(--mint);outline-offset:-3px}
#auto[aria-pressed=true]{background:#103836;color:var(--mint);border-color:#2a6159}
#board{flex:1;min-height:0;padding:var(--gap);display:grid;gap:var(--gap);grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))}
#board.split{grid-template-rows:minmax(0,1fr)}
#others{display:grid;min-width:0;min-height:0;gap:var(--gap)}
.tile,.vacant{border:1px solid var(--line);border-radius:7px;min-height:0;min-width:0;position:relative;overflow:hidden;display:flex;flex-direction:column;background:#030609;container-type:inline-size}
.info{height:clamp(24px,5.5cqw,36px);padding:0 clamp(5px,1.8cqw,14px);background:#142131;justify-content:space-between;gap:5px;font-size:clamp(11px,3.75cqw,16px);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.teams{gap:clamp(4px,1.4cqw,12px);font-weight:700}.teams .score{color:var(--mint)}.clock{font-size:.9em;color:#ccdaea;font-weight:550}
.intermission .clock{color:#ffc892}.main{border-color:#4eab99}.main .info{background:#12312f}
.main .teams:before{content:"MAIN";background:var(--mint);color:#08332b;font-weight:750;letter-spacing:.8px;font-size:10px;padding:3px 6px;border-radius:4px}
.tile{cursor:pointer}.tile:hover{border-color:#82eacf}.tile:hover .info{background:#1c3e43}
.tile .clock{margin-left:auto}.open-game{border:0;background:transparent;color:#bbd3e8;padding:3px 4px;margin-right:-4px}
.open-game:hover{background:#2b4b59;color:#83f3ce}.open-game svg{width:clamp(12px,3.8cqw,16px);height:auto}
.tile:focus-visible{outline:2px solid var(--mint);outline-offset:-3px}
.picture{display:grid;place-items:center;flex:1;min-height:0;position:relative}
canvas{width:100%;height:100%;object-fit:contain;position:absolute;inset:0}
.msg{font-size:clamp(11px,3.4cqw,15px);color:#acc2d9;text-align:center;padding:8px;max-width:92%;overflow-wrap:anywhere;z-index:1}
.vacant{align-items:center;justify-content:center;gap:8px;background:#0e1825;border:1px dashed #283c50;text-align:center;color:var(--dim)}
.vacant strong{font-size:clamp(17px,4cqw,28px);letter-spacing:.2px;color:#d1dfef}
.vacant small{font-size:11px;letter-spacing:1.6px;font-weight:700;color:#82a1bf}
.vacant span{font-size:13px}
#empty{grid-area:1/1/-1/-1}.paused .live{color:#ffc688}
@container(max-width:255px){.info{font-size:10px;gap:2px}.main .teams:before{display:none}}
@media(max-width:840px){header{gap:10px;padding:0 9px;height:43px}#notice,.brand span,h1{display:none}.live{margin-right:auto}button{font-size:12px;padding:6px 8px}:root{--gap:4px}}
@media(max-width:500px){.brand,#expand span{display:none}.info{font-size:10px}.clock{font-size:9px}.teams{gap:3px}}
.replaylink{font-weight:600;color:#c8d8ea;text-decoration:none;border-left:1px solid #394e65;padding:2px 14px}.replaylink:hover{color:var(--mint)}</style>
<header>
<a class="brand" href="/" title="Rinkside dashboard"><i class="mark"></i><span>Rinkside</span></a>
<h1>Multiview</h1><a href="/replays" class="replaylink">Replays</a><div class="live" id="count">Connecting</div>
<span id="notice" role="status"></span>
<button id="auto" hidden title="Follow the active game closest to finishing">Auto main</button>
<button id="expand" title="Toggle full screen (F)"><svg width="14" height="14" viewBox="0 0 18 18" stroke="currentColor" stroke-width="2" fill="none"><path d="M2 7V2h5m4 0h5v5M2 11v5h5m4 0h5v-5"/></svg><span>Full screen</span></button>
</header>
<main id="board"><div class="vacant" id="empty">Connecting to the MacBook…</div></main>
<script src="/player.js"></script>
<script>
const $=id=>document.getElementById(id);
const embedded=window.parent!==window, board=$('board');
if(embedded)document.querySelector('.replaylink').target='_top';
const tiles=new Map(),side=document.createElement('section');
side.id='others';side.setAttribute('aria-label','Other games');
let state=null,clockMap={},order=[],mainKey=null,online=false,clockTime=0,layout='',lastStatus=0;
let pinned=sessionStorage.getItem('rinkside-main');
function pin(key){
  pinned=key;
  if(key)sessionStorage.setItem('rinkside-main',key);else sessionStorage.removeItem('rinkside-main');
}
function remaining(c){
 if(!c||c.intermission||!Number.isFinite(c.period))return Infinity;
 if(c.type==='SO')return -100000;
 if(!Number.isFinite(c.seconds)||c.seconds<=0)return Infinity;
 const periods=c.regulation||3;
 return (periods-c.period)*1200+c.seconds;
}
function nextMain(games){
 const feeds=games.filter(g=>g.state==='recording'&&!g.error&&g.last&&state.now-g.last<12000);
 const ranked=feeds.filter(g=>Number.isFinite(remaining(clockMap[g.key])));
 ranked.sort((a,b)=>remaining(clockMap[a.key])-remaining(clockMap[b.key])||
   (a.key===mainKey?-1:b.key===mainKey?1:0));
 const pick=arr=>arr.find(g=>g.key===mainKey)||arr[0];
 return ranked[0]||pick(feeds.filter(g=>!clockMap[g.key]?.intermission))||pick(feeds)||pick(games);
}
function clockLabel(c){
 if(!c)return '';
 if(c.intermission)return 'INT · P'+c.period;
 if(c.type==='SO')return 'SO';
 if(!Number.isFinite(c.seconds))return '';
 const p=c.period>(c.regulation||3)?(c.period>4?c.period-3:'')+'OT':'P'+c.period;
 return p+'  '+Math.floor(c.seconds/60)+':'+String(c.seconds%60).padStart(2,'0');
}
function node(tag,cl,text){const n=document.createElement(tag);n.className=cl;if(text)n.textContent=text;return n}
function makeTile(g){
 const root=node('article','tile'),info=node('div','info'),teams=node('div','teams'),clock=node('span','clock');
 const pic=node('div','picture'),msg=node('span','msg','Opening feed…'),canvas=node('canvas','');
 canvas.width=1728;canvas.height=1152;canvas.hidden=true;root.dataset.key=g.key;
 const [away,home]=g.label.split(' @ '),score=node('span','score','@');
 const open=node('button','open-game');
 open.innerHTML='<svg viewBox="0 0 18 18" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M2 7V2h5m4 0h5v5M2 11v5h5m4 0h5v-5"/></svg>';
 open.title='Full screen and replay · '+g.label;
 open.setAttribute('aria-label',open.title);
 open.onclick=e=>{e.stopPropagation();RinkReplay.open(g.key,g.label)};
 teams.append(node('span','',away),score,node('span','',home));info.append(teams,clock,open);
 pic.append(canvas,msg);root.append(info,pic);
 function select(){
  if(!root.classList.contains('other'))return RinkReplay.open(g.key,g.label);
  pin(g.key);render();
 }
 root.onclick=select;
 root.onkeydown=e=>{if(e.target===root&&(e.key==='Enter'||e.key===' ')){e.preventDefault();select()}};
 return {root,clock,canvas,msg,score,key:g.key,stamp:0,drawn:0,due:0,active:false};
}
function paintInfo(t,g,split){
 const c=clockMap[g.key],other=split&&mainKey!==g.key;
 t.g=g;t.root.className='tile'+(split?(other?' other':' main'):'')+(c?.intermission?' intermission':'');
 t.clock.textContent=g.sport==='NFL'?(g.period>4?'OT':'Q'+g.period)+' '+g.clock+' · '+g.info:clockLabel(c);
 t.clock.style.color=g.tier===2?'#ffba70':'';
 t.score.textContent=g.sport==='NFL'?g.scores.join(' – '):Number.isInteger(c?.away)&&Number.isInteger(c?.home)?c.away+' – '+c.home:'@';
 t.root.title=other?'Make '+g.label+' the main game':'Full screen and replay · '+g.label;
 t.root.setAttribute('role','group');t.root.tabIndex=0;
 t.root.setAttribute('aria-label',t.root.title+' '+t.clock.textContent);
 const message=!online?'Reconnecting…':g.error||(state.paused?'Recording paused':g.state!=='recording'?'Opening feed…':
    !g.last||state.now-g.last>12000||t.drawn&&Date.now()-t.drawn>12000?'Waiting for fresh frames…':!t.drawn?'Connecting…':'');
 t.msg.textContent=message;t.msg.hidden=!message;t.canvas.hidden=!!message;
}
function sizeSide(){
 if(!side.isConnected)return;
 const n=side.childElementCount,w=side.clientWidth,h=side.clientHeight;
 let best=0,cols=2;
 for(let c=1;c<=n;c++){
   const rows=Math.ceil(n/c),cellW=(w-(c-1)*6)/c,cellH=(h-(rows-1)*6)/rows;
   const score=Math.min(cellW,(cellH-Math.min(36,Math.max(24,cellW*.055)))*1.5);
   if(score>best){best=score;cols=c}
 }
 side.style.gridTemplateColumns='repeat('+cols+', minmax(0,1fr))';
 side.style.gridTemplateRows='repeat('+Math.ceil(n/cols)+', minmax(0,1fr))';
}
new ResizeObserver(sizeSide).observe(board);
function render(){
 if(!state)return;
 const games=state.games.filter(g=>g.live),keys=games.map(g=>g.key);

 const split=games.length>=5;
 if(pinned&&!keys.includes(pinned)&&state.checked)pin(null);
 order=order.filter(k=>keys.includes(k));for(const key of keys)if(!order.includes(key))order.push(key);
 for(const [key,t] of tiles)if(!keys.includes(key)){t.request?.abort();tiles.delete(key)}
 if(split){
   mainKey=keys.includes(pinned)?pinned:nextMain(games).key;
   const i=order.indexOf(mainKey);
   [order[0],order[i]]=[order[i],order[0]];
 }else mainKey=null;
 $('auto').hidden=!split;
 $('auto').setAttribute('aria-pressed',String(!pinned));
 $('auto').textContent=pinned?'Resume auto':'✓ Auto main';
 $('count').textContent=!online?'Offline':state.paused?'Paused':games.length+' live';
 document.body.classList.toggle('paused',!online||state.paused);
 const noActive=games.length&&games.every(g=>clockMap[g.key]?.intermission);
 const issue=!online?'Reconnecting to MacBook…':state.warning||(!clockTime&&games.length?'Game clocks unavailable':'');
 $('notice').className=issue?'warn':'';
 $('notice').textContent=issue||(split?(pinned?'Main game pinned':noActive?'All games in intermission':'Click to swap · Expand for replay'):games.length?'Click a game for full screen and replay':'');
 for(const g of games){if(!tiles.has(g.key))tiles.set(g.key,makeTile(g));paintInfo(tiles.get(g.key),g,split)}
 const sig=JSON.stringify([order,!!state.checked]);
 if(sig!==layout){
   layout=sig;board.className=split?'split':'';
   const elements=order.map(k=>tiles.get(k).root);
   if(split){side.replaceChildren(...elements.slice(1));board.replaceChildren(elements[0],side);sizeSide()}
   else if(games.length){
     
     board.replaceChildren(...elements);
   }else{
     const n=node('div','vacant');n.id='empty';n.textContent=state.checked?'No games live':'Checking for live games…';
     board.replaceChildren(n);
   }
   if(mainKey)tiles.get(mainKey).due=0;
 }
}
async function status(){
 const start=performance.now();
 try{
  const r=await fetch('/api/status',{signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error();
  state=await r.json();lastStatus=Date.now();online=true;
 }catch{online=false;if(!state)$('empty').textContent='Reconnecting to MacBook…'}
 window.showGoalReviews?.(online?state:null,performance.now()-start);
 render();setTimeout(status,2300);
}
async function clocks(){
 try{
   const r=await fetch('/api/clocks',{signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error();
   const data=await r.json();clockMap=data.games;clockTime=data.time;
 }catch{if(Date.now()-clockTime>45000){clockMap={};clockTime=0}}
 render();setTimeout(clocks,9500);
}
async function draw(t){
 t.active=true;t.request=new AbortController();
 const timeout=setTimeout(()=>t.request.abort(),10000);
 try{
   const r=await fetch('/live/'+t.key,{signal:t.request.signal});
   const stamp=Number(r.headers.get('x-time')),offset=Number(r.headers.get('x-left-size'));
   if(!r.ok||stamp<=t.stamp||offset<=0||stamp<state.now+Date.now()-lastStatus-12000){await r.body?.cancel();return}
   const blob=await r.blob();
   const images=await Promise.all([blob.slice(0,offset,'image/jpeg'),blob.slice(offset,blob.size,'image/jpeg')].map(b=>createImageBitmap(b)));
   try{
     if(tiles.get(t.key)!==t||!online||t.g.state!=='recording')return;
     const ctx=t.canvas.getContext('2d',{alpha:false});
     ctx.drawImage(images[0],0,0);ctx.drawImage(images[1],864,0);
     t.stamp=stamp;t.drawn=Date.now();t.canvas.hidden=false;t.msg.hidden=true;
   }finally{images.forEach(img=>img.close())}
 }catch{}finally{
   clearTimeout(timeout);t.active=false;t.request=null;
   t.due=Date.now()+(mainKey===t.key?400:mainKey?Math.max(1050,tiles.size*150):520);
 }
}
function pump(){
 if(!online||document.hidden||state.paused||window.RinkReplay?.active)return;
 const feeds=[...tiles.values()],now=Date.now();
 let slots=4-feeds.filter(t=>t.active).length;
 const ready=feeds.filter(t=>!t.active&&t.due<=now&&t.g.state==='recording');
 ready.sort((a,b)=>a.key===mainKey?-1:b.key===mainKey?1:a.due-b.due);
 for(const t of ready){if(slots<=0)break;slots--;draw(t)}
}
$('auto').onclick=()=>{pin(null);render()};
function toggle(){
 if(embedded){parent.postMessage('exit-wall',location.origin);return}
 if(document.fullscreenElement)document.exitFullscreen();
 else document.documentElement.requestFullscreen().catch(()=>{$('notice').textContent='Use the browser full-screen control.'});
}
function label(){
 const title=embedded||document.fullscreenElement?'Exit full screen':'Full screen';
 $('expand').querySelector('span').textContent=title;$('expand').setAttribute('aria-label',title);
}
if(embedded)document.querySelector('.brand').onclick=e=>{e.preventDefault();toggle()};
$('expand').onclick=toggle;
document.addEventListener('fullscreenchange',label);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
 if(e.key.toLowerCase()==='f'||(embedded&&e.key==='Escape'))toggle();
});
label();status();clocks();setInterval(pump,110);
</script>
</html>
~~~~~

## replays.html

~~~~~html
<!doctype html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Replays · Rinkside</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#eff6ff;background:#0b131e;font:15px/1.4 "Segoe UI",system-ui,sans-serif}
[hidden]{display:none!important}header{background:#101b29;border-bottom:1px solid #26384b}
nav,main{max-width:1300px;margin:auto;padding:0 4%}nav,.line,.brand,.slot,.goal,.result{display:flex;align-items:center;gap:14px}
nav{height:64px;gap:24px}a{color:#c3d5e7;text-decoration:none}nav a{font-weight:600}nav a:hover,a:hover{color:#72e5c1}
nav .current{color:#72e5c1;display:flex;align-items:center;height:100%;border-bottom:3px solid}
.brand{font-size:20px;font-weight:700;letter-spacing:-.5px;color:white;gap:9px;margin-right:5px}
.mark{display:flex;gap:3px;transform:skew(-15deg)}.mark:before,.mark:after{content:"";width:13px;height:22px;background:#68e0bc;border-radius:3px}.mark:after{background:#edf7ff}
h1{font-size:31px;margin:0;letter-spacing:-.7px}h2{font-size:16px;color:#d0dfef;margin:30px 0 12px;font-weight:600}
.line{justify-content:space-between;flex-wrap:wrap}.head{margin:32px 0 0}p{color:#a2b7cf;margin:6px 0}
button,input,.save{font:inherit;border:1px solid #35495e;border-radius:7px;background:#172636;color:#eaf4ff;padding:9px 14px}
button,.save{cursor:pointer}button:hover,.save:hover{background:#20394c;border-color:#56718b}button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #6fe6c4;outline-offset:2px}
input{width:min(100%,300px);background:#111e2b}input::placeholder{color:#90a7c1}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,450px),1fr));gap:20px}
article{background:#121f2e;border:1px solid #283b50;border-radius:14px;overflow:hidden;padding:20px;display:flex;flex-direction:column}
.result{white-space:nowrap;font-size:23px;letter-spacing:.1px;font-weight:700;gap:10px}
.result b{font-size:20px;color:#74e6c6;font-variant-numeric:tabular-nums}
.play{font-weight:650;background:#72e5c1;color:#0d2b25;border-color:#72e5c1;padding:9px 18px}
.play:hover{background:#99f4d7}
small,.foot{color:#a0b6ce;font-size:13px}article>.meta{margin:4px 0 17px}
.kicker{color:#ffc366;font-weight:650;letter-spacing:1px;font-size:12px;margin-bottom:6px}
.goal{font-size:14px;gap:12px;width:100%;border:none;background:none;justify-content:flex-start;text-align:left;padding:10px 5px;border-radius:5px;border-top:1px solid #223649}
.goal:before{content:"";width:8px;height:8px;transform:rotate(45deg);background:#ffc366;flex:none;border:1px solid #ffc366;border-radius:2px;margin-left:2px}
.goal:disabled{color:#95a9c1;cursor:default;background:transparent}
.goal:disabled:before{background:none;border-color:#af8851}
.goal .when{color:#b8cbe1;font-variant-numeric:tabular-nums;width:72px;flex:none}
.goal b{flex:1}.goal .cue{color:#ffce85;font-size:13px;white-space:nowrap}.goal:disabled .cue{color:#97aabe}
.saves{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-top:18px;margin-top:auto}
.save{font-size:13px;padding:6px 11px}footer{padding:28px 0 42px;font-size:13px;color:#9db4cc}
#msg:not(:empty){padding:40px 15px;text-align:center;border:1px dashed #36506c;margin-top:22px;border-radius:12px}
@media(max-width:640px){nav{gap:14px;font-size:14px}.brand{font-size:17px}.result{font-size:18px;gap:6px}.result b{font-size:17px}.goal{font-size:12px;gap:7px}.goal .when{width:58px}.goal .cue{font-size:11px}article{padding:15px}.head{margin-top:19px}.play{font-size:13px;padding:8px 11px}.mark{display:none}input{width:100%}.goal:before{width:6px;height:6px}}
</style>
<header><nav><a class="brand" href="/"><i class="mark"></i>Rinkside</a><a href="/">Live</a><a href="/multiview">Multiview</a><a class="current" aria-current="page" href="/replays">Replays</a></nav></header>
<main>
<div class="head line"><div><h1>Replays</h1><p>Touchdowns and goals include up to 30 seconds before and after the score changes.</p></div><input id="filter" type="search" aria-label="Filter by team or scorer" placeholder="Search teams or scorers"></div>
<p id="msg">Loading saved games…</p><div id="games"></div>
<footer>Select a scorer to play the clip. Shorter clips indicate gaps in coverage. New clips can also be downloaded as MP4 files.</footer>
</main>
<script src="/player.js"></script>
<script>
const $=s=>document.getElementById(s);
const node=(tag,c,text)=>{const e=document.createElement(tag);e.className=c;e.textContent=text||'';return e};
const fmtDay=new Intl.DateTimeFormat(undefined,{month:'long',day:'numeric',year:'numeric',weekday:'long'});
const fmtTime=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
function teamCard(g){
 const card=node('article',''),header=node('div','line'),result=node('div','result');
 const [away,home]=g.label.split(' @ '),score=g.result||g.goals.at(-1)?.score;
 result.append(node('span','',away),node('b','',score||'@'),node('span','',home));
 const goals=g.goals.filter(x=>x.available);
 const nfl=g.sport==='NFL';
 const count=node('div','kicker',(nfl?'NFL':'NHL')+' · '+goals.length+(nfl?' TD':' GOAL')+(goals.length===1?' CLIP':' CLIPS'));
 header.append(result,count);card.append(header);
 const status=g.final?'Final'+(['SO','OT'].includes(g.periodType)?' / '+g.periodType:''):'In progress';
 card.append(node('small','meta',fmtTime.format(g.start)+'  ·  '+status));
 for(const goal of goals){
  const row=node('button','goal');row.disabled=!goal.available;
  const period=nfl?(goal.period>4?'OT':'Q'+goal.period):goal.period>3?(goal.period===4?'OT':(goal.period-3)+'OT'):'P'+goal.period;
  row.append(node('span','when',period+' '+goal.gameClock),node('b','',goal.team+' · '+goal.scorer),node('span','',goal.score),
   node('span','cue',goal.available?'▶ Replay':goal.time?'No footage':'No time'));
  row.title=nfl?'Watch touchdown clip':'Watch goal clip';
  row.onclick=()=>RinkReplay.open(g.key,g.label,goal.time);card.append(row);
 }
 const saves=node('div','saves');
 for(const goal of goals){
  const file=g.files.find(f=>f.clip&&f.score===goal.score&&f.start<=goal.time&&f.end>goal.time);
  if(!file)continue;
  const a=node('a','save','↓ '+goal.scorer+'  ·  '+Math.round((file.end-file.start)/1000)+' s');
  a.href='/videos/'+file.name;a.download=file.name;a.title='Download '+goal.scorer+' clip';saves.append(a);
 }
 if(saves.children.length)card.append(saves);return card;
}
let games=null;
function render(){
 const term=$('filter').value.trim().toLowerCase(),matches=(games||[]).filter(g=>g.goals.some(x=>x.available)).filter(g=>((g.sport||'NHL')+' '+g.label+' '+g.goals.filter(x=>x.available).map(x=>x.scorer).join(' ')).toLowerCase().includes(term));
 $('games').replaceChildren();$('msg').textContent=matches.length?'':term?'No matching games.':'Clips will appear here after the 30-second follow-up.';
 let date='',section;
 for(const g of matches){
  if(g.date!==date){
    date=g.date;section=node('div','grid');$('games').append(node('h2','',fmtDay.format(g.start)),section);
  }
  section.append(teamCard(g));
 }
}
async function fetchGames(){
 try{
  const r=await fetch('/api/library');if(!r.ok)throw Error();
  const data=await r.json();if(JSON.stringify(data)!==JSON.stringify(games)){games=data;render()}
 }catch{if(games===null)$('msg').textContent='The MacBook is unavailable. Retrying…'}
 setTimeout(fetchGames,15000);
}
$('filter').oninput=render;fetchGames();
</script>
</html>
~~~~~

## player.js

~~~~~javascript
// The entire pair is one timestamped frame, including the market panel.
(() => {
 const css=document.createElement('style');
 css.textContent=`
#replayPlayer{position:fixed;inset:0;border:0;padding:0;margin:0;color:#eff6ff;background:#05090f;width:100%;height:100%;max-width:none;max-height:none;font:14px/1.3 "Segoe UI",system-ui,sans-serif;overflow:hidden}
#replayPlayer[open]{display:flex;flex-direction:column}
#replayPlayer::backdrop{background:#05090f}
#replayPlayer .rp-bar{display:flex;align-items:center;gap:14px;padding:9px 18px;background:#101b2b;flex:none}
#replayPlayer .rp-bar:first-child{border-bottom:1px solid #26394b}
#replayPlayer .rp-match{font-size:18px;letter-spacing:.1px;font-weight:700}
#replayPlayer .rp-flag{font:700 12px "Segoe UI",sans-serif;letter-spacing:.7px;color:#ffc572}
#replayPlayer .rp-flag.on{color:#6de7c3}
#replayPlayer .rp-flag:before{content:"";display:inline-block;border-radius:50%;width:7px;height:7px;margin-right:6px;background:currentColor;vertical-align:1px}
#replayPlayer .rp-time{font:500 13px "Segoe UI",sans-serif;color:#bbcbdd;font-variant-numeric:tabular-nums;margin-left:auto}
#replayPlayer button{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;font:600 14px "Segoe UI",sans-serif;color:#e7f1ff;min-height:34px;padding:6px 12px;white-space:nowrap;border:1px solid #374b60;border-radius:7px;background:#19293b}
#replayPlayer button:hover{background:#2b435e}
#replayPlayer .rp-action{width:84px;justify-content:center}
#replayPlayer button.rp-live{color:#102b28;background:#74e4bf;border-color:#74e4bf;min-width:81px}
#replayPlayer button:disabled{cursor:default;opacity:.56}
#replayPlayer .rp-view{flex:1;min-height:0;display:grid;place-items:center;position:relative}
#replayPlayer canvas,#replayPlayer video{display:block;position:absolute;inset:0;width:100%;height:100%;max-height:none;object-fit:contain;cursor:pointer;background:#03070b}
#replayPlayer .rp-note{padding:8px 16px;color:#fff;position:relative;background:#142231ee;border-radius:7px;pointer-events:none}
#replayPlayer .rp-note:empty{display:none}
#replayPlayer .rp-controls{border-top:1px solid #2d4056;background:#101b29;padding:10px 18px 13px}
#replayPlayer .rp-track{display:flex;gap:14px;align-items:center}
#replayPlayer .rp-range{flex:1;width:0;min-width:60px;appearance:none;height:24px;cursor:pointer;margin:0;background:transparent;accent-color:#72e5c1}
#replayPlayer .rp-range::-webkit-slider-runnable-track{height:5px;border-radius:6px;background:transparent}
#replayPlayer .rp-range::-webkit-slider-thumb{appearance:none;border-radius:50%;background:#e3fff7;width:15px;height:15px;box-shadow:0 0 0 2px #15775f;margin-top:-5px}
#replayPlayer .rp-offset,#replayPlayer .rp-span{font:600 13px "Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#b3c3d6;min-width:40px}
#replayPlayer .rp-offset{text-align:right;color:#70e1bd}
#replayPlayer .rp-actions{display:flex;align-items:center;gap:9px;margin-top:8px}
#replayPlayer .rp-hint{margin-left:auto;color:#acbdd3;font-size:13px}
@media(max-width:760px){#replayPlayer .rp-hint{display:none}#replayPlayer .rp-live{margin-left:auto}#replayPlayer .rp-time{font-size:11px}#replayPlayer .rp-bar{gap:9px;padding:7px 10px}#replayPlayer .rp-match{font-size:15px}#replayPlayer button{font-size:12px;padding:6px 8px}#replayPlayer .rp-controls{padding:6px 9px}#replayPlayer .rp-actions{gap:5px}}
@media(max-width:490px){#replayPlayer .rp-time{display:none}#replayPlayer .rp-bar button{margin-left:auto}#replayPlayer .rp-live{min-width:0!important}#replayPlayer .rp-action{width:64px}#replayPlayer .rp-match{font-size:13px}#replayPlayer .rp-actions{justify-content:space-between}}
`;
 document.head.append(css);
 const dialog=document.createElement('dialog');dialog.id='replayPlayer';dialog.setAttribute('aria-label','Game replay');
 dialog.innerHTML=`
 <div class="rp-bar">
   <button class="rp-back" title="Return to games (Esc)">‹ Back</button>
   <b class="rp-match"></b><span class="rp-flag"></span><span class="rp-time"></span>
 </div>
 <div class="rp-view"><video muted playsinline preload="auto" hidden></video><canvas width="1728" height="1152" aria-label="Real Sports and Kalshi" title="Click to play or pause"></canvas><div class="rp-note"></div></div>
 <div class="rp-controls">
   <div class="rp-summary"><b>Game timeline</b><span class="rp-legend"></span><button class="rp-goals" aria-expanded="false">Goals</button></div><div class="rp-list" hidden></div><div class="rp-track"><span class="rp-span"></span><div class="rp-rail"><div class="rp-bed"></div><div class="rp-marks"></div><input type="range" class="rp-range" min="0" max="1" step="100" value="0" aria-label="Replay timeline"></div><span class="rp-offset"></span></div>
   <div class="rp-actions">
    <button class="rp-action"></button>
    <button class="rp-start" title="Rewind to the oldest available frame (Home)">Start</button>
    <button class="rp-prev" title="Rewind 10 seconds (Left arrow)">−10 s</button>
    <button class="rp-next" title="Forward 10 seconds (Right arrow)">+10 s</button>
    <span class="rp-hint"></span>
    <button class="rp-live" title="Jump to live (End)">Go live</button>
   </div>
 </div>`;
 document.body.append(dialog);
 const q=name=>dialog.querySelector('.rp-'+name),canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 const slider=q('range');

 css.textContent+=
 '#replayPlayer [hidden]{display:none!important}#replayPlayer .rp-controls{position:relative;padding-top:6px}'+
 '#replayPlayer .rp-summary{display:flex;align-items:center;gap:12px;font-size:13px}#replayPlayer .rp-legend{color:#adc2d8;font-size:12px;margin-right:auto}'+
 '#replayPlayer .rp-goals{padding:4px 10px;min-height:27px;color:#ffd481;font-size:13px;border-color:#756042;background:#352e24}'+
 '#replayPlayer .rp-rail{height:29px;position:relative;flex:1;min-width:20px;margin:5px 0 0}'+
 '#replayPlayer .rp-range{width:100%;position:absolute;inset:0;height:100%;min-width:0;z-index:1;padding:0;border:0}'+
 '#replayPlayer .rp-bed{position:absolute;top:12px;left:7px;right:7px;background:repeating-linear-gradient(-45deg,#586577 0 3px,#283746 3px 6px);height:6px;border-radius:5px}'+
 '#replayPlayer .rp-bed i{position:absolute;height:100%;background:#526c8c;border-radius:3px}#replayPlayer .rp-bed i:after{content:"";position:absolute;inset:0;background:#72e5c1;border-radius:3px;clip-path:inset(0 var(--unplayed) 0 0)}'+
 '#replayPlayer .rp-marks{position:absolute;left:7px;right:7px;top:-9px;height:18px}'+
 '#replayPlayer .rp-marker{position:absolute;z-index:2;width:18px;height:21px;min-height:0;border:0;padding:0;background:none;transform:translateX(-50%)}'+
 '#replayPlayer .rp-marker:before{content:"";position:absolute;top:2px;width:10px;height:10px;transform:rotate(45deg);background:#ffc362;border:2px solid #101b29;border-radius:3px}'+
 '#replayPlayer .rp-marker.missing:before{width:8px;height:8px;background:#101b29;border:2px solid #d6a862}#replayPlayer .rp-marker:hover:before{background:white}'+
 '#replayPlayer .rp-marker:after{content:"";position:absolute;top:13px;background:#ffc362;height:13px;width:2px;pointer-events:none}'+
 '#replayPlayer .rp-list{position:absolute;bottom:100%;right:14px;width:min(520px,96%);background:#142336;box-shadow:0 5px 28px #0009;border:1px solid #40576e;border-radius:10px;padding:6px;max-height:54vh;overflow:auto;z-index:5}'+
 '#replayPlayer .rp-list button{width:100%;justify-content:space-between;border:0;white-space:normal;text-align:left;font-size:13px;margin:1px 0}#replayPlayer .rp-list span{font-size:12px;color:#ffc97c}'+
 '#replayPlayer .rp-note{z-index:1}#replayPlayer .rp-track{gap:9px}#replayPlayer .rp-offset,#replayPlayer .rp-span{min-width:54px}'+
 '@media(max-width:650px){#replayPlayer .rp-summary b{display:none}#replayPlayer .rp-legend{font-size:10px}#replayPlayer .rp-track{gap:3px}}';
 const video=dialog.querySelector('video');
 const fmt=ms=>{const n=Math.floor(Math.max(0,ms)/1000),pad=n=>String(n).padStart(2,'0');return (n>=3600?Math.floor(n/3600)+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)};
 const clock=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'});
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 let session=null;
 function note(msg){q('note').textContent=msg}
 function segment(s,t){return s.parts.findLast(p=>p.start<=t&&p.end>t)}
 function covered(s,t){return t&&(!!segment(s,t)||(s.active&&t>=s.recent&&t<=s.last))}
 function intervals(s){
  if(s.cue)return [[s.first,s.last]];
  const out=s.parts.map(p=>[p.start,p.end]);
  if(s.active&&s.recent&&s.recent<=s.last){
   const last=out.at(-1);
   if(last&&last[1]>=s.recent)last[1]=s.last;
   else out.push([s.recent,s.last]);
  }
  return out;
 }
 function markers(s){
   const sig=JSON.stringify([s.goals,s.goals.map(g=>!!covered(s,g.time))]);
   if(s.sig===sig)return;
   s.sig=sig;q('marks').replaceChildren();q('list').replaceChildren();
   q('goals').textContent='◆ '+s.goals.length+(s.nfl?(s.goals.length===1?' TD':' TDs'):(s.goals.length===1?' goal':' goals'));
   q('goals').disabled=!s.goals.length;
   for(const g of s.goals){
     const ok=covered(s,g.time);
     const period=s.nfl?(g.period>4?'OT':'Q'+g.period):g.period>3?(g.period===4?'OT':(g.period-3)+'OT'):'P'+g.period;
     const title=(g.pending?'Pending':period+' '+g.gameClock)+' · '+g.team+' · '+g.scorer+' · '+g.score;
     const detail=!g.time?'Time unavailable':!ok?'No footage':(g.source==='screen'?'':'≈ ')+clock.format(g.time);
     const select=()=>{
       list(false);
       if(!ok){q('legend').textContent=title+' · '+detail;return}
       const p=segment(s,g.time);
       seek(s,Math.max(p?.start||s.recent,g.time-30000),false);
       q('legend').textContent=title+' · '+detail;
     };
     const row=document.createElement('button');row.textContent=title;
     const d=document.createElement('span');d.textContent=detail;row.append(d);row.onclick=select;q('list').append(row);
     if(!g.time)continue;
     const m=document.createElement('button');m.className='rp-marker'+(ok?'':' missing');
     m.title=title+' · '+detail;m.setAttribute('aria-label',m.title);m.dataset.time=g.time;
     m.onclick=select;
     m.onmouseenter=m.onfocus=()=>q('legend').textContent=m.title;
     m.onmouseleave=()=>legend(s);
     q('marks').append(m);
   }
   legend(s);
 }
 function legend(s){
  if(s.cue){q('legend').textContent=s.goals[0]?.scorer+' · '+s.goals[0]?.team;return}
  const gap=s.first+1500<(s.parts[0]?.start??s.recent)||intervals(s).length>1;
  q('legend').textContent=!s.checked?'Checking scores…':(gap?'Striped areas have no footage. ':'')+(s.goals.length?'Select a marker for up to 30 seconds of lead-in.':'');
 }
 function list(open){q('list').hidden=!open;q('goals').setAttribute('aria-expanded',String(open))}
 function controls(s){
  if(s!==session||!s.last)return;
  const span=Math.max(s.last-s.first,1),pos=s.dragging?s.preview:s.position;
  const pct=t=>Math.min(100,Math.max(0,(t-s.first)*100/span))+'%';
  if(!s.dragging){
   slider.max=String(span);slider.value=String(Math.max(0,pos-s.first));
  }
  slider.setAttribute('aria-valuetext',fmt(pos-s.first)+' of '+fmt(span));
  q('span').textContent=fmt(pos-s.first);
  q('offset').textContent=fmt(span);
  const rows=intervals(s);
  while(q('bed').children.length>rows.length)q('bed').lastChild.remove();
  rows.forEach(([a,b],i)=>{
   const n=q('bed').children[i]||q('bed').appendChild(document.createElement('i'));
   n.style.left=pct(a);n.style.right=(100-parseFloat(pct(b)))+'%';
   n.style.setProperty('--unplayed',Math.max(0,Math.min(100,(b-pos)*100/Math.max(1,b-a)))+'%');
  });
  markers(s);
  for(const m of q('marks').children)m.style.left=pct(+m.dataset.time);
  q('action').textContent=s.paused?'▶ Play':'Ⅱ Pause';
  q('flag').textContent=s.dragging?'SEEK':s.paused?'PAUSED':s.live?(s.delayed?'DELAYED':'LIVE'):'REPLAY';
  q('flag').classList.toggle('on',s.live&&!s.delayed&&!s.paused);
  q('live').hidden=!s.active;q('live').disabled=s.live;
  q('next').disabled=s.live;
  q('time').textContent=clock.format(pos)+(s.active&&!s.live?'  ·  −'+fmt(s.last-pos):'');
  q('hint').textContent=s.active?'Home for start · End for live':'Space to pause · ← → skip 10 s';
 }
 function stopMedia(s){
   s.seq++;s.request?.abort();clearTimeout(s.timer);
   video.onended=video.onwaiting=video.onplaying=video.onloadeddata=video.onerror=null;
   video.pause();video.hidden=true;canvas.hidden=true;
   if(s.url){video.removeAttribute('src');video.load();URL.revokeObjectURL(s.url);s.url=null}
 }
 function once(target,type,signal){
  return new Promise((resolve,reject)=>{
   const remove=()=>{target.removeEventListener(type,done);target.removeEventListener('error',fail);signal.removeEventListener('abort',fail)};
   function done(){remove();resolve()}
   function fail(){remove();reject(Error('Media operation interrupted'))}
   if(signal.aborted)return fail();
   signal.addEventListener('abort',fail);target.addEventListener(type,done);target.addEventListener('error',fail);
  });
 }
 async function bytes(p,a,b,signal){
  const r=await fetch('/videos/'+p.file,{headers:{Range:'bytes='+a+'-'+(b-1)},signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])});
  if(r.status!==206)throw Error('Recording unavailable');
  const body=await r.arrayBuffer();if(body.byteLength!==b-a)throw Error('Short recording range');return body;
 }
 async function archive(s,p,time){
  const seq=s.seq,signal=s.request.signal;
  const valid=()=>session===s&&s.seq===seq;
  const k=Math.max(0,Math.min(p.offsets.length-2,Math.floor((time-p.start)/2000)));
  const base=p.start+2000*k;
  s.mode='file';s.base=base;
  note('Loading recorded video…');
  const ms=new MediaSource();
  const opened=once(ms,'sourceopen',signal);
  video.src=s.url=URL.createObjectURL(ms);video.muted=true;
  await opened;
  if(!valid())return;
  const sb=ms.addSourceBuffer('video/mp4; codecs="'+p.codec+'"');
  sb.timestampOffset=-k*2;
  if(s.cue)sb.appendWindowEnd=(s.last-base)/1000;
  const append=async b=>{if(!valid())return;const end=once(sb,'updateend',signal);sb.appendBuffer(b);await end};
  const init=await bytes(p,0,p.offsets[0],signal);await append(init);
  if(!valid())return;
  let cursor=k;
  video.onwaiting=()=>{if(valid())note('Buffering…')};
  video.onplaying=()=>{if(valid())note('')};
  video.onerror=()=>{if(valid())note('Playback interrupted. Seek to retry.')};
  video.onended=()=>{
    if(!valid())return;
    const next=s.parts.find(x=>x.start>=p.end-50&&x.file!==p.file);
    if(s.cue){s.paused=true;s.position=s.last;controls(s);note('End of clip')}
    else if(next)seek(s,next.start,false);
    else if(s.active)seek(s,p.end,false);
    else{s.paused=true;s.position=s.last;controls(s);note(s.cue?'End of clip':'End of recording')}
  };
  const until=s.cue?Math.min(p.offsets.length-1,Math.ceil((s.last-p.start)/2000)):p.offsets.length-1;
  while(valid()&&cursor<until){
   if(cursor>k&&(cursor-k)*2-video.currentTime>14){await wait(400);continue}
   if(video.currentTime>65&&sb.buffered.length&&sb.buffered.start(0)<video.currentTime-55){
     const done=once(sb,'updateend',signal);sb.remove(0,video.currentTime-30);await done;
   }
   const to=Math.min(cursor+(cursor===k?1:3),until);
   const data=await bytes(p,p.offsets[cursor],p.offsets[to],signal);
   if(!valid())return;
   await append(data);
   if(!valid())return;
   if(cursor===k){
     video.hidden=false;
     const local=Math.max(0,Math.min((time-base)/1000,(p.end-base)/1000-.05));
     video.currentTime=local;
     s.ready=true;note('');
     if(!s.paused&&!s.dragging)video.play().catch(()=>{if(valid())s.paused=true});
   }
   cursor=to;
  }
  if(valid()&&ms.readyState==='open')ms.endOfStream();
 }

 async function frames(s,seq){
  if(session!==s||seq!==s.seq)return;
  try{
    const r=await fetch('/replay/'+s.key+'/'+(s.live?'now':Math.round(s.position)),{signal:s.request.signal});
    if(!r.ok)throw Error('No fresh frame');
    if(seq!==s.seq)return;
    const n=k=>Number(r.headers.get('x-'+k));
    const t=n('time'),split=n('left-size');
    s.recent=n('first');s.delayed=n('age')>9000;
    if(s.active)s.last=Math.max(s.last,n('last'));
    if(s.live)s.position=s.last;
    if(!s.live&&s.position+1200<s.recent&&segment(s,s.position)){
      await r.body.cancel();seek(s,s.position,s.paused,true);return;
    }
    if(t!==s.stamp||canvas.hidden){
     const b=await r.blob(),imgs=await Promise.all([b.slice(0,split),b.slice(split)].map(blob=>createImageBitmap(blob)));
     try{
      if(seq!==s.seq)return;
      ctx.drawImage(imgs[0],0,0);ctx.drawImage(imgs[1],864,0);
      s.stamp=t;canvas.hidden=false;s.ready=true;
     }finally{imgs.forEach(i=>i.close())}
    }else await r.body.cancel();
    note(s.delayed&&s.active?'Waiting for a fresh frame…':'');
  }catch{if(seq===s.seq)note('Waiting for the game feed…')}
  if(seq===s.seq&&!s.paused)s.timer=setTimeout(()=>frames(s,seq),310);
 }
 function seek(s,time,paused=false,forceFile=false){
  if(session!==s||!s.last)return;
  stopMedia(s);list(false);s.ready=false;
  let target=Math.max(s.first,Math.min(s.last-(s.cue?100:0),time));
  s.live=s.active&&target>=s.last-100&&!paused;
  let p=segment(s,target);
  if(!p&&!(s.active&&target>=s.recent)){
    const next=s.parts.find(x=>x.start>target);
    if(s.active&&s.recent&&(!next||s.recent<=next.start)){
     target=Math.min(s.recent,s.last);s.live=target>=s.last-100&&!paused;
    }else if(next){p=next;target=p.start}
    else if(s.active){target=s.last;s.live=!paused}
    else if(s.parts.length){p=s.parts.at(-1);target=p.end-100}
  }
  s.position=target;s.paused=paused;s.request=new AbortController();
  const seq=s.seq;
  if(s.active&&!forceFile&&(s.live||target>=s.recent&&s.last-target<20000||!p)){
    s.mode='frames';s.tick=performance.now();frames(s,seq);
  }else if(p){
    archive(s,p,target).catch(e=>{
     if(s.seq===seq){
       s.paused=true;note('Unable to play this section. Seek to retry.');
       console.warn('Replay failed',e.message)
     }
    });
  }else note('No footage for this time.');
  controls(s);
 }
 function togglePlay(){
  const s=session;if(!s?.last)return;
  if(s.paused){
    if(s.mode==='file'&&s.ready&&!video.ended&&!video.error){
     s.paused=false;video.play().catch(()=>{s.paused=true});
    }else seek(s,s.position>=s.last-100&&!s.active?s.parts[0]?.start:s.position,false);
  }else{
   s.paused=true;s.live=false;
   if(s.mode==='file')video.pause();
   if(s.mode==='frames')clearTimeout(s.timer);
  }
  controls(s);
 }
 function tick(s){
  if(s!==session||!s.last)return;
  const now=performance.now();
  if(!s.dragging&&!s.paused&&s.ready){
   if(s.mode==='file')s.position=s.base+video.currentTime*1000;
   else if(!s.live){
    s.position=Math.min(s.last,s.position+now-s.tick);
    if(s.active&&s.position>=s.last)s.live=true;
   }
  }
  s.tick=now;
  controls(s);
 }
 async function timeline(s){
  if(session!==s)return;
  try{
    const r=await fetch('/timeline/'+s.id,{signal:AbortSignal.timeout(16000)});
    if(!r.ok)throw Error('Timeline unavailable');
    const t=await r.json();
    if(session!==s)return;
    const wasActive=s.active;
    const init=!s.loaded;
    s.nfl=t.sport==='NFL';if(s.cue&&s.nfl)dialog.querySelector('.rp-summary b').textContent='Touchdown clip';
    s.key=t.key;s.active=t.active;s.parts=t.segments;s.goals=t.goals;s.checked=t.checked;s.final=t.final;
    s.last=t.last||s.last;
    if(!s.last)throw Error('Waiting for footage');
    s.first=Math.min(t.puck||Infinity,s.parts[0]?.start||Infinity,t.started||s.last,...s.goals.filter(g=>g.time).map(g=>g.time));
    if(s.cue){
      const g=s.goals.find(g=>g.time===s.cue);
      const p=s.parts.find(p=>p.clip&&p.hits?.some(h=>h.time===s.cue))||segment(s,s.cue);
      if(!p||!g){note('Clip unavailable. Reopen Replays for the latest goals.');return}
      s.parts=[p];s.goals=[g];s.active=false;s.final=true;
      s.first=Math.max(p.start,s.cue-30000);s.last=Math.min(p.end,s.cue+30000);
    }
    if(s.active){
     const h=await fetch('/replay/'+s.key+'/window').catch(()=>null);
     if(session!==s)return;
     s.recent=h?.ok?Number(h.headers.get('x-first')):s.last;
    }else s.recent=Infinity;
    s.loaded=true;
    if(init){
      q('match').textContent=t.label;
      const selected=s.parts.find(p=>p.file===s.id);
      const cue=s.cue&&segment(s,s.cue);
      seek(s,cue?s.first:selected?.start||(s.active?s.last:s.parts[0]?.start||s.first));
    }else if(!s.active&&wasActive&&s.mode==='frames'&&s.parts.length){
      seek(s,Math.min(s.last-150,s.position),s.paused||s.live);
    }
    controls(s);
  }catch{
   if(session===s&&!s.loaded)note('Loading the game timeline…');
  }
  if(session===s&&(s.active||!s.loaded||!s.checked||!s.final||s.goals.some(g=>!g.time)))s.poll=setTimeout(()=>timeline(s),5000);
 }
 function close(){
  const s=session;if(!s)return;
  session=null;clearTimeout(s.poll);clearInterval(s.update);stopMedia(s);dialog.close();
  if(s.entered&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
  ctx.clearRect(0,0,canvas.width,canvas.height);
  s.previous?.focus({preventScroll:true});
 }
 function open(id,label,cue){
  if(session||!/^(\d+|[\w.-]+\.mp4)$/.test(id))return;
  const s=session={id,cue,seq:0,live:false,paused:false,first:0,last:0,position:0,parts:[],goals:[],previous:document.activeElement};
  dialog.querySelector('.rp-summary b').textContent=cue?'Goal clip':'Game timeline';
  list(false);q('marks').replaceChildren();q('bed').replaceChildren();q('match').textContent=label;
  q('flag').textContent='';q('time').textContent='';q('legend').textContent='';q('goals').textContent='Scores';
  q('action').textContent='Ⅱ Pause';q('span').textContent='00:00';q('offset').textContent='00:00';slider.value='0';
  canvas.hidden=true;video.hidden=true;note('Loading the game timeline…');
  dialog.showModal();q('action').focus();
  if(window.parent===window&&!document.fullscreenElement&&document.fullscreenEnabled){
    s.entered=true;document.documentElement.requestFullscreen().catch(()=>{s.entered=false});
  }
  s.update=setInterval(()=>tick(s),180);timeline(s);
 }
 q('goals').onclick=()=>list(q('list').hidden);
 q('back').onclick=close;
 q('action').onclick=canvas.onclick=video.onclick=togglePlay;
 q('start').onclick=()=>seek(session,session.first);
 q('live').onclick=()=>seek(session,session.last);
 function skip(ms){const s=session;seek(s,s.position+ms,s.paused)}
 q('prev').onclick=()=>skip(-10000);q('next').onclick=()=>skip(10000);
 slider.onpointerdown=()=>{const s=session;s.dragging=true;s.preview=s.position;s.wasPaused=s.paused;s.baseTime=s.first;video.pause()};
 slider.oninput=()=>{
  const s=session;
  if(s.dragging){s.preview=s.baseTime+Number(slider.value);controls(s)}
  else seek(s,s.first+Number(slider.value),s.paused);
 };
 function release(){
  const s=session;if(!s?.dragging)return;
  s.dragging=false;seek(s,s.preview,s.wasPaused);
 }
 slider.onchange=slider.onpointercancel=slider.onlostpointercapture=release;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 document.addEventListener('fullscreenchange',()=>{if(session?.entered&&!document.fullscreenElement)close()});
 document.addEventListener('keydown',e=>{
  if(!session)return;
  e.stopImmediatePropagation();
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  switch(e.key){
   case 'Escape':close();break;
   case ' ':if(!e.repeat)togglePlay();break;
   case 'ArrowLeft':skip(-10000);break;
   case 'ArrowRight':skip(10000);break;
   case 'Home':seek(session,session.first);break;
   case 'End':seek(session,session.last);break;
   default:return;
  }
  e.preventDefault();
 },true);
 window.RinkReplay={open,get active(){return !!session}};
})();

// A live website observation only. The link opens the game, never an order.
(() => {
 const css=document.createElement('style');
 css.textContent=`
 .goalReviews{position:fixed;z-index:45;right:14px;top:64px;display:grid;gap:9px;width:min(355px,calc(100vw - 28px));max-height:72vh;overflow:auto;text-align:left;font:14px/1.4 "Segoe UI",system-ui,sans-serif}
 .goalReviews article{padding:14px;background:#0c1d29;border:1px solid #387561;border-left:4px solid #67e3bd;color:#edf7ff;border-radius:12px;box-shadow:0 8px 28px #0006}
 .goalReviews small{display:block;color:#77ebc5;font-size:12px;letter-spacing:.3px}
 .goalReviews strong{display:block;font-size:17px;margin:5px 0}
 .goalReviews p{margin:3px 0 10px;color:#c3d6e6;font-size:13px}
 .goalReviews a{display:block;border:0;text-align:center;background:#7cebc7;padding:8px 12px;border-radius:7px;color:#082821;font-weight:700;text-decoration:none}
 .goalReviews a:hover{background:#bdffe6}
 .goalReviews button{float:right;padding:0 5px;border:none;background:transparent;color:#e1eaf4;font-size:19px;cursor:pointer}
 #reviewInfo{color:#85d9c0;margin:0 0 6px}
 `;
 document.head.append(css);
 const dialog=document.getElementById('replayPlayer'),box=document.createElement('div');
 box.className='goalReviews';box.setAttribute('aria-live','polite');
 function mount(){(dialog.open?dialog:document.body).append(box)}
 mount();new MutationObserver(mount).observe(dialog,{attributes:true,attributeFilter:['open']});
 const cards=new Map(),dismissed=new Set();
 function remove(id){
  const card=cards.get(id);
  if(card){clearTimeout(card.timer);card.node.remove();cards.delete(id)}
 }
 function create(id,g,r){
  const node=document.createElement('article');
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;node.append(el);return el};
  const close=add('button','×');close.setAttribute('aria-label','Dismiss goal alert');
  close.onclick=()=>{dismissed.add(id);remove(id)};
  add('small','NHL GOAL  ·  '+g.label+'  '+r.score);
  add('strong',r.player+' ('+r.team+')  ·  1+ goal');
  const price=add('div','');
  add('p','Price may have moved. Check a limit below 50¢ and a total of $1 or less including fees.');
  const a=add('a','Review on Kalshi ↗');
  a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';
  const card={node,price};
  a.onclick=e=>{if(performance.now()>=card.until){e.preventDefault();remove(id)}};
  box.append(node);cards.set(id,card);return card;
 }
 window.showGoalReviews=(state,elapsed=0)=>{
  const keep=new Set();
  for(const g of state?.games||[]){
   const r=g.review;
   if(!r||state.paused||g.sport!=='NHL'||g.state!=='recording'||!(r.cents>0&&r.cents<50)||
      !/^https:\/\/kalshi\.com\/markets\/kxnhlgoal\/nhl-goalscorer\/kxnhlgoal-[a-z0-9]+$/.test(r.url))continue;
   const id=[g.key,r.score,r.player].join('/');
   const ms=Math.min(3500,r.expires-state.now)-elapsed;
   if(!(ms>0)||dismissed.has(id))continue;
   keep.add(id);
   const card=cards.get(id)||create(id,g,r);
   if(card.cents!==r.cents){
    card.price.textContent='Website shows YES '+r.cents+'¢';
    card.cents=r.cents;
   }
   card.until=performance.now()+ms;
   clearTimeout(card.timer);card.timer=setTimeout(()=>remove(id),ms);
  }
  for(const id of cards.keys())if(!keep.has(id))remove(id);
 };
})();
~~~~~

## execution-guard.cjs

~~~~~javascript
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
~~~~~

## execution-guard-test.cjs

~~~~~javascript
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
~~~~~

## goal-review-test.cjs

~~~~~javascript
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const {chrome}=require('./capture.cjs');
const {confirm,review,match,sample,visibleRows}=require('./goal-review.cjs');
const now=Date.now();
const url='https://kalshi.com/markets/kxnhlgoal/nhl-goalscorer/kxnhlgoal-26dec12pittb';
const hit={team:'TBL',time:now-800,score:'1–1'};
const job={key:'2026020516',label:'PIT @ TBL',teams:['PIT','TBL'],started:now-30000,
 state:'recording',last:now,score:[1,1],hits:[hit],urls:['',url]};
const g={playerId:2,teamAbbrev:'TBL',firstName:{default:'Jeffrey'},lastName:{default:'Viel'},awayScore:1,homeScore:1};
const game={gameState:'LIVE',id:2026020516,awayTeam:{abbrev:'PIT',score:1},homeTeam:{abbrev:'TBL',score:1},
 goals:[{playerId:1,awayScore:1,homeScore:0,teamAbbrev:'PIT'},g]};
for(const changes of [{shootout:true},{hits:[]},{score:[1,0]},{sport:'NFL'},{stop:true},{urls:['','https://example.com']}]){
 assert.equal(confirm({...job,...changes},game,now),null);
}
for(const changes of [{gameState:'FINAL'},{id:52},{goals:[g,g]},{goals:[g]},
 {goals:[game.goals[0],{...g,teamAbbrev:'PIT'}]},{periodDescriptor:{periodType:'SO'}}]){
 assert.equal(confirm(job,{...game,...changes},now),null);
}
job.confirmedGoal=confirm(job,game,now);
assert.equal(job.confirmedGoal.player,'Jeffrey Viel');
assert.equal(match([{name:'J. Viel',cents:5}],'Jeffrey Viel'),null);
assert.equal(match([{name:'John Doe',cents:5},{name:'John Doe',cents:7}],'John Doe'),null);
assert.equal(match([{name:'José Doe',cents:49.5}],'Jose Doe'),49.5);
assert.equal(confirm(job,game,now+31000),null);
(async()=>{
 const b=await chromium.launch({executablePath:chrome,chromiumSandbox:true});
 try{
  const p=await b.newPage({viewport:{width:390,height:800}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);
  for(const [line,price,disabled,want] of [['1','49¢','',49],['1','50¢','',null],['1','5¢','disabled',null],
     ['2','7¢','',null],['1','—','',null],['1','95¢','',null],['1','6¢','',6]]){
   await p.setContent('<div data-goals><h2>Goalscorer</h2><div class="list-item-hover">Jeffrey Viel: <span>'+line+'+</span><div>13%</div><button '+disabled+'>Yes <span>'+price+'</span></button><button>No 98¢</button></div></div>');
   assert.equal(match(await p.evaluate(visibleRows),'Jeffrey Viel'),want);
   sample(job,p,now);
   while(job.readingPrice)await new Promise(resolve=>setTimeout(resolve,10));
   assert.equal(review(job,now)?.cents??null,want);
  }
  const r=review(job,now);
  assert.equal(review(job,now+3600),null);
  assert.equal(review({...job,score:[1,0]},now),null);
  assert.equal(review({...job,confirmedGoal:null},now),null);
  console.log('Passed scorer, team, game, first goal, reversal, stale quote, website threshold and disabled row checks.');
  const state={now,checked:now,goalReview:true,limit:2,total:1,free:7e9,games:[{key:job.key,sport:'NHL',label:job.label,live:true,state:'recording',last:now,review:r}]};
  await p.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/status')return route.fulfill({json:state});
    if(path==='/api/clocks')return route.fulfill({json:{games:{},time:now}});
    const file={'/':'index.html','/multiview':'multiview.html','/player.js':'player.js'}[path];
    if(file)return route.fulfill({path:__dirname+'/'+file});
    return route.fulfill({status:404});
  });
  for(const page of ['/','/multiview']){
   await p.goto('http://127.0.0.1:47925'+page);
   const a=p.locator('.goalReviews a');
   await a.waitFor();assert.equal(await a.getAttribute('href'),url);
   assert.match(await p.locator('.goalReviews').innerText(),/Jeffrey Viel.*[\s\S]*YES 6¢/);
   assert((await a.boundingBox()).width<390);
   await p.evaluate(()=>document.querySelector('dialog').showModal());
   await p.locator('dialog .goalReviews a').waitFor();
   await p.locator('.goalReviews button').click();assert.equal(await a.count(),0);
   await p.evaluate(s=>window.showGoalReviews(s),state);assert.equal(await a.count(),0);
   await p.evaluate(s=>{s.games[0].review.player='New Player';window.showGoalReviews(s)},state);
   assert.equal(await a.count(),1);
   await p.evaluate(()=>window.showGoalReviews(null));assert.equal(await a.count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log('Dashboard, multiview, player alert, link, dismissal, disconnect passed using local fixtures.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
~~~~~

## score-test.cjs

~~~~~javascript
const assert=require('node:assert/strict'),f=require('./football.cjs');
const us=[{id:'12',team:{abbreviation:'KC'}},{id:'4',team:{abbreviation:'CIN'}}];
const games=Array.from({length:12},(_,i)=>({label:'game-'+i,key:String(i),urls:['a','b'],state:'LIVE',sport:'NFL',tier:0,pct:i/12}));
const choose=(arr,n=2,jobs=new Map())=>f.choose(arr,jobs,new Map(),n).map(g=>g.label);
const state=(txt,who=12)=>f.field({possession:who,possessionText:txt},us);
assert.equal(state('KC 1').tier,0);assert.equal(state('CIN 50').tier,0);
assert.equal(state('CIN 49').tier,1);assert.equal(state('CIN 21').tier,1);
assert.equal(state('CIN 20').tier,2);assert.equal(state('KC 3',4).tier,2);
assert.equal(state('CIN 13',4).tier,0);
assert.equal(f.field({possession:'4',isRedZone:true},us).tier,2);
assert.equal(f.field({possession:'4',lastPlay:{end:{team:{id:'4'},yardsToEndzone:27}}},us).tier,1);
const red={...games[1],...state('CIN 19')},mid={...games[2],...state('CIN 47')},best=games[10],nhl={state:'LIVE',key:'202611',urls:['x','y'],label:'PIT @ TBL',intermission:false};
const active=new Map([[best.key,{}],[nhl.key,{}]]);
assert.deepEqual(choose([best,red,mid,nhl],2,active),[red.label,mid.label]);
active.get(best.key).keepUntil=Date.now()+30000;
assert.deepEqual(choose([best,red,mid,nhl],2,active),[best.label,red.label]);
assert.deepEqual(choose([{...red,intermission:true},mid,nhl]),[mid.label,nhl.label]);
assert.deepEqual(choose([{...red,urls:[null,null]},nhl],1),[nhl.label]);
for(const i of [1,2,3,4,5,9])assert.equal(f.change([0,3],[i,3],0,true),null);
for(const i of [6,7,8])assert.equal(f.change([0,3],[i,3],0,true),'6–3');
assert.equal(f.change([0,3],[1,3],0,false),'1–3');

assert.equal(choose(games,1)[0],games[11].label);
console.log('Priority and scoring checks passed.');
~~~~~

## clipintegration.cjs

~~~~~javascript
const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const {clips}=require('./clips.cjs'),{writer}=require('./capture.cjs'),{create}=require('./archive.cjs');
const base=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'record-check-')),dir=path.join(base,'videos');fs.mkdirSync(dir);
const {execFileSync}=require('node:child_process');
const {encoder}=require('./capture.cjs');
const sample=color=>execFileSync(encoder,['-v','error','-f','lavfi','-i','color=c='+color+':s=864x1152','-frames:v','1','-c:v','mjpeg','-f','image2pipe','pipe:1']);
const pair=Buffer.concat([sample('black'),sample('white')]);
const start=Date.now()-90000, key='111',jobs=new Map(),job={key,label:'EDM @ OTT',start:new Date(start).toISOString(),started:start,state:'recording',hits:[]};
const goal={time:start+41000,team:'EDM',score:'1–0'};
global.fetch=async url=>({ok:true,json:async()=>url.includes('nhle.com')?{games:[{id:111,gameState:'LIVE',awayTeam:{score:1},homeTeam:{score:0},goals:[{period:1,teamAbbrev:'EDM',name:{default:'Test'},timeInPeriod:'02:04',awayScore:1,homeScore:0}]}]}:{events:[]}});
const db=create(dir,jobs);jobs.set(key,job);db.track(job);
const clip=clips(job,dir,writer);
(async()=>{
for(let i=0;i<88;i++){
 const t=job.last=start+i*1000;clip.frame(t,pair);
 if(i===35)clip.goal({...goal,time:t,fallback:true});
 if(i===41){job.hits.push(goal);clip.goal(goal)}
}
await clip.finish();const list=db.library();assert.equal(list.length,1);const row=list[0];assert.equal(row.files.length,1);assert.equal(row.goals[0].available,true);assert.equal(row.files[0].clip,true);assert.equal(row.files[0].start,goal.time-30000);assert.equal(row.files[0].end,goal.time+30000);
assert.equal(row.goals[0].time,goal.time);jobs.clear();
const reboot=create(dir,jobs);
assert.equal(reboot.library()[0].goals[0].time,goal.time);
assert.equal(reboot.timeline(key).segments.length,1);
console.log('Passed full clip write, live library entry, screen overrides feed timing and stored clip survives restart.');
})()
~~~~~

## testclips.cjs

~~~~~javascript
const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const {clips}=require('./clips.cjs'),{writer}=require('./capture.cjs'),{inspect}=require('./archive.cjs');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'clips-test-')),start=Date.now()-120000;
const {execFileSync}=require('node:child_process');
const {encoder}=require('./capture.cjs');
const sample=color=>execFileSync(encoder,['-v','error','-f','lavfi','-i','color=c='+color+':s=864x1152','-frames:v','1','-c:v','mjpeg','-f','image2pipe','pipe:1']);
const pair=Buffer.concat([sample('black'),sample('white')]);
const saved=[],job={label:'EDM @ OTT',started:start,onClip:f=>saved.push(f)};
const clip=clips(job,dir,writer);
(async()=>{
for(let i=0;i<110;i++){
 const t=start+i*1000;
 clip.frame(t,pair);
 if(i===40||i===46)clip.goal({time:t,team:'EDM',score:i===40?'1–0':'2–0'});
 if(i===50)clip.goal({time:t,score:'2–1',team:'OTT'});
 if(i===55)clip.reverse('2–1');
 if(i===65)assert(!fs.readdirSync(dir).length);
}
await clip.finish();
assert.equal(saved.length,2,job.clipError);
for(const p of saved){const r=inspect(path.join(dir,p.file),p.file);assert.equal(r.duration,60000);assert.equal(p.hits[0].time-p.start,30000);console.log(p.file,r.duration,r.codec)}
console.log('Clip timing, overlapping goals, no idle files and reversal passed')
})()
~~~~~

## verify-evidence.cjs

~~~~~javascript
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
~~~~~

## exchange-windows.json

~~~~~json
[
{"game":"2026020519","matchup":"VGK @ TOR","score":"0–1","scorer":"Colton Sissons","contract":"KXNHLGOAL-26DEC12VGKTOR-TORCSISSONS15-1","displayedYesCents":11,"estimatedScoreUTC":"2026-12-13T01:13:02.824Z","markerUTC":"2026-12-13T01:13:08.948Z","fps":1,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12VGKTOR-TORCSISSONS15-1&min_ts=1797124202&max_ts=1797124443&limit=1000","trades":[["2026-12-13T01:13:32.524948Z","yes","0.9900","16.00",false],["2026-12-13T01:13:32.524948Z","yes","0.9900","8.00",false],["2026-12-13T01:13:32.524948Z","yes","0.9900","1.00",false],["2026-12-13T01:13:32.524948Z","yes","0.9900","37.00",false],["2026-12-13T01:13:32.524948Z","yes","0.9900","49.00",false],["2026-12-13T01:13:32.524948Z","yes","0.9900","0.01",false],["2026-12-13T01:13:01.337441Z","yes","0.9900","1.00",false],["2026-12-13T01:13:01.208632Z","yes","0.9500","1.00",false],["2026-12-13T01:13:01.208632Z","yes","0.9500","2.00",false],["2026-12-13T01:13:01.208632Z","yes","0.9700","1.00",false],["2026-12-13T01:13:01.208632Z","yes","0.9600","1.00",false],["2026-12-13T01:12:42.253745Z","yes","0.9200","1.00",false],["2026-12-13T01:12:36.323013Z","yes","0.7500","5.00",false],["2026-12-13T01:12:36.164846Z","no","0.0900","0.01",false],["2026-12-13T01:12:29.681332Z","yes","0.9100","1.00",false],["2026-12-13T01:12:29.411793Z","yes","0.8900","1.00",false],["2026-12-13T01:12:29.411793Z","yes","0.8300","1.00",false],["2026-12-13T01:12:29.411793Z","yes","0.8700","1.00",false],["2026-12-13T01:12:29.411793Z","yes","0.8600","1.00",false],["2026-12-13T01:12:29.410221Z","yes","0.8000","1.00",false],["2026-12-13T01:12:29.410221Z","yes","0.7800","1.00",false],["2026-12-13T01:12:29.384418Z","yes","0.7400","1.00",false]]},
{"game":"2026020519","matchup":"VGK @ TOR","score":"0–2","scorer":"William Nylander","contract":"KXNHLGOAL-26DEC12VGKTOR-TORWNYLANDER88-1","displayedYesCents":92,"estimatedScoreUTC":"2026-12-13T01:20:43.824Z","markerUTC":"2026-12-13T01:20:45.874Z","fps":1,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12VGKTOR-TORWNYLANDER88-1&min_ts=1797124663&max_ts=1797124904&limit=1000","trades":[["2026-12-13T01:20:48.992833Z","no","0.9900","1.99",false],["2026-12-13T01:20:48.992564Z","no","0.9900","36.00",false],["2026-12-13T01:20:48.991072Z","yes","0.9900","37.00",false],["2026-12-13T01:20:48.991072Z","yes","0.9900","1.00",false],["2026-12-13T01:20:48.991072Z","yes","0.9900","58.00",false],["2026-12-13T01:20:48.991072Z","yes","0.9900","16.00",false],["2026-12-13T01:20:48.991072Z","yes","0.9900","0.01",false],["2026-12-13T01:20:48.991072Z","yes","0.9900","50.00",false],["2026-12-13T01:20:41.118146Z","yes","0.9800","16.00",false],["2026-12-13T01:20:41.118146Z","yes","0.9800","13.00",false],["2026-12-13T01:20:41.118146Z","yes","0.9700","1.00",false],["2026-12-13T01:20:40.70533Z","yes","0.9600","1.00",false],["2026-12-13T01:20:24.261543Z","yes","0.9400","11.00",false],["2026-12-13T01:20:24.261543Z","yes","0.9500","2.00",false],["2026-12-13T01:20:24.261543Z","yes","0.9200","1.00",false],["2026-12-13T01:20:06.242614Z","yes","0.9100","1.00",false],["2026-12-13T01:20:06.204504Z","yes","0.8900","0.57",false],["2026-12-13T01:20:06.137922Z","yes","0.8800","5.00",false],["2026-12-13T01:20:06.137922Z","yes","0.8800","166.00",false],["2026-12-13T01:20:06.137922Z","yes","0.8700","56.57",false],["2026-12-13T01:20:06.137922Z","yes","0.8200","5.00",false],["2026-12-13T01:20:06.137922Z","yes","0.8900","0.43",false],["2026-12-13T01:20:06.137922Z","yes","0.8300","1.00",false],["2026-12-13T01:20:06.137922Z","yes","0.8700","1.00",false],["2026-12-13T01:20:06.137922Z","yes","0.8600","1.00",false],["2026-12-13T01:20:06.131057Z","yes","0.7800","9.00",false],["2026-12-13T01:20:06.131057Z","yes","0.8000","1.00",false],["2026-12-13T01:20:06.131057Z","yes","0.7800","1.00",false],["2026-12-13T01:20:06.117848Z","yes","0.2700","200.00",false],["2026-12-13T01:20:06.117848Z","yes","0.2000","25.00",false],["2026-12-13T01:20:06.117848Z","yes","0.6000","9.00",false],["2026-12-13T01:20:06.117848Z","yes","0.7500","10.00",false],["2026-12-13T01:20:06.117848Z","yes","0.6700","7.00",false],["2026-12-13T01:20:06.117848Z","yes","0.2100","50.00",false],["2026-12-13T01:20:06.117848Z","yes","0.7400","1.00",false],["2026-12-13T01:20:06.117848Z","yes","0.5800","1.00",false]]},
{"game":"2026020519","matchup":"VGK @ TOR","score":"2–2","scorer":"Mark Stone","contract":"KXNHLGOAL-26DEC12VGKTOR-VGKMSTONE61-1","displayedYesCents":null,"estimatedScoreUTC":"2026-12-13T01:55:04.914Z","markerUTC":"2026-12-13T01:55:04.914Z","fps":1,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12VGKTOR-VGKMSTONE61-1&min_ts=1797126724&max_ts=1797126965&limit=1000","trades":[["2026-12-13T01:54:57.757561Z","no","0.9900","420.98",false],["2026-12-13T01:53:38.779336Z","no","0.9900","2.00",false],["2026-12-13T01:53:38.726302Z","no","0.9900","5.00",false],["2026-12-13T01:53:38.669015Z","no","0.9900","10.00",false],["2026-12-13T01:53:38.608402Z","no","0.9900","10.00",false],["2026-12-13T01:53:38.526437Z","no","0.9900","3.00",false],["2026-12-13T01:53:38.518389Z","no","0.9900","10.00",false],["2026-12-13T01:53:37.558701Z","yes","0.9900","20.97",false],["2026-12-13T01:53:37.558701Z","yes","0.9700","1.00",false],["2026-12-13T01:53:37.558701Z","yes","0.9800","16.00",false],["2026-12-13T01:53:37.558701Z","yes","0.9700","12.00",false],["2026-12-13T01:53:37.558701Z","yes","0.9900","11.00",false],["2026-12-13T01:53:09.990018Z","yes","0.9800","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9800","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9900","50.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9900","0.01",false],["2026-12-13T01:53:09.526352Z","yes","0.9100","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9700","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9500","2.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9600","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9200","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.8900","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.8900","1.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9000","11.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9700","66.00",false],["2026-12-13T01:53:09.526352Z","yes","0.9900","26.00",false],["2026-12-13T01:53:06.367428Z","yes","0.8600","1.00",false],["2026-12-13T01:53:06.367428Z","yes","0.8700","1.00",false],["2026-12-13T01:53:06.367428Z","yes","0.8300","1.00",false],["2026-12-13T01:53:06.367428Z","yes","0.8300","1.00",false],["2026-12-13T01:52:58.083008Z","yes","0.8000","1.00",false],["2026-12-13T01:52:58.083008Z","yes","0.7800","1.00",false],["2026-12-13T01:52:58.083008Z","yes","0.7700","0.10",false],["2026-12-13T01:52:58.083008Z","yes","0.7900","1.71",false],["2026-12-13T01:52:29.517492Z","yes","0.2100","50.00",false]]},
{"game":"2026020522","matchup":"UTA @ CHI","score":"0–1","scorer":"Teuvo Teravainen","contract":"KXNHLGOAL-26DEC12UTACHI-CHITTERAVAINEN86-1","displayedYesCents":17,"estimatedScoreUTC":"2026-12-13T00:18:02.148Z","markerUTC":"2026-12-13T00:18:05.737Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-CHITTERAVAINEN86-1&min_ts=1797120902&max_ts=1797121143&limit=1000","trades":[["2026-12-13T00:18:47.779256Z","yes","0.1800","35.00",false],["2026-12-13T00:18:47.779256Z","yes","0.1700","200.00",false],["2026-12-13T00:18:47.779256Z","yes","0.1900","215.00",false],["2026-12-13T00:18:47.779256Z","yes","0.1700","1000.00",false],["2026-12-13T00:18:14.34382Z","yes","0.8300","1.00",false],["2026-12-13T00:18:11.507094Z","yes","0.7700","2.61",false],["2026-12-13T00:18:11.507094Z","yes","0.8000","1.00",false],["2026-12-13T00:18:11.507094Z","yes","0.7800","1.00",false],["2026-12-13T00:18:11.507094Z","yes","0.7400","1.00",false],["2026-12-13T00:18:05.530394Z","yes","0.7000","3.00",false],["2026-12-13T00:18:05.530394Z","yes","0.5800","1.00",false]]},
{"game":"2026020522","matchup":"UTA @ CHI","score":"1–1","scorer":"Dmitri Simashev","contract":"KXNHLGOAL-26DEC12UTACHI-UTADSIMASHEV26-1","displayedYesCents":12,"estimatedScoreUTC":"2026-12-13T00:28:02.648Z","markerUTC":"2026-12-13T00:28:05.549Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTADSIMASHEV26-1&min_ts=1797121502&max_ts=1797121743&limit=1000","trades":[["2026-12-13T00:28:44.934617Z","yes","0.9700","1.00",false],["2026-12-13T00:28:44.934617Z","yes","0.9700","0.10",false],["2026-12-13T00:28:05.089679Z","yes","0.8900","0.10",false],["2026-12-13T00:28:05.089679Z","yes","0.9600","1.00",false],["2026-12-13T00:28:05.089679Z","yes","0.9500","2.00",false],["2026-12-13T00:28:05.089679Z","yes","0.9700","0.90",false],["2026-12-13T00:27:59.442161Z","yes","0.8900","0.90",false],["2026-12-13T00:27:59.442161Z","yes","0.8900","0.10",false],["2026-12-13T00:27:43.322346Z","yes","0.9200","1.00",false],["2026-12-13T00:27:36.483719Z","yes","0.9100","1.00",false],["2026-12-13T00:27:36.372891Z","yes","0.8800","9.00",false],["2026-12-13T00:27:36.372891Z","yes","0.8600","1.00",false],["2026-12-13T00:27:36.372891Z","yes","0.8300","1.00",false],["2026-12-13T00:27:36.372891Z","yes","0.8700","1.00",false],["2026-12-13T00:27:36.372891Z","yes","0.8900","1.00",false],["2026-12-13T00:27:36.372545Z","yes","0.7800","1.00",false],["2026-12-13T00:27:36.372545Z","yes","0.8000","1.00",false],["2026-12-13T00:27:36.334667Z","yes","0.5700","4.00",false],["2026-12-13T00:27:36.334667Z","yes","0.7000","3.00",false],["2026-12-13T00:27:36.334667Z","yes","0.7400","1.00",false],["2026-12-13T00:27:36.334667Z","yes","0.5800","1.00",false]]},
{"game":"2026020522","matchup":"UTA @ CHI","score":"2–1","scorer":"Lawson Crouse","contract":"KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1","displayedYesCents":17,"estimatedScoreUTC":"2026-12-13T00:41:56.148Z","markerUTC":"2026-12-13T00:42:05.854Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1&min_ts=1797122336&max_ts=1797122577&limit=1000","trades":[["2026-12-13T00:42:43.227209Z","yes","0.9900","2.00",false],["2026-12-13T00:42:35.024557Z","yes","0.9500","1.00",false],["2026-12-13T00:42:35.024557Z","yes","0.9800","10.00",false],["2026-12-13T00:42:35.024557Z","yes","0.9700","1.00",false],["2026-12-13T00:42:35.024557Z","yes","0.9500","2.00",false],["2026-12-13T00:42:35.024557Z","yes","0.9600","1.00",false],["2026-12-13T00:42:00.479412Z","yes","0.9200","1.00",false],["2026-12-13T00:41:46.965319Z","yes","0.9100","1.00",false],["2026-12-13T00:41:46.871037Z","yes","0.8800","6.00",false],["2026-12-13T00:41:46.871037Z","yes","0.8200","6.00",false],["2026-12-13T00:41:46.871037Z","yes","0.8600","1.00",false],["2026-12-13T00:41:46.871037Z","yes","0.8900","1.00",false],["2026-12-13T00:41:46.871037Z","yes","0.8700","1.00",false],["2026-12-13T00:41:46.871037Z","yes","0.8300","1.00",false],["2026-12-13T00:41:46.870452Z","yes","0.7500","5.00",false],["2026-12-13T00:41:46.870452Z","yes","0.6700","5.00",false],["2026-12-13T00:41:46.870452Z","yes","0.6000","10.00",false],["2026-12-13T00:41:46.870452Z","yes","0.5800","1.00",false],["2026-12-13T00:41:46.870452Z","yes","0.8000","1.00",false],["2026-12-13T00:41:46.870452Z","yes","0.7400","1.00",false],["2026-12-13T00:41:46.870452Z","yes","0.7800","1.00",false]]},
{"game":"2026020522","matchup":"UTA @ CHI","score":"3–1","scorer":"Lawson Crouse","contract":"KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1","displayedYesCents":null,"estimatedScoreUTC":"2026-12-13T01:18:44.648Z","markerUTC":"2026-12-13T01:18:46.437Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTALCROUSE67-1&min_ts=1797124544&max_ts=1797124785&limit=1000","trades":[]},
{"game":"2026020522","matchup":"UTA @ CHI","score":"4–1","scorer":"Kevin Stenlund","contract":"KXNHLGOAL-26DEC12UTACHI-UTAKSTENLUND82-1","displayedYesCents":8,"estimatedScoreUTC":"2026-12-13T01:20:56.148Z","markerUTC":"2026-12-13T01:21:09.121Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12UTACHI-UTAKSTENLUND82-1&min_ts=1797124676&max_ts=1797124917&limit=1000","trades":[["2026-12-13T01:21:43.664289Z","yes","0.9900","4.00",false],["2026-12-13T01:21:29.516889Z","yes","0.9700","2.79",false],["2026-12-13T01:21:29.516889Z","yes","0.9100","0.05",false],["2026-12-13T01:21:29.516889Z","yes","0.9500","2.00",false],["2026-12-13T01:21:29.516889Z","yes","0.9600","1.00",false],["2026-12-13T01:21:29.516889Z","yes","0.9700","1.00",false],["2026-12-13T01:21:00.069381Z","yes","0.9100","0.95",false],["2026-12-13T01:21:00.069381Z","yes","0.9100","0.05",false],["2026-12-13T01:20:42.647878Z","yes","0.9200","1.00",false],["2026-12-13T01:20:32.973806Z","yes","0.9100","1.00",false],["2026-12-13T01:20:32.973806Z","yes","0.9100","1.00",false],["2026-12-13T01:20:32.894602Z","yes","0.8200","7.00",false],["2026-12-13T01:20:32.894602Z","yes","0.8800","5.00",false],["2026-12-13T01:20:32.894602Z","yes","0.8900","1.00",false],["2026-12-13T01:20:32.894602Z","yes","0.8700","1.00",false],["2026-12-13T01:20:32.894602Z","yes","0.8300","1.00",false],["2026-12-13T01:20:32.894602Z","yes","0.8600","1.00",false],["2026-12-13T01:20:32.893986Z","yes","0.6700","8.00",false],["2026-12-13T01:20:32.893986Z","yes","0.7500","8.00",false],["2026-12-13T01:20:32.893986Z","yes","0.5900","10.00",false],["2026-12-13T01:20:32.893986Z","yes","0.6000","6.00",false],["2026-12-13T01:20:32.893986Z","yes","0.8000","1.00",false],["2026-12-13T01:20:32.893986Z","yes","0.7400","1.00",false],["2026-12-13T01:20:32.893986Z","yes","0.7800","1.00",false],["2026-12-13T01:20:32.893986Z","yes","0.5800","1.00",false],["2026-12-13T01:18:22.574739Z","yes","0.0700","50.00",false]]},
{"game":"2026020521","matchup":"FLA @ DET","score":"0–1","scorer":"Michael Brandsegg-Nygård","contract":"KXNHLGOAL-26DEC12FLADET-DETMBRANDSEGGNYGRD28-1","displayedYesCents":90,"estimatedScoreUTC":"2026-12-13T00:09:41.952Z","markerUTC":"2026-12-13T00:09:45.789Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12FLADET-DETMBRANDSEGGNYGRD28-1&min_ts=1797120401&max_ts=1797120642&limit=1000","trades":[["2026-12-13T00:10:26.109941Z","yes","0.9400","2.00",false],["2026-12-13T00:10:26.095642Z","yes","0.9100","0.22",false],["2026-12-13T00:10:26.095642Z","yes","0.9200","4.78",false],["2026-12-13T00:10:26.095642Z","yes","0.9100","1.00",false],["2026-12-13T00:10:26.095642Z","yes","0.9200","1.00",false],["2026-12-13T00:10:26.089561Z","yes","0.9100","2.00",false],["2026-12-13T00:10:26.089561Z","yes","0.9100","1.00",false],["2026-12-13T00:09:24.498174Z","yes","0.9000","0.45",false],["2026-12-13T00:09:24.498174Z","yes","0.9000","10.41",false],["2026-12-13T00:09:16.858933Z","yes","0.9000","1.00",false],["2026-12-13T00:08:59.335713Z","yes","0.9000","2.00",false],["2026-12-13T00:08:59.158917Z","yes","0.8500","1.33",false],["2026-12-13T00:08:59.158917Z","yes","0.8800","1.66",false],["2026-12-13T00:08:59.158917Z","yes","0.7900","0.95",false],["2026-12-13T00:08:59.158917Z","yes","0.7600","0.83",false],["2026-12-13T00:08:59.158917Z","yes","0.8200","1.11",false],["2026-12-13T00:08:59.158917Z","yes","0.8200","7.00",false],["2026-12-13T00:08:59.158917Z","yes","0.8800","7.00",false],["2026-12-13T00:08:59.158917Z","yes","0.7500","1.40",false],["2026-12-13T00:08:59.158917Z","yes","0.9000","16.55",false],["2026-12-13T00:08:59.158917Z","yes","0.8100","30.00",false],["2026-12-13T00:08:59.158917Z","yes","0.5700","0.17",false],["2026-12-13T00:08:59.158917Z","yes","0.8900","1.00",false],["2026-12-13T00:08:59.158917Z","yes","0.8000","1.00",false],["2026-12-13T00:08:59.158917Z","yes","0.8700","1.00",false],["2026-12-13T00:08:59.158917Z","yes","0.8300","1.00",false],["2026-12-13T00:08:59.158917Z","yes","0.7800","1.00",false],["2026-12-13T00:08:59.158917Z","yes","0.8600","1.00",false],["2026-12-13T00:08:59.108294Z","yes","0.7300","0.74",false],["2026-12-13T00:08:59.108294Z","yes","0.7000","0.66",false],["2026-12-13T00:08:59.108294Z","yes","0.6700","5.00",false],["2026-12-13T00:08:59.108294Z","yes","0.7500","6.60",false],["2026-12-13T00:08:59.108294Z","yes","0.6000","5.00",false],["2026-12-13T00:08:59.108294Z","yes","0.7000","3.00",false],["2026-12-13T00:08:59.108294Z","yes","0.3300","2.00",false],["2026-12-13T00:08:59.108294Z","yes","0.3600","2.00",false],["2026-12-13T00:08:59.108294Z","yes","0.3500","2.00",false],["2026-12-13T00:08:59.108294Z","yes","0.3200","2.00",false],["2026-12-13T00:08:59.108294Z","yes","0.2400","200.00",false],["2026-12-13T00:08:59.108294Z","yes","0.2400","640.00",false],["2026-12-13T00:08:59.108294Z","yes","0.3400","2.00",false],["2026-12-13T00:08:59.108294Z","yes","0.6600","22.00",false],["2026-12-13T00:08:59.108294Z","yes","0.7400","1.00",false],["2026-12-13T00:08:59.108294Z","yes","0.5800","1.00",false]]},
{"game":"2026020521","matchup":"FLA @ DET","score":"1–1","scorer":"Sam Reinhart","contract":"KXNHLGOAL-26DEC12FLADET-FLASREINHART13-1","displayedYesCents":36,"estimatedScoreUTC":"2026-12-13T00:26:41.452Z","markerUTC":"2026-12-13T00:26:45.720Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12FLADET-FLASREINHART13-1&min_ts=1797121421&max_ts=1797121662&limit=1000","trades":[["2026-12-13T00:27:39.760084Z","no","0.9800","0.10",false],["2026-12-13T00:27:39.760084Z","no","0.9100","8.33",false],["2026-12-13T00:27:24.839588Z","yes","0.9800","8.00",false],["2026-12-13T00:27:14.938795Z","yes","0.9700","12.00",false],["2026-12-13T00:27:14.938795Z","yes","0.9600","1.00",false],["2026-12-13T00:27:14.938795Z","yes","0.9700","1.00",false],["2026-12-13T00:27:14.938795Z","yes","0.9600","1.00",false],["2026-12-13T00:26:41.651519Z","yes","0.9500","2.00",false],["2026-12-13T00:26:16.906478Z","yes","0.9200","1.00",false],["2026-12-13T00:26:16.65247Z","yes","0.9200","1.00",false],["2026-12-13T00:26:05.126683Z","yes","0.9100","1.00",false],["2026-12-13T00:26:04.960092Z","yes","0.8500","13.00",false],["2026-12-13T00:26:04.960092Z","yes","0.8800","10.00",false],["2026-12-13T00:26:04.960092Z","yes","0.8600","1.00",false],["2026-12-13T00:26:04.960092Z","yes","0.8300","1.00",false],["2026-12-13T00:26:04.960092Z","yes","0.8900","1.00",false],["2026-12-13T00:26:04.960092Z","yes","0.8700","1.00",false],["2026-12-13T00:26:04.958494Z","yes","0.7800","1.00",false],["2026-12-13T00:26:04.958494Z","yes","0.8000","1.00",false],["2026-12-13T00:26:04.922078Z","yes","0.5700","0.01",false],["2026-12-13T00:26:04.922078Z","yes","0.7400","15.95",false],["2026-12-13T00:26:04.922078Z","yes","0.7500","3.04",false],["2026-12-13T00:26:04.922078Z","yes","0.7000","3.00",false],["2026-12-13T00:26:04.922078Z","yes","0.5800","1.00",false]]},
{"game":"2026020521","matchup":"FLA @ DET","score":"2–1","scorer":"Seth Jones","contract":"KXNHLGOAL-26DEC12FLADET-FLASJONES3-1","displayedYesCents":9,"estimatedScoreUTC":"2026-12-13T01:22:06.973Z","markerUTC":"2026-12-13T01:22:10.521Z","fps":1,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12FLADET-FLASJONES3-1&min_ts=1797124746&max_ts=1797124987&limit=1000","trades":[["2026-12-13T01:22:15.337412Z","yes","0.9900","37.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9400","16.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9700","16.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9800","13.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9900","0.99",false],["2026-12-13T01:22:15.337412Z","yes","0.9100","0.64",false],["2026-12-13T01:22:15.337412Z","yes","0.9700","1.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9200","1.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9900","0.01",false],["2026-12-13T01:22:15.337412Z","yes","0.9500","2.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9600","1.00",false],["2026-12-13T01:22:15.337412Z","yes","0.9900","50.00",false],["2026-12-13T01:21:52.620327Z","yes","0.8800","0.01",false],["2026-12-13T01:21:52.620327Z","yes","0.8800","1.00",false],["2026-12-13T01:21:52.620327Z","yes","0.9000","8.49",false],["2026-12-13T01:21:52.620327Z","yes","0.9100","0.36",false],["2026-12-13T01:21:52.620327Z","yes","0.8900","1.00",false],["2026-12-13T01:21:29.489602Z","yes","0.8700","1.00",false],["2026-12-13T01:21:29.41669Z","yes","0.8600","1.00",false],["2026-12-13T01:21:29.372611Z","yes","0.8300","1.00",false],["2026-12-13T01:21:29.335359Z","yes","0.7600","8.00",false],["2026-12-13T01:21:29.335359Z","yes","0.8000","1.00",false],["2026-12-13T01:21:29.335359Z","yes","0.7400","1.00",false],["2026-12-13T01:21:29.335359Z","yes","0.7800","1.00",false],["2026-12-13T01:21:29.30512Z","yes","0.1500","2.00",false],["2026-12-13T01:21:29.30512Z","yes","0.1500","1.00",false],["2026-12-13T01:21:29.30512Z","yes","0.1400","17.00",false],["2026-12-13T01:21:29.30512Z","yes","0.6700","10.00",false],["2026-12-13T01:21:29.30512Z","yes","0.6000","9.00",false],["2026-12-13T01:21:29.30512Z","yes","0.5800","1.00",false],["2026-12-13T01:21:18.51166Z","yes","0.1000","50.00",false]]},
{"game":"2026020518","matchup":"ANA @ BUF","score":"0–1","scorer":"Peyton Krebs","contract":"KXNHLGOAL-26DEC12ANABUF-BUFPKREBS19-1","displayedYesCents":95,"estimatedScoreUTC":"2026-12-13T00:32:02.458Z","markerUTC":"2026-12-13T00:32:04.596Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12ANABUF-BUFPKREBS19-1&min_ts=1797121742&max_ts=1797121983&limit=1000","trades":[["2026-12-13T00:32:39.200809Z","yes","0.9900","50.00",false],["2026-12-13T00:32:39.200809Z","yes","0.9900","16.00",false],["2026-12-13T00:32:39.200809Z","yes","0.9900","1.00",false],["2026-12-13T00:32:39.200809Z","yes","0.9900","0.01",false],["2026-12-13T00:32:39.200809Z","yes","0.9900","50.00",false],["2026-12-13T00:32:30.130133Z","yes","0.9300","1.00",false],["2026-12-13T00:32:30.130133Z","yes","0.9500","2.00",false],["2026-12-13T00:32:30.130133Z","yes","0.9700","1.00",false],["2026-12-13T00:32:30.130133Z","yes","0.9600","1.00",false],["2026-12-13T00:31:35.254894Z","yes","0.9200","1.00",false],["2026-12-13T00:31:19.087373Z","yes","0.9100","1.00",false],["2026-12-13T00:31:19.014149Z","yes","0.9000","20.00",false],["2026-12-13T00:31:19.014149Z","yes","0.9000","31.00",false],["2026-12-13T00:31:19.014149Z","yes","0.8800","166.00",false],["2026-12-13T00:31:19.014149Z","yes","0.8600","1.00",false],["2026-12-13T00:31:19.014149Z","yes","0.8700","1.00",false],["2026-12-13T00:31:19.014149Z","yes","0.8900","1.00",false],["2026-12-13T00:31:19.014149Z","yes","0.8300","1.00",false],["2026-12-13T00:31:19.010102Z","yes","0.8000","1.00",false],["2026-12-13T00:31:19.010102Z","yes","0.7800","1.00",false],["2026-12-13T00:31:18.987889Z","yes","0.5800","1.00",false],["2026-12-13T00:31:18.987889Z","yes","0.7000","3.00",false],["2026-12-13T00:31:18.987889Z","yes","0.7400","1.00",false]]},
{"game":"2026020518","matchup":"ANA @ BUF","score":"1–1","scorer":"Cutter Gauthier","contract":"KXNHLGOAL-26DEC12ANABUF-ANACGAUTHIER61-1","displayedYesCents":null,"estimatedScoreUTC":"2026-12-13T00:34:58.458Z","markerUTC":"2026-12-13T00:35:09.628Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12ANABUF-ANACGAUTHIER61-1&min_ts=1797121918&max_ts=1797122159&limit=1000","trades":[["2026-12-13T00:35:39.888Z","no","0.9900","209.47",false],["2026-12-13T00:35:24.016844Z","no","0.9900","20.00",false],["2026-12-13T00:35:24.01377Z","no","0.9900","20.00",false],["2026-12-13T00:35:18.915398Z","no","0.9900","16.00",false],["2026-12-13T00:35:18.914944Z","no","0.9900","20.00",false],["2026-12-13T00:35:18.913636Z","no","0.9900","20.00",false],["2026-12-13T00:35:13.816553Z","no","0.9900","20.00",false],["2026-12-13T00:35:13.815638Z","no","0.9900","16.00",false],["2026-12-13T00:35:13.814965Z","no","0.9900","20.00",false],["2026-12-13T00:35:13.813623Z","no","0.9900","20.00",false],["2026-12-13T00:35:09.097584Z","no","0.9900","20.94",false],["2026-12-13T00:35:08.716596Z","no","0.9900","20.00",false],["2026-12-13T00:35:08.715255Z","no","0.9900","20.00",false],["2026-12-13T00:35:08.713597Z","no","0.9900","20.00",false],["2026-12-13T00:35:03.659412Z","no","0.9900","735.00",false],["2026-12-13T00:35:03.657665Z","yes","0.9900","104.73",false],["2026-12-13T00:35:03.657665Z","yes","0.9900","2139.83",false],["2026-12-13T00:35:03.657665Z","yes","0.9900","31.42",false],["2026-12-13T00:35:03.657665Z","yes","0.9800","16.38",false],["2026-12-13T00:35:03.657665Z","yes","0.9700","10.00",false],["2026-12-13T00:35:03.657665Z","yes","0.9800","50.00",false],["2026-12-13T00:35:03.657665Z","yes","0.9800","50.00",false],["2026-12-13T00:35:03.657665Z","yes","0.9800","16.00",false],["2026-12-13T00:35:03.657665Z","yes","0.9700","1.00",false],["2026-12-13T00:35:03.657665Z","yes","0.9900","0.01",false],["2026-12-13T00:35:03.657665Z","yes","0.9900","50.00",false],["2026-12-13T00:35:01.711716Z","yes","0.9500","1.00",false],["2026-12-13T00:35:01.711716Z","yes","0.9600","1.00",false],["2026-12-13T00:34:25.772191Z","yes","0.9500","1.00",false],["2026-12-13T00:34:25.53533Z","yes","0.9200","1.00",false],["2026-12-13T00:34:14.377745Z","yes","0.9100","1.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8100","15.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8500","13.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8800","10.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8200","6.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8600","1.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8300","1.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8700","1.00",false],["2026-12-13T00:34:14.340449Z","yes","0.8900","1.00",false],["2026-12-13T00:34:14.339489Z","yes","0.7900","10.00",false],["2026-12-13T00:34:14.339489Z","yes","0.7800","5.00",false],["2026-12-13T00:34:14.339489Z","yes","0.7500","2.36",false],["2026-12-13T00:34:14.339489Z","yes","0.7800","1.00",false],["2026-12-13T00:34:14.339489Z","yes","0.8000","1.00",false],["2026-12-13T00:34:14.310199Z","yes","0.7000","3.00",false],["2026-12-13T00:34:14.310199Z","yes","0.4800","2.00",false],["2026-12-13T00:34:14.310199Z","yes","0.5000","2.00",false],["2026-12-13T00:34:14.310199Z","yes","0.4900","2.00",false],["2026-12-13T00:34:14.310199Z","yes","0.5100","2.00",false],["2026-12-13T00:34:14.310199Z","yes","0.4700","2.00",false],["2026-12-13T00:34:14.310199Z","yes","0.6900","15.00",false],["2026-12-13T00:34:14.310199Z","yes","0.4600","0.11",false],["2026-12-13T00:34:14.310199Z","yes","0.7500","5.64",false],["2026-12-13T00:34:14.310199Z","yes","0.6600","6.00",false],["2026-12-13T00:34:14.310199Z","yes","0.6700","9.78",false],["2026-12-13T00:34:14.310199Z","yes","0.5800","1.00",false],["2026-12-13T00:34:14.310199Z","yes","0.7500","10.47",false],["2026-12-13T00:33:23.448455Z","yes","0.3900","1.22",false],["2026-12-13T00:32:10.585787Z","yes","0.4000","11.99",false],["2026-12-13T00:32:01.222428Z","yes","0.4000","0.01",false]]},
{"game":"2026020517","matchup":"WPG @ MIN","score":"1–3","scorer":"Michael McCarron","contract":"KXNHLGOAL-26DEC12WPGMIN-MINMMCCARRON47-1","displayedYesCents":5,"estimatedScoreUTC":"2026-12-12T23:06:43.437Z","markerUTC":"2026-12-12T23:06:43.437Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12WPGMIN-MINMMCCARRON47-1&min_ts=1797116623&max_ts=1797116864&limit=1000","trades":[["2026-12-12T23:06:32.006232Z","yes","0.9200","1.00",false],["2026-12-12T23:06:32.006232Z","yes","0.9200","1.00",false],["2026-12-12T23:06:24.434788Z","yes","0.9100","1.00",false],["2026-12-12T23:06:24.431362Z","yes","0.9000","1.00",false],["2026-12-12T23:06:24.431362Z","yes","0.8900","1.00",false],["2026-12-12T23:06:24.280455Z","yes","0.8800","1.00",false],["2026-12-12T23:06:24.280455Z","yes","0.8500","1.00",false],["2026-12-12T23:06:24.280455Z","yes","0.8700","1.00",false],["2026-12-12T23:06:24.280455Z","yes","0.8300","1.00",false],["2026-12-12T23:06:24.280455Z","yes","0.8600","1.00",false],["2026-12-12T23:06:24.256592Z","no","0.7200","3.00",false],["2026-12-12T23:06:24.253524Z","yes","0.7300","7.00",false],["2026-12-12T23:06:24.253524Z","yes","0.7900","1.00",false],["2026-12-12T23:06:24.253524Z","yes","0.7500","1.00",false],["2026-12-12T23:06:24.253524Z","yes","0.7400","1.00",false],["2026-12-12T23:06:24.253524Z","yes","0.7800","1.00",false],["2026-12-12T23:06:24.253524Z","yes","0.8000","1.00",false],["2026-12-12T23:06:24.250976Z","yes","0.5800","1.00",false]]},
{"game":"2026020516","matchup":"PIT @ TBL","score":"1–1","scorer":"Jeffrey Viel","contract":"KXNHLGOAL-26DEC12PITTB-TBJVIEL25-1","displayedYesCents":6,"estimatedScoreUTC":"2026-12-12T22:47:23.432Z","markerUTC":"2026-12-12T22:47:23.432Z","fps":2,"source":"https://external-api.kalshi.com/trade-api/v2/markets/trades?ticker=KXNHLGOAL-26DEC12PITTB-TBJVIEL25-1&min_ts=1797115463&max_ts=1797115704&limit=1000","trades":[["2026-12-12T22:47:43.410466Z","yes","0.9800","88.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9300","11.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9700","13.34",false],["2026-12-12T22:47:43.410466Z","yes","0.9300","1.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9900","1.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9900","1.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9900","0.01",false],["2026-12-12T22:47:43.410466Z","yes","0.9900","50.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9900","38.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9700","1.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9600","1.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9300","1.00",false],["2026-12-12T22:47:43.410466Z","yes","0.9500","2.00",false],["2026-12-12T22:46:54.528921Z","yes","0.9200","1.00",false],["2026-12-12T22:46:47.080464Z","yes","0.9100","1.00",false],["2026-12-12T22:46:46.987441Z","yes","0.8500","17.00",false],["2026-12-12T22:46:46.987441Z","yes","0.8600","48.00",false],["2026-12-12T22:46:46.987441Z","yes","0.8700","15.00",false],["2026-12-12T22:46:46.987441Z","yes","0.8600","1.00",false],["2026-12-12T22:46:46.987441Z","yes","0.9000","1.00",false],["2026-12-12T22:46:46.987441Z","yes","0.8900","1.00",false],["2026-12-12T22:46:46.987441Z","yes","0.8700","1.00",false],["2026-12-12T22:46:46.984109Z","yes","0.8500","6.00",false],["2026-12-12T22:46:46.984109Z","yes","0.8500","1.00",false],["2026-12-12T22:46:46.98055Z","yes","0.8300","1.00",false],["2026-12-12T22:46:46.98055Z","yes","0.8000","1.00",false],["2026-12-12T22:46:46.975675Z","yes","0.7900","1.00",false],["2026-12-12T22:46:46.975675Z","yes","0.7800","1.00",false],["2026-12-12T22:46:46.938527Z","yes","0.5800","1.00",false],["2026-12-12T22:46:46.938527Z","yes","0.7400","1.00",false],["2026-12-12T22:46:46.938527Z","yes","0.7500","1.00",false]]}
]
~~~~~
