import { Room, STEP } from "../dist/tour/room.js";
import { Tour } from "../dist/tour/tour.js";
import assert from "node:assert/strict";
import test from "node:test";

for (const route of [
  "tignes",
  "mayrhofen",
  "livigno",
  "chamonix",
  "huez",
  "valthorens",
]) {
  test(route + " takes both racers to the hotel", () => {
    const random = Math.random;
    let seed = 113;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    try {
      const tour = new Tour(
        [
          { id: "a", bot: true },
          { id: "b", bot: true },
        ],
        route,
      );
      const seen = { a: [], b: [] };
      for (let t = 0; t < 90000 && !tour.results(); t++) {
        if (t % 30 === 0)
          for (const { id, st } of tour.snapshot().players) {
            assert.equal(st.length, 10);
            assert.ok(st.every(Number.isFinite), JSON.stringify(st));
            if (seen[id].at(-1) !== st[8]) seen[id].push(st[8]);
          }
        tour.step();
      }
      const ranking = tour.results();
      assert.deepEqual([...ranking].sort(), ["a", "b"]);
      for (const p of tour.snapshot().players) {
        assert.deepEqual(seen[p.id], [-1, 0, 1, 2, 3]);
        assert.ok(p.fin > 0, "stalled " + JSON.stringify(p));
      }
      assert.equal(ranking[0], tour.rank()[0].id);
      console.log(route, Math.round(tour.time), "seconds");
    } finally {
      Math.random = random;
    }
  });
}
test("gear choice, bounded actions and brake release", () => {
  const race = new Tour([{ id: "me" }], "tignes");
  race.input("me", [0, 0, 0, 1]);
  race.step();
  const r = race.list[0];
  assert.equal(r.gear, "board");
  r.b.mode = "pack";
  race.put("me", { i: -1, r: 0, x: 0, z: 0 });
  assert.equal(r.put, null);
  race.put("me", { i: 0, r: 0, x: 0, z: 0 });
  assert.equal(r.put.i, 0);
  r.b = null;
  race.input("me", [0, -1, 0, 0, 0]);
  for (let t = 0; t < 190; t++) race.step();
  assert.ok(r.c.speed > 13);
  race.input("me", [1, -1, 0, 0, 1]);
  for (let t = 0; t < 8; t++) race.step();
  assert.ok(r.c.drift);
  race.input("me", [0, 0, 0]);
  race.step();
  assert.equal(r.c.drift, 0);
  race.put("me", "throttle");
  assert.equal(r.auto, true);
  race.input("me", [0, 0, 0]);
  assert.equal(r.auto, false);
});
test("Arcade vote, race, trophies and return to the lobby", () => {
  const room = new Room();
  for (const id of ["a", "b"])
    assert.ok(room.join(id, { name: id, who: id === "a" ? 1 : 2 }));
  const act = (t, id) =>
    room.handle("a", { t, id, rev: room.rev, roundId: room.roundId });
  act("start");
  assert.equal(room.state().seconds, 20);
  act("vote", "tour");
  // Use the original bots to drive both seats through the real room loop.
  for (const p of room.people.values()) p.bot = true;
  const phases = [];
  let previous = "";
  for (let i = 0; i < 80000; i++) {
    room.tick(STEP);
    if (previous === room.phase) continue;
    previous = room.phase;
    phases.push(previous);
    if (previous === "LOADING")
      assert.equal(room.state().frame.players[0].st[8], -1);
    if (previous === "RESULTS") {
      assert.equal(room.ranking.length, 2);
      assert.equal(room.people.get(room.ranking[0]).score, 1);
      assert.equal(room.game, undefined);
    }
    if (previous === "LOBBY") break;
  }
  assert.deepEqual(phases, [
    "VOTING",
    "LOADING",
    "COUNTDOWN",
    "PLAYING",
    "RESULTS",
    "LOBBY",
  ]);
  assert.equal(
    room.state().players.reduce((sum, p) => sum + p.score, 0),
    1,
  );
});
