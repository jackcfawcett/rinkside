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


