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

