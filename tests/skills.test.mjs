import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../dist/rules.js";
import { football } from "../dist/football.js";

function tick(g, n) {
  for (let i = 0; i < n; i++) g.update(1 / 60);
}
test("rapids costs a life per fall and gives protection on return", () => {
  const g = createGame(["a", "b"], "lagoon");
  assert.equal(g.snapshot().players[0].lives, 3);
  g.onInput("a", [0, 1, 0]);
  tick(g, 120);
  assert.equal(g.snapshot().players[0].lives, 2);
  g.onInput("a", [0, 0, 0]);
  tick(g, 20);
  assert.ok(g.snapshot().players[0].grace > 0);
  tick(g, 465);
  assert.ok(g.snapshot().warning);
  const before = g.snapshot().radius;
  tick(g, 60);
  assert.ok(g.snapshot().radius < before - 1);
});
test("players spawn clear of moving bumpers in every arena", () => {
  for (const mode of ["lagoon", "ice", "rush"]) {
    for (let n = 2; n <= 8; n++) {
      const g = createGame(Array.from("abcdefgh".slice(0, n)), mode);
      tick(g, 1);
      assert.equal(g.snapshot().hits, 0);
    }
  }
});
test("a well-timed guard stuns the incoming rival", () => {
  const g = createGame(["a", "b"]);
  g.onInput("a", [0, -1, 0]);
  g.onInput("b", [0, 1, 0]);
  tick(g, 45);
  g.onInput("a", [0, 0, 0, 1]);
  tick(g, 30);
  const [guard, attacker] = g.snapshot().players;
  assert.ok(guard.guard > 0);
  assert.ok(attacker.stun > 0);
});
test("guard expires and holding it cannot auto-parry", () => {
  const g = createGame(["a", "b"]);
  g.onInput("a", [0, 0, 0, 1]);
  tick(g, 1);
  assert.ok(g.snapshot().players[0].guard > 0);
  tick(g, 60);
  const p = g.snapshot().players[0];
  assert.equal(p.guard, 0);
  assert.ok(p.guardCool > 0);
  tick(g, 102);
  assert.equal(g.snapshot().players[0].guard, 0);
});
test("a quick guard tap between two physics steps still counts", () => {
  const g = createGame(["a", "b"]);
  g.onInput("a", [0, 0, 0, 1]);
  g.onInput("a", [0, 0, 0, 0]);
  tick(g, 1);
  assert.ok(g.snapshot().players[0].guard > 0);
});
test("a quick diagonal release targets the open teammate", () => {
  const g = football(["a", "b", "c", "d"]);
  g.onInput("a", [1, 0, 0, 1]);
  tick(g, 18);
  g.onInput("a", [0, -1, 0, 1]);
  tick(g, 40);
  assert.equal(g.snapshot().owner, "a");
  g.onInput("a", [1, 1, 0, 0]);
  tick(g, 1);
  const { ball } = g.snapshot();
  assert.ok(ball.vx > 0 && ball.vz > 2 * ball.vx);
});
test("capture, charge and release an aimed shot", () => {
  const g = football(["a", "b"]);
  g.onInput("a", [0, -1, 0, 1]);
  tick(g, 42);
  assert.equal(g.snapshot().owner, "a");
  g.onInput("a", [0, 0, 0, 1]);
  tick(g, 57);
  assert.ok(g.snapshot().players[0].charge > 0.9);
  g.onInput("a", [1, 0, 0, 0]);
  tick(g, 1);
  const f = g.snapshot();
  assert.equal(f.owner, "");
  assert.ok(f.ball.vx > 22);
  assert.equal(f.ball.vz, 0);
});
test("dashing through a carrier steals the ball", () => {
  const g = football(["a", "b"]);
  g.onInput("a", [0, -1, 0, 1]);
  tick(g, 42);
  g.onInput("a", [0, 0, 0, 1]);
  g.onInput("b", [0, 1, 0]);
  tick(g, 38);
  assert.equal(g.snapshot().owner, "a");
  g.onInput("b", [0, 1, 1]);
  tick(g, 9);
  assert.equal(g.snapshot().owner, "");
  assert.ok(g.snapshot().ball.vz > 0);
});
