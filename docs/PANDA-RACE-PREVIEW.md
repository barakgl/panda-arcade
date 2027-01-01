# Panda Race in Arcade

The local preview uses the original route data, car handling, mountains, stage rules, airport packing puzzle, 3D scenes and cardboard cast from the adjacent recovered project. It uses Arcade's room, renderer, audio context, character selection, 20-second vote, three-second start and trophy table. The original project stays intact.

## Play the preview

Open [the preview on this computer](http://127.0.0.1:8788/). Create a room, start a vote and choose **Panda Race**. Open another browser or private window for a second player on the same computer. A solo player gets one bot.

| Leg | What to do |
| --- | --- |
| Airport | Choose skis or board. Steer through gear rings and jump barriers. Missed bags arrive later. Drag items into the boot and tap to rotate. Help calls the porter. |
| Drive | Steer on the left. Use gas and reverse on the right. Tap Manual gas for the original auto throttle. Brake through a corner to charge a drift, then release. Collect espresso to boost. Wide, High and Close change the camera. |
| Gondola | Run to the gate. Time a cabin steal or wait for the next one. Tap Brew during the ride to stock up for the descent. |
| Descent | Steer, jump and hold Tuck on skis or Carve on a board. Throw snowballs and use espresso. |
| Hotel | Run for the jacuzzi. Drop a bag to obstruct rivals behind you. |

Keyboard controls use A/D or left/right for steering and W/S or up/down for pedals. Space triggers the orange button, E the blue button and Shift the drift or throw button. Use a pointer for packing and the throttle switch.

## Build locally

This preview depends on the sibling folder `../panda-race/source/web`. Its source assets and the generated bundles are outside the public Arcade repository. Run from the Arcade folder in PowerShell.

```powershell
$env:DEFAULT_CAST = '1'
$env:PANDA_ROUTE = 'tignes'
npm run build
node --test tests/tour.mjs
$env:BIND = '127.0.0.1'
$env:PORT = '8788'
node dist/tour/server.js
```

Choose one resort per build using `tignes`, `mayrhofen`, `livigno`, `chamonix`, `huez` or `valthorens`. The original terrain code shares the active mountain across rooms. Route data includes © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Clear `PANDA_ROUTE` in this shell before a regular Arcade build. The regular build and running LAN game use the earlier circuit.

## Verification and remaining work

- Two bots traverse each route at 60 simulation steps per second. A separate room test runs the vote, race, trophy award and lobby return.
- The Chrome screen test samples real simulation snapshots at stage boundaries. The live test uses two mobile-sized Chrome clients over a local WebSocket connection through packing and into the drive.
- This is a development preview. Car selection currently follows grid position. Road driving starts with manual pedals. A 20-minute limit prevents abandoned races from blocking the room. Original replay, mirror, garage and multi-race presentation still need integration.
- Test sustained frame times, heat, touch latency, networking and memory across repeated complete rounds on physical phones. Check camera clearance near trees and terrain and tune the readable driving line before release. Verify the original assets and their licenses before distributing any generated build.
