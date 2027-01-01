import test from "node:test";
import assert from "node:assert/strict";
import { Room, STEP } from "../dist/room.js";
import { Adventure, stages, ground } from "../src/games/peak/rules.mjs";
const play = (stage, n = 1) =>
  new Adventure(
    Array.from({ length: n }, (_, i) => ({ id: String(i) })),
    "peak-" + stage,
  );
const tick = (game, n) => {
  for (let i = 0; i < n; i++) game.step(STEP);
};
test("four shared stages have ordered terrain, valid gaps and safe flags", () => {
  assert.equal(stages.length, 4);
  for (const s of stages) {
    assert.ok(s.name && s.seconds >= 60 && s.seconds <= 120);
    assert.ok(
      s.terrain.every(
        ([x, y], i, t) => Number.isFinite(y) && (!i || x > t[i - 1][0]),
      ),
    );
    for (const [a, b] of s.gaps)
      assert.ok(
        a < b && a > 0 && b < s.finish && !s.flags.some((x) => x > a && x < b),
      );
    for (const k of ["crates", "ice", "cocoa", "gems", "barriers"])
      assert.ok((s[k]?.length || 0) < 32);
  }
  assert.equal(stages[3].boss.isPlayable, false);
});
function drive(a, p) {
  const b = a.boss;
  const goal = b.open
    ? p.y > 3.3 || p.vy > 0
      ? b.x
      : p.x < 13
        ? 6.5
        : 19.5
    : !b.pads[0]
      ? 3.3
      : 22.7;
  const jump = p.land
    ? !p.jump &&
      ((!b.open && p.y === 0 && Math.abs(goal - p.x) < 4) ||
        (p.y > 0 && Math.abs(goal - p.x) > 4))
    : p.jump;
  return [
    Math.abs(goal - p.x) < 0.25 ? 0 : Math.sign(goal - p.x),
    0,
    +jump,
    +(!p.cool && Math.abs(goal - p.x) > 7 && p.y < 3),
  ];
}
test("the entire campaign can be cleared with normal inputs, including three boss hits", () => {
  const a = play("story"),
    p = a.people[0],
    cleared = new Set();
  for (let n = 0; n < 440 * 60 && !a.done; n++) {
    const s = a.s;
    const car = s.id === "highway";
    const gap = s.gaps.find(
      ([x, y]) => x > p.x && x - p.x < (car ? 1.95 : 1.15),
    );
    const ramp = s.ramps?.some((x) => x > p.x - 4 && x < p.x + 2);
    const jump =
      !ramp &&
      ((p.land &&
        !p.jump &&
        (!!gap || s.ice?.some((a) => a - p.x < 2.65 && a > p.x && !p.cocoa))) ||
        (!p.land && p.jump));
    const dash =
      s.barriers?.some((x) => x > p.x && x < p.x + 4) ||
      s.crates?.some((x) => x > p.x && x < p.x + 1.55) ||
      s.lifts?.some(([x]) => x > p.x && x - p.x < 5 && !p.land);
    if (s.boss) {
      a.input("0", drive(a, p));
    } else a.input("0", [1, 0, +jump, +!!dash]);

    tick(a, 1);
    if (a.win) cleared.add(a.index);
  }
  assert.equal(a.done, true);
  assert.equal(cleared.size, 4);
  assert.equal(p.hits, 3);
  assert.ok(p.points > 300);
  assert.deepEqual(a.outcome().winners, ["0"]);
});
test("jump height, edge grace and buffered landing", () => {
  const height = (hold) => {
    const g = play("powder");
    g.input("0", [0, 0, 1]);
    tick(g, 2);
    if (!hold) g.input("0", [0, 0, 0]);
    tick(g, 22);
    return g.people[0].y;
  };
  assert.ok(height(true) > height(false) + 1);
  const g = play("powder"),
    p = g.people[0];
  Object.assign(p, { x: 34.95, y: -3, v: 6 });
  g.input("0", [1, 0, 0]);
  tick(g, 5);
  assert.equal(p.land, false);
  g.input("0", [1, 0, 1]);
  tick(g, 1);
  assert.ok(p.vy > 10);
  const h = play("powder"),
    q = h.people[0];
  Object.assign(q, { y: 0.16, vy: -3, land: false });
  h.input("0", [0, 0, 1]);
  tick(h, 5);
  assert.ok(q.vy > 0);
});
test("crumbling bridge reopens and a teammate can clear the ice", () => {
  const g = play("ridge", 2),
    p = g.people[0];
  p.x = 26;
  p.y = ground(g.s, 26);
  tick(g, 1);
  assert.ok(g.crumble[0]);
  tick(g, 70);
  assert.ok(!p.land);
  tick(g, 230);
  p.x = 26;
  p.y = ground(g.s, p.x);
  tick(g, 1);
  assert.ok(p.land);
  p.x = 35;
  p.y = ground(g.s, 35);
  tick(g, 1);
  assert.ok(p.cocoa);
  p.x = 41;
  p.y = ground(g.s, 41);
  tick(g, 1);
  assert.equal(g.snapshot().ice, 1);
});
test("shield prevents stomps, two live players must hold opposite plates", () => {
  const g = play("chalet", 2),
    [p, q] = g.people;
  Object.assign(p, { x: 13, y: 3.54, vy: -6, land: false });
  tick(g, 1);
  assert.equal(g.boss.hp, 3);
  const pad = (p, x) =>
    Object.assign(p, { x, y: 2.4, land: true, v: 0, vy: 0, lock: 0 });
  pad(p, 3.3);
  tick(g, 5);
  assert.equal(g.boss.open, 0);
  pad(p, 22.7);
  tick(g, 1);
  assert.equal(g.boss.open, 0);
  pad(q, 3.3);
  tick(g, 1);
  assert.equal(g.boss.open, 6);
  for (const player of g.people)
    Object.assign(player, { x: 13, y: 3.54, vy: -6, land: false });
  tick(g, 1);
  assert.equal(g.boss.hp, 2);
  assert.equal(p.hits + q.hits, 1);
  const t = g.time;
  tick(g, 4);
  assert.equal(g.time, t);
  tick(g, 1);
  assert.ok(g.time > t);
  assert.equal(g.boss.phase, 2);
});
test("a disconnect enables solo latch, reconnect clears stale plate and six-second vulnerability expires", () => {
  const g = play("chalet", 2),
    [p, q] = g.people;
  q.seat.online = false;
  Object.assign(p, { x: 3.3, y: 2.4, land: true });
  tick(g, 1);
  assert.equal(g.boss.solo, true);
  assert.equal(g.boss.pads[0], 9);
  p.x = 22.7;
  q.seat.online = true;
  tick(g, 1);
  assert.equal(g.boss.open, 0);
  assert.equal(g.boss.pads[0], 0);
  q.seat.online = false;
  tick(g, 1);
  p.x = 3.3;
  tick(g, 1);
  assert.equal(g.boss.open, 6);
  p.x = 1.3;
  tick(g, 361);
  assert.equal(g.boss.open, 0);
});
test("Panda falls from the upper trigger, rams once and stuns without bypassing plates", () => {
  const g = play("chalet"),
    p = g.people[0];
  Object.assign(p, { x: 8.1, y: 5, land: true });
  tick(g, 1);
  assert.ok(g.boss.car);
  tick(g, 75);
  assert.equal(g.boss.kind, "ram");
  assert.ok(g.boss.stun > 2);
  assert.equal(g.boss.hp, 3);
  assert.equal(g.boss.open, 0);
  assert.equal(g.boss.car, null);
});
test("shots warn before travel, freeze, and dash contact revives teammates", () => {
  const g = play("chalet", 2),
    [p, q] = g.people;
  tick(g, 165);
  assert.ok(g.snapshot().boss.warn > 0);
  assert.equal(g.boss.shots.length, 0);
  tick(g, 43);
  assert.equal(g.boss.shots.length, 2);
  g.boss.shots[0].x = p.x;
  tick(g, 1);
  assert.ok(p.frozen);
  q.x = p.x - 1;
  q.guard = 1;
  g.input("1", [1, 0, 0, 1]);
  tick(g, 1);
  assert.equal(p.frozen, 0);
  assert.equal(p.savesReceived, 1);
  assert.ok(p.guard > 1);
});
test("ice cracks, opens and returns, crystals drop after warnings, balcony beats rage waves", () => {
  const g = play("chalet"),
    p = g.people[0],
    b = g.boss;
  b.hp = 2;
  tick(g, 184);
  assert.ok(b.fracture > 2.45);
  assert.ok(b.spikes[0].delay > 0);
  assert.equal(b.hole, null);
  tick(g, 93);
  assert.ok(b.hole);
  assert.ok(b.spikes[0].y < 12);
  p.x = 9;
  p.land = true;
  p.y = 0;
  tick(g, 45);
  assert.ok(p.falls);
  tick(g, 117);
  assert.equal(b.hole, null);
  b.hp = 1;
  p.guard = 0;
  p.frozen = 0;
  p.x = 8;
  p.y = 5;
  p.land = true;
  p.v = 0;
  p.vy = 0;
  b.shots = [{ x: 8, d: 1, phase: 3 }];
  tick(g, 1);
  assert.equal(p.frozen, 0);
  p.y = 2.5;
  p.land = false;
  tick(g, 1);
  assert.ok(p.frozen);
});
test("upper routes unlock crossings for both players, highway rings charge landings", () => {
  for (const id of ["powder", "ridge"]) {
    const g = play(id, 2),
      [p, q] = g.people;
    const [key, l, r] = g.s.switches[0];
    p.x = key;
    p.y = g.s.decks.find(([x]) => x === key)[1];
    q.x = (l + r) / 2;
    q.y = ground(g.s, q.x);
    tick(g, 2);
    assert.ok(g.links[0] > g.time);
    assert.ok(q.land);
  }
  const g = play("highway"),
    p = g.people[0];
  p.x = 74;
  p.y = ground(g.s, 74) + 5;
  p.land = false;
  tick(g, 1);
  assert.equal(p.landing, 1);
  p.x = 86;
  p.y = ground(g.s, 86);
  tick(g, 1);
  assert.ok(p.boost);
  assert.equal(p.landing, 0);
});
test("room voting, solo launch, timeout and return to lobby", () => {
  const room = new Room();
  const send = (id, m) =>
    room.handle(id, { roundId: room.roundId, rev: room.rev, ...m });
  room.join("a", { who: 10 });
  assert.notEqual(room.people.get("a").who, 10);
  send("a", { t: "start", arena: "peak-chalet" });
  assert.equal(room.phase, "LOADING");
  assert.equal(room.roster.length, 1);
  send("a", { t: "ready" });
  for (let i = 0; i < 108 * 60; i++) room.tick(STEP);
  assert.equal(room.phase, "RESULTS");
  assert.deepEqual(room.outcome.winners, []);
  for (let i = 0; i < 8 * 60; i++) room.tick(STEP);
  assert.equal(room.phase, "LOBBY");
  for (let i = 1; i < 8; i++) room.join("b" + i, {});
  send("a", { t: "start", arena: "peak-story" });
  assert.equal(room.phase, "VOTING");
  assert.equal(room.options.filter((o) => o.id.startsWith("peak-")).length, 5);
  send("a", { t: "vote", id: "peak-highway" });
  for (let i = 0; i < 21 * 60; i++) room.tick(STEP);
  assert.equal(room.game.id, "peak");
  assert.equal(room.state().frame.riders.length, 8);
  assert.ok(JSON.stringify(room.state().frame).length < 1400);
});
