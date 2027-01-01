# Panda Arcade

A Three.js party game for 1–8 players on one network or an online room. Vote for **Panda Peak**, **Panda Race**, **Panda Brawl**, **Bamboo Bump** or either version of **Football**.

### Panda Peak · Save Princess Nurit!

Choose **Panda Peak** on the home screen for solo play. In a room, vote for one stage or **Full adventure** with up to eight players. Each stage has a 90–115 second limit. When one skier finishes, everyone else has up to 16 seconds to catch up. At least one player must finish to unlock the next stage.

- **Powder Valley** has spring mushrooms, moving lifts and Zarga’s barrel ambushes. Collect diamonds and dash through question crates for points. Land on a high LINK switch here or on the ridge to build a ten-second crossing for the whole team.
- **Frozen Gondola Ridge** has wall jumps, wind and collapsing bridges. Grab hot cocoa to melt ice and reveal gems for everyone.
- **Fiat Panda Highway** has automatic launch ramps. Fly through a gold ring for a boost on landing. Use the horn to ram barricades and bump other cars.
- **Zarga’s Summit Chalet** is a team fight. Hold plates A and B together to open the shield for six seconds. With one player connected, each plate stays active for nine seconds after you leave it. Use a mushroom or leap from a balcony to stomp Zarga. Three successful stomps rescue Nurit and earn the team a trophy.

The upper-left button summons a Panda that charges automatically and stuns Zarga. The plates still control the shield. Watch for warning arrows before snowballs, jump away from cracked tiles and icicle rings after the first hit, then use the high balconies or mushrooms to evade the last phase’s tall shockwaves. Dash into a frozen friend to free them early.

Hold the left side to steer. Hold **Jump** longer to go higher. Tap **Dash** or **Horn** for a burst of speed. On a keyboard use arrows or A/D, Space to jump and X or Shift to dash. Change outfits and choose a helmet with goggles in **Choose character**.

The shared course file is [stages.json](src/games/peak/stages.json). Terrain uses ascending [x, height] pairs in metres. Gaps, bridges, gusts and towers use [left, right]. Lifts use [centre, height, width, horizontal travel, vertical travel]. A gem uses [x, height above terrain, optional ice block index]. Use fewer than 32 entries per collection of pickups or breakable objects. Run `npm run build` and `npm test` to check the campaign, then `node tests/peak-live.mjs` with CHROME pointing at Chromium for a two-client test. Set `PEAK_BOSS=1` for the two-plate and disconnect test.

### Panda Brawl

For a solo game, choose **Play Panda Brawl** on the home screen and tap an arena. For multiplayer, pick a character in the lobby, then vote for one of four arenas in the Panda Brawl group. Summit Ridge has a moving ski lift, Aurora Pass has three ice lifts, Lantern Valley has launch pads and Ember Crater has timed fire vents. A solo player faces one bot. For two to eight players, everyone fights in the same arena.

Each rider starts with three lives. Damage increases knockback. The last rider standing wins a trophy. At three minutes, remaining lives, lower damage and knockouts decide the ranking. Eliminated riders spectate until results. Room reconnects work during the match.

Your cardboard character determines your gear and moves, even with a custom nickname or a room selfie. Ori, Daniel and Aran ski. The other six snowboard. Open **?** for the current rider's move descriptions or to change the side, size and stick settings. The match continues while the guide is open.

| Phone | Keyboard |
| --- | --- |
| Drag to move | A/D or left/right |
| Jump twice, then tap again to recover | W or up, G to recover |
| Tap Hit or hold to charge | F or Space |
| Orange and purple specials | R and E |
| Hold Guard, or move and tap to dodge | H |
| Down + Hit for snow, Down + Jump to drop | S + F, S + W |

For local verification, build first and run `npm test`. Set `CHROME` to your Chromium executable and run `node tests/brawl-live.mjs` for two browser clients or `node tests/brawl-full.mjs` for an eight-seat room and reconnect. Both start temporary loopback servers.

