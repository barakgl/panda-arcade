import { chromium } from "playwright-core";
import { Tour } from "../dist/tour/tour.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const errors = [];
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack?.slice(0, 500));
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 240));
  });
  const players = ["a", "b"].map((id, i) => ({
    id,
    name: i ? "Guest" : "Driver",
    who: i + 1,
    scarf: i,
    hat: i,
    suit: 0,
    online: true,
    score: 0,
    bot: true,
  }));
  let seed = 113;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const race = new Tour(players, "tignes");
  const state = {
    roundId: 1,
    rev: 3,
    phase: "PLAYING",
    choice: "tour",
    players,
    seconds: 0,
    ranking: [],
    votes: {},
    options: ["tour"],
    host: "a",
  };
  let socket;
  await p.routeWebSocket("**/ws", (s) => {
    socket = s;
    s.onMessage(() => {});
  });
  await p.goto(process.env.TEST_URL);
  await p.tap("#create");
  for (let t = 0; t < 30 && !socket; t++) await p.waitForTimeout(120);
  socket.send(
    JSON.stringify({
      welcome: true,
      id: "a",
      code: "TEST",
      token: "test",
      url: process.env.TEST_URL,
    }),
  );
  const send = () =>
    socket.send(JSON.stringify({ ...state, frame: race.snapshot() }));
  async function grab(id) {
    send();
    await p.waitForTimeout(id.includes("pack") || id === "slope" ? 3100 : 1100);
    assert.deepEqual(errors, []);
    await p.screenshot({
      path: process.env.SHOTS + "/tour-" + id + ".png",
      timeout: 15000,
    });
    console.log(id, await p.innerText("#info"), await p.innerText("#tip"));
  }
  let current = "";
  for (let t = 0; t < 45000 && !race.results(); t++) {
    race.step();
    const r = race.list[0],
      leg = r.b?.stage ?? 0;
    const id = leg + "-" + (r.b?.mode || "drive");
    if (current !== id) {
      current = id;
      await grab(id);
    }
    if (r.b?.mode === "pack" && r.b.t > 6 && !r.packed) {
      r.packed = true;
      await grab("packing");
    }
    if (t === 240) await grab("airport");
    if (leg === 0 && !r.road && r.c.total > 250) {
      r.road = true;
      await grab("road");
    }
    if (leg === 2 && !r.slope && r.b.p > 0.36) {
      r.slope = true;
      await grab("slope");
    }
  }
  assert.ok(race.list[0].fin);
  socket.send(
    JSON.stringify({
      ...state,
      rev: 4,
      phase: "RESULTS",
      ranking: race.results(),
    }),
  );
  await p.waitForSelector("#places .player");
  await p.waitForTimeout(450);
  assert.deepEqual(errors, []);
  console.log("Rendered all stages and results");
} finally {
  await browser.close();
}
