# Contributing to Panda Arcade

Use Node 24. Run npm ci, npm run build, npm test and npm start. Rebuild after editing. For the browser check, leave the server running and set CHROME to the absolute path of your installed Chrome executable. Run node tests/mobile.mjs in a second terminal. TEST_URL overrides the default localhost server. SHOTS optionally names an existing directory for screenshots.

## Add a game

1. Create src/games/your-game/index.ts. Use the Bamboo Bump folder as a reference. The build discovers each kebab-case folder, so the lobby needs no registration edit.
2. Default-export a Plugin with a create factory and one or more options with globally unique ids. A factory must create a fresh module without allocating GPU resources or starting timers. The lobby rotates up to four eligible options each round.
3. Implement GameModule in src/types.ts. Supply id, title, minPlayers, maxPlayers, init(threeContext, sharedAssets, netRoom, players, config), onInput(playerId, input), update(dt), getResults(), snapshot(), receive(state) and dispose(). Document any new input schema before changing the current [x,z,dash] control set. The first version expects ranked ids, a seconds field and players with id, alive and cool in snapshots. Include the solo bot if your game accepts two players.
4. On the server, init gets null graphics and assets. Keep physics in a pure module. Accept only bounded controls. Never accept a client position, result or trophy claim. Return null until play ends and then every player id once in finishing order. Use the fixed step in seconds. For draws and teams, implement outcome() with the winning IDs, a summary and goals per player. An empty winners array awards no trophies. See src/games/football.
5. On the client, build a view in ctx.scene and call assets.character(player) for a fresh group sharing cached geometry and material. Interpolate network targets locally. Keep DOM and WebGL out of module-level initialization. The build also imports plugins on Node.
6. Cover movement, disconnection, invalid input and final ranking in tests. Check both 390×844 and 844×390, touch controls and a foreground/background cycle. Include original or appropriately licensed work and attribution.

## Round lifecycle

The room moves from lobby to voting, loading, countdown, playing, results and back to lobby. Messages include a round number and phase revision. The readiness barrier allows seven seconds. Never schedule a second simulation loop.

Use ctx.signal for DOM listeners, ctx.later and ctx.repeat for timers and ctx.own for off-scene disposables such as render targets. Leave attached resources for the host traversal. Release plugin-owned references in dispose. Keep shared resources out of private disposal paths. Reuse the lobby AudioContext and renderer. Use simple contact shadows and pool effects.

Open /?debug to log renderer memory. Compare a warmed lobby before and after three rounds with the same players and outfits. Investigate steady growth in geometry or texture counts. Check lost/restored contexts on mobile hardware too. The target is 60 FPS. The desktop smoke test does not measure phone performance.

Use strict TypeScript, short functions and named types. Run npx prettier --write on changed source files. Keep generated builds, private logs, participant details and credentials out of pull requests.
