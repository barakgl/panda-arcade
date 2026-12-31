import { test } from "node:test";
import assert from "node:assert/strict";
import { race, length } from "../dist/race.js";
test("two bots finish three laps with unique rankings", () => {
  const g = race(["a", "b"], ["a", "b"]);
  assert.equal(g.getResults(), null);
  for (let i = 0; i < 10800 && !g.getResults(); i++) g.update(1 / 60);
  assert.deepEqual([...g.getResults()].sort(), ["a", "b"]);
  for (const p of g.snapshot().players) {
    assert.ok(p.finished);
    assert.equal(p.s, 3 * length);
    assert.equal(p.lap, 3);
  }
});
test("a stored Turbo is spent once and boosts the car", () => {
  const g = race(["a", "b"]);
  g.onInput("a", [0, -1, 0]);
  for (let i = 0; i < 160 && !g.snapshot().players[0].item; i++)
    g.update(1 / 60);
  assert.equal(g.snapshot().players[0].item, "Turbo");
  g.onInput("a", [0, -1, 1]);
  g.onInput("a", [0, -1, 0]);
  g.update(1 / 60);
  const car = g.snapshot().players[0];
  assert.equal(car.item, "");
  assert.ok(car.boost > 1);
});
test("a charged drift gives a boost on release", () => {
  const g = race(["a", "b"]);
  g.onInput("a", [0, -1, 0]);
  for (let i = 0; i < 48; i++) g.update(1 / 60);
  g.onInput("a", [0.45, -1, 0, 0, 1]);
  for (let i = 0; i < 45; i++) g.update(1 / 60);
  assert.ok(g.snapshot().players[0].charge > 0.7);
  g.onInput("a", [0, -1, 0]);
  g.update(1 / 60);
  assert.ok(g.snapshot().players[0].boost > 0);
});
test("backing over the start does not complete a lap", () => {
  const g = race(["a", "b"]);
  g.onInput("a", [0, 1, 0]);
  for (let i = 0; i < 500; i++) g.update(1 / 60);
  const p = g.snapshot().players[0];
  assert.equal(p.lap, 1);
  assert.ok(p.s < 0);
  assert.equal(g.getResults(), null);
});
