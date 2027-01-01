import { test } from "node:test";
import assert from "node:assert/strict";
import { Room, STEP } from "../dist/room.js";
import { JUMP, ALT, RIGHT, TOUCH } from "../src/games/brawl/rules.mjs";
const send = (r, i, t, data = {}) =>
  r.handle("p" + i, { t, roundId: r.roundId, rev: r.rev, ...data });
const input = (r, i, n) => send(r, i, "i", { v: [0, 0, 0, 0, 0, n] });
function ticks(r, n) {
  for (let j = 0; j < n; j++) r.tick(STEP);
}
function start(n, map = "aurora") {
  const r = new Room();
  for (let i = 0; i < n; i++) assert.ok(r.join("p" + i, { who: i + 1 }));
  send(r, 0, "start");
  assert.equal(
    r.state().options.filter((o) => o.startsWith("brawl-")).length,
    4,
  );
  send(r, 0, "vote", { id: "brawl-" + map });
  ticks(r, 1200);
  assert.equal(r.phase, "VOTING");
  ticks(r, 39);
  assert.equal(r.phase, "LOADING");
  for (let i = 0; i < n; i++) send(r, i, "ready");
  ticks(r, 1);
  assert.equal(r.phase, "COUNTDOWN");
  assert.equal(r.state().seconds, 3);
  ticks(r, 180);
  assert.equal(r.phase, "PLAYING");
  assert.equal(r.game.g.arena.id, map);
  return r;
}
test("Brawl works with one player and the arcade bot", () => {
  const r = start(1);
  assert.equal(r.roster[1].bot, true);
  const bot = r.game.g.f[1],
    startX = bot.x;
  ticks(r, 48);
  assert.ok(bot.x < startX - 1);
});
test("a tap within a server tick survives, masks are bounded and stale movement expires", () => {
  const r = start(2);
  const [a, b] = r.game.g.f;
  input(r, 0, JUMP | TOUCH);
  input(r, 0, 0);
  input(r, 1, 2048 + RIGHT);
  ticks(r, 1);
  assert.ok(a.y > 0);
  assert.equal(b.vx, 0);
  input(r, 1, RIGHT);
  ticks(r, 14);
  assert.ok(b.vx > 1);
  ticks(r, 42);
  assert.equal(b.vx, 0);
  input(r, 0, ALT);
  ticks(r, 1);
  assert.ok(a.altCD > 0);
  r.connect("p0", false);
  assert.equal(r.game.seats[0].held, 0);
  r.connect("p0", true);
  assert.equal(r.game.g.f[0], a);
});
for (const [i, map] of ["aurora", "ridge", "lantern", "caldera"].entries()) {
  test(map + " runs with all eight seats, keeps results and cleans up", () => {
    const r = start(8, map);
    const g = r.game.g;
    assert.equal(new Set(g.f.map((a) => a.x)).size, 8);
    for (let j = 0; j < 8; j++) input(r, j, ALT);
    ticks(r, 100);
    const f = JSON.parse(JSON.stringify(r.state())).frame;
    assert.equal(f.fighters.length, 8);
    assert.ok(f.fighters.every((a) => Number.isFinite(a[0] + a[1])));
    assert.ok(JSON.stringify(f).length < 6000);
    for (const a of g.f) if (a.i !== i) a.stocks = 0;
    ticks(r, 10);
    assert.equal(r.phase, "RESULTS");
    assert.equal(r.ranking[0], "p" + i);
    assert.equal(r.people.get("p" + i).score, 1);
    ticks(r, 420);
    assert.equal(r.phase, "LOBBY");
    assert.equal(r.game, undefined);
    send(r, 0, "start");
    assert.ok(r.state().options.includes("football"));
  });
}

test("direct Brawl launch only skips the vote for solo play", () => {
  for (const n of [1, 2]) {
    const r = new Room();
    for (let i = 0; i < n; i++) r.join("p" + i, { who: i + 1 });
    send(r, 0, "start", { arena: "brawl-lantern" });
    if (n === 1) {
      assert.equal(r.phase, "LOADING");
      assert.equal(r.game.g.arena.id, "lantern");
      assert.ok(r.roster[1].bot);
    } else {
      assert.equal(r.phase, "VOTING");
      assert.equal(r.remaining, 20);
    }
  }
});