### Driving controls

Use your left thumb for steering and your right thumb for Gas or Reverse. Hold Reverse to brake before backing up. Slide between the two buttons on either side to change direction. Slide up from a steering arrow to drift while turning. Slide up from Gas to boost in Football or use your item in Race without letting go of the accelerator.

Tap **Wide** to cycle through High, Close and Wide. The browser remembers the last view for both driving games.

### Panda Race

Bamboo Valley is a three-lap circuit with steering assistance around bends. Steer to avoid the outer rail, take the inside line and hit turquoise speed strips. Hold Drift while steering at speed. Release when the drift button says **LET GO** to get a short boost.

Drive through a question cube to store one item. Turbo gives a burst of speed. Melon rolls ahead in your lane and spins the first rival it hits. Tap the item or press Space to use it. The first finisher starts a 20-second countdown for everyone else, subject to the three-minute race limit. Unfinished drivers rank by distance traveled.

<img src="docs/race.png" width="690" alt="Bamboo Valley with split steering and pedals, lap counter and minimap">

### Hatchback Football

Choose **Football → Hatchbacks** for a two-minute red vs blue match. A bot joins to balance odd numbers, including solo play. Attack the other team's goal. After a goal the ball restarts at a different point on the halfway line. Your portrait shows your team. The radar tracks every car and the ball. Turn toward the ball arrow if you lose sight of it.

| Action | Touch | Keyboard |
| --- | --- | --- |
| Accelerate or reverse | Gas or Rev | W or S, ↑ or ↓ |
| Steer | Left or right arrow | A or D, ← or → |
| Boost | Hold Boost or slide up from Gas | Hold Space |
| Jump | Tap Jump | E |
| Drift | Hold Drift or slide up from either steering arrow | Hold Shift while steering |

Collect yellow pads to restore up to 45 percentage points of boost. Each pad recharges in five seconds. The team with the most goals wins a trophy for each player. A tie gives no trophies.

<img src="docs/hatchbacks.png" width="690" alt="Hatchback Football with scoreboard, radar and driving controls">

### On foot

In **Bamboo Bump**, dash into rivals to knock them off the raft. Tap Guard just before impact to reflect a hit. The shield lasts about half a second and takes 2.6 seconds to recharge.

- **Bamboo Rapids** replaces Palm Lagoon. You have three lives. When the perimeter flashes, move inward before the outer logs break away. This happens every 11 seconds. You get one second of protection after returning to the raft. At 55 seconds, the player with the most lives wins. Distance to the center breaks ties.
- **Mango Rush** has three rotating bumpers and lasts up to 38 seconds. Grab a mango for four seconds of stronger, faster dashes.
- **Frost Float** has slippery footing, two rotating bumpers and mango boosts. Survive for up to 55 seconds.

**Panda Football** lasts two minutes. Follow the white marker and shoot in the direction of your scoreboard arrow. Run into the ball to kick it, or press and hold the blue button near a slow ball to dribble. Aim with the stick and release to shoot. The shot reaches full power in about a second and fires automatically after 1.65 seconds. In 2v2, release quickly toward your teammate to lead a pass. Dash through an opponent to steal and cross yellow pads to accelerate. Turn your phone sideways for a sideline view. Play solo against the bot, 1v1 or 2v2. Both winning teammates earn a trophy. With three or five to eight players, either goal counts for the last player to touch the ball. Ties for first award no trophies.

<img src="docs/home.png" width="235" alt="Cardboard player and room controls"> <img src="docs/portrait.png" width="235" alt="Bamboo Bump with touch controls">

<img src="docs/football.png" width="475" alt="Panda Football from the sideline">

<img src="docs/rapids.png" width="640" alt="Bamboo Rapids on the forest river">

See the [game design notes](ART-DIRECTION.md) for the vehicle and platform game concepts.

## Quick start

Install Node.js 24 and run these commands from the repository root. Install the dependencies and build once before going offline.

