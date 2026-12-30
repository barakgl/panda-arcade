# Panda Arcade

A Three.js party game for 1–8 players on one network or an online room. The first playable game is **Bamboo Bump**. Stay on a shrinking raft and dash into your rivals. Play solo against another member of the cast or invite friends. Palm Lagoon, Mango Rush and Frost Float change the pace and traction.

<img src="docs/home.png" width="235" alt="Cardboard player and room controls"> <img src="docs/portrait.png" width="235" alt="Bamboo Bump with touch controls">

## Quick start

Install Node.js 24 and run these commands from the repository root. Install the dependencies and build once before going offline.

```sh
npm ci
npm run build
npm test
npm start
```

Open [localhost:8787](http://localhost:8787). Tap **Choose character** to pick a cardboard player, outfit, hat and scarf. You can use a nickname. Create a room and tap the QR image to enlarge it. Friends can scan it or visit the same host and enter the four letters. The host starts voting. An arrow and white ring mark your player. Drag the left stick to move and tap Dash while moving. Desktop controls use arrow keys and Space. Last player standing wins a trophy. If time runs out, closest to the centre wins.

### Hotspot and Wi-Fi

Run Node on a computer connected to the phone hotspot or shared Wi-Fi. A phone with its own compatible Node environment can also run the server. This release has no native Android host. The browser alone cannot host a server. Keep the host awake and use a network that allows clients to reach one another on TCP 8787. All assets come from the host. No external requests are needed during play.

The console lists IPv4 addresses. If a VPN or multiple adapters lead to a wrong QR address, open the game using the correct LAN address instead of localhost or set PUBLIC_URL to the reachable origin. Use a trusted private network for plain HTTP. A room code is an invitation, not authentication.

### Online

Run the same build as a single Node process behind a TLS proxy. Forward HTTP and WebSocket upgrades for /ws to PORT (default 8787). Set PUBLIC_URL to the external HTTPS origin before starting. The browser selects WSS on HTTPS. Set BIND to 127.0.0.1 for a local reverse proxy. For a tunnel, point its HTTPS endpoint at the Node port and use its origin as PUBLIC_URL. No cloud account is needed for local play.

Rooms and scores are ephemeral. A refresh in the same tab resumes a seat for 40 seconds. The suggestion box writes the idea and time to suggestions.jsonl in the server working directory. It is excluded from Git and HTTP. Keep that folder writable and rotate the log on a persistent host. For an open internet service, add edge rate limits, moderation and access controls appropriate to the audience. This first release is intended for small groups.

## Architecture

- src/server.ts handles HTTP, LAN URLs, WebSocket sessions, heartbeat and local feedback.
- src/room.ts runs the authoritative state machine, barriers, votes and trophy awards. Physics advances at 60 Hz. Clients send changed controls at up to 25 Hz and interpolate snapshots.
- src/GameHost.ts owns the single renderer, dynamic pixel ratio, context recovery and scene lifetime. src/assets.ts uses the Panda Race cardboard heads, clothing and skinned runner rig. src/audio.js reuses its Web Audio effects.
- src/games/bamboo-bump is the reference plugin. See [Contributing](CONTRIBUTING.md) for the module contract.

Panda Race integration, Brawl and Football are future increments. The default roster includes the nine illustrated cardboard players from Panda Race. The character definitions in src/crew/friends.js contain drawing parameters and first names. No photographs are needed.

For a local replacement roster, provide private/friends.js using the same format and rebuild. This folder is ignored by Git. Local overrides default to localhost. Anyone with access to the running game can retrieve its roster. Set DEFAULT_CAST=1 to build with the repository roster instead.

## Backlog

- [ ] **Optional selfie for a first character.** Let players take or choose a photo, crop it, and preview their own cardboard face before saving. Keep the illustrated cast available if they skip or decline camera access. Support the file picker on offline hotspots.
  - Process the photo on the device. Save only the cropped avatar locally and let players replace or delete it later.
  - Show who will see the avatar before sharing it. Send only a small version to the current room, discard it when the session ends, and keep photos out of logs and Git.
  - Verify the face in the lobby, game and results, including after reconnecting. Test Android Chrome and iPhone Safari.

## License

[MIT](LICENSE). See [third-party notices](THIRD_PARTY.md) for bundled code.
