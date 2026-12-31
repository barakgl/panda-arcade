import { test } from "node:test";
import assert from "node:assert/strict";
import { football } from "../dist/football.js";
import { Room, STEP } from "../dist/room.js";
for (const ids of [
  ["a", "b", "c", "d"],
  ["a", "b", "c"],
]) {
  test(
    ids.length + " idle players draw after two minutes with no trophies",
    () => {
      const game = football(ids);
      for (let i = 0; i < 7199; i++) game.update(STEP);
      assert.equal(game.getResults(), null);
      game.update(STEP);
      assert.deepEqual(game.getResults(), ids);
      assert.deepEqual(game.outcome().winners, []);
    },
  );
}
test("last touch wins a free-for-all, with one point per goal", () => {
  const g = football(["a", "b", "c"]);
  g.onInput("a", [0, -1, 0]);
  for (let i = 0; i < 80; i++) g.update(STEP);
  g.onInput("a", [0, 0, 0]);
  for (let i = 80; i < 7200; i++) g.update(STEP);
  assert.deepEqual(g.outcome().winners, ["a"]);
  assert.deepEqual(g.snapshot().points, [1, 0, 0]);
});
test("2v2 awards both teammates a trophy before clearing results", () => {
  const r = new Room();
  for (const id of "abcd") r.join(id, {});
  const send = (t, data = {}) =>
    r.handle("a", { t, rev: r.rev, roundId: r.roundId, ...data });
  send("start");
  send("vote", { id: "football" });
  for (let i = 0; i < 20 / STEP && r.phase !== "COUNTDOWN"; i++) r.tick(STEP);
  assert.equal(r.phase, "COUNTDOWN");
  for (let second = 20; second > 0; second--) {
    assert.equal(r.state().seconds, second);
    assert.equal(r.state().frame.seconds, 120);
    for (let i = 0; i < 1 / STEP; i++) r.tick(STEP);
  }
  assert.equal(r.phase, "PLAYING");
  for (let i = 0; i < 7200; i++) {
    if (i < 100) send("i", { v: i < 22 ? [1, 0, 0] : [0, -1, 0] });
    r.tick(STEP);
  }
  assert.equal(r.phase, "RESULTS");
  assert.deepEqual(r.state().outcome.winners, ["a", "c"]);
  assert.deepEqual(
    r.online().map((p) => p.score),
    [1, 0, 1, 0],
  );
  for (let i = 0; i < 430; i++) r.tick(STEP);
  assert.equal(r.state().outcome, undefined);
});