```sh
npm ci
npm run build
npm test
npm start
```

Open [localhost:8787](http://localhost:8787). Tap **Choose character** to pick a cardboard player, outfit, hat and scarf. You can use a nickname. Create a room and tap the QR image to enlarge it. Friends can scan it or visit the same host and enter the four letters. The host starts a 20-second vote. Once the game loads, everyone sees the same three-second countdown before play begins. A white marker marks your player. Drag the left stick to move and tap Dash while moving. For on-foot games on desktop, move with the arrow keys, dash with Space and use E for Guard or ball control. In Bamboo Bump, the last player standing wins a trophy. In the single-life modes, closest to the center wins at time.

### Hotspot and Wi-Fi

Use `npm run lan` instead of `npm start` for a trusted hotspot or home network. This starts the server on localhost and detected private IPv4 interfaces. Restart after changing networks. Run Node on a computer connected to the phone hotspot or shared Wi-Fi. A phone with its own compatible Node environment can also run the server. This release has no native Android host. The browser alone cannot host a server. Keep the host awake and use a network that allows clients to reach one another on TCP 8787. All assets come from the host. No external requests are needed during play.

The console lists IPv4 addresses. If a VPN or multiple adapters lead to a wrong QR address, open the game using the correct LAN address instead of localhost or use npm start with BIND and PUBLIC_URL set to the intended host. Use a trusted private network for plain HTTP. A room code is an invitation, not authentication.

### Online

Run the same build as a single Node process behind a TLS proxy. Forward HTTP and WebSocket upgrades for /ws to PORT (default 8787). Set PUBLIC_URL to the external HTTPS origin before starting. The browser selects WSS on HTTPS. Set BIND to 127.0.0.1 for a local reverse proxy. For a tunnel, point its HTTPS endpoint at the Node port and use its origin as PUBLIC_URL. No cloud account is needed for local play.

Rooms and scores are ephemeral. A refresh in the same tab resumes a seat for 40 seconds. The suggestion box writes the idea and time to suggestions.jsonl in the server working directory. It is excluded from Git and HTTP. Keep that folder writable and rotate the log on a persistent host. For an open internet service, add edge rate limits, moderation and access controls appropriate to the audience. This first release is intended for small groups.

## Architecture

- src/server.ts handles HTTP, LAN URLs, WebSocket sessions, heartbeat and local feedback.
- src/room.ts runs the authoritative state machine, barriers, votes and trophy awards. Physics advances at 60 Hz. Clients send changed controls at up to 25 Hz and interpolate snapshots.
- src/GameHost.ts owns the single renderer, dynamic pixel ratio, context recovery and scene lifetime. src/assets.ts uses the Panda Race cardboard heads, clothing and skinned runner rig. src/audio.js reuses its Web Audio effects.
- src/games/bamboo-bump is the reference plugin. See [Contributing](CONTRIBUTING.md) for the module contract.

Panda Race integration and Brawl are future increments. The default roster includes the nine illustrated cardboard players from Panda Race. The character definitions in src/crew/friends.js contain drawing parameters and first names. No photographs are needed.

For a local replacement roster, provide private/friends.js using the same format and rebuild. This folder is ignored by Git. Local overrides default to localhost. Anyone with access to the running game can retrieve its roster. Set DEFAULT_CAST=1 to build with the repository roster instead.

## Optional selfies

Open **Choose character → Selfie**. Take a photo or use the file picker. Drag to center your face, zoom, preview and save. You can select an illustration instead, replace the selfie or delete it. Camera availability depends on the device. The file picker works without a camera stream.

The browser stores a 96×96 cropped face locally for this site. Sharing requires confirmation when entering a new room. Only the crop goes to the server and room participants. Photos are separate from gameplay updates, never written to the suggestion log, and removed from host memory on Leave or after the reconnect window expires. Participants can save what they see. Use a trusted network on HTTP.

## License

[MIT](LICENSE). See [third-party notices](THIRD_PARTY.md) for bundled code.
