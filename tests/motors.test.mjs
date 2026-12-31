import { test } from "node:test";
import assert from "node:assert/strict";
import { motors, L, W } from "../dist/motors.js";
import { Room, STEP } from "../dist/room.js";
function tick(g, n) {
  for (let i = 0; i < n; i++) g.update(STEP);
}
test("boost burns fuel, jump lands and neutral input stops fuel use", () => {
  const g = motors(["a", "b"]);
  const initial = g.snapshot().players[0];
  g.onInput("a", [0, -1, 1, 1, 0]);
  tick(g, 12);
  const p = g.snapshot().players[0];
  assert.ok(p.y > 0 && p.z < initial.z);
  assert.ok(Math.abs(p.fuel - 94.6) < 0.001);
  g.onInput("a", [0, 0, 0, 0, 0]);
  tick(g, 100);
  const landed = g.snapshot().players[0];
  assert.equal(landed.y, 0);
  assert.equal(landed.fuel, p.fuel);
});
test("driving across a pad restores fuel and starts a five-second cooldown", () => {
  const g = motors(["a", "b"]);
  g.onInput("a", [1, -1, 1]);
  tick(g, 10);
  g.onInput("a", [0, -1, 1]);
  tick(g, 51);
  assert.ok(g.snapshot().players[0].fuel < 75);
  tick(g, 1);
  assert.equal(g.snapshot().players[0].fuel, 100);
  const pad = g.snapshot().cool.indexOf(5);
  assert.ok(pad >= 0);
  g.onInput("a", [0, 0, 0]);
  tick(g, 270);
  assert.ok(g.snapshot().cool[pad] > 0);
  tick(g, 31);
  assert.equal(g.snapshot().cool[pad], 0);
});
test("a boosted kickoff can score and resets once", () => {
  const g = motors(["a", "b"]);
  g.onInput("a", [0, -1, 1]);
  tick(g, 100);
  assert.deepEqual(g.snapshot().points, [1, 0]);
  g.onInput("a", [0, 0, 0]);
  tick(g, 120);
  assert.equal(g.snapshot().goal, 0);
  assert.equal(g.snapshot().ball.z, 0);
  assert.notEqual(g.snapshot().ball.x, 0);
  tick(g, 6980);
  assert.deepEqual(g.outcome().winners, ["a"]);
  assert.deepEqual(g.getResults(), ["a", "b"]);
});
test("drift increases steering angle and walls contain cars after boost runs out", () => {
  const g = motors(["a", "b"]);
  const initial = g.snapshot().players;
  g.onInput("a", [1, -1, 1, 0, 1]);
  g.onInput("b", [1, -1, 1]);
  tick(g, 25);
  let [p, q] = g.snapshot().players;
  assert.ok(
    Math.abs(p.yaw - initial[0].yaw) > Math.abs(q.yaw - initial[1].yaw),
  );
  g.onInput("a", [0, -1, 1]);
  tick(g, 500);
  p = g.snapshot().players[0];
  assert.ok(Math.abs(p.x) <= W && Math.abs(p.z) <= L);
  assert.ok(p.fuel >= 0 && p.fuel <= 100);
});
test("all games stay available, odd teams are balanced and a draw gives no cups", () => {
  const r = new Room();
  for (const id of "abc") r.join(id, {});
  const send = (t, id) =>
    r.handle("a", { t, id, rev: r.rev, roundId: r.roundId });
  send("start");
  assert.ok(
    ["motors", "football", "lagoon", "rush", "ice"].every((id) =>
      r.state().options.includes(id),
    ),
  );
  send("vote", "motors");
  for (let i = 0; i < 1300; i++) r.tick(STEP);
  assert.equal(r.state().players.length, 4);
  assert.ok(r.state().players[3].bot);
  const g = motors(["a", "b"]);
  tick(g, 7200);
  assert.deepEqual(g.outcome().winners, []);
});
