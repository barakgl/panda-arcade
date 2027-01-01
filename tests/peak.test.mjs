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
      let v = p.y > 1 ? Math.sign(a.boss.x - p.x) : Math.sign(9 - p.x);
      if (p.car) v = Math.sign(a.boss.x - p.x);
      a.input("0", [v, 0, 0, +(p.car > 0 && !p.cool)]);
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
test("shared boss counts simultaneous hits once, car ram works and team earns rescue", () => {
  const g = play("chalet", 2);
  for (const p of g.people)
    Object.assign(p, { x: 13, y: 3.54, vy: -6, land: false });
  tick(g, 1);
  assert.equal(g.boss.hp, 2);
  assert.equal(g.people[1].hits, 0);
  for (let i = 0; i < 2; i++) {
    tick(g, 110);
    const p = g.people[1];
    Object.assign(p, {
      x: g.boss.x,
      y: 0,
      land: true,
      car: 2,
      cool: 0,
      stun: 0,
    });
    g.input("1", [1, 0, 0, 1]);
    tick(g, 1);
    g.input("1", [0, 0, 0, 0]);
  }
  tick(g, 250);
  assert.ok(g.done);
  assert.deepEqual(g.outcome().winners.sort(), ["0", "1"]);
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
