import { test } from "node:test";
import assert from "node:assert/strict";
import { Room, STEP } from "../dist/room.js";
import { createGame } from "../dist/rules.js";
function advance(r, seconds) {
  for (let i = 0; i < Math.ceil(seconds / STEP); i++) r.tick(STEP);
}
function packet(r, t, data = {}) {
  return { t, roundId: r.roundId, rev: r.rev, ...data };
}
function lobby() {
  const r = new Room();
  for (const id of ["a", "b"]) assert.ok(r.join(id, { name: id }));
  return r;
}
test("movement is integrated, results rank both players and reset", () => {
  const g = createGame(["a", "b"]);
  const start = g.snapshot();
  g.onInput("a", [1, 0, 0]);
  for (let i = 0; i < 30; i++) g.update(STEP);
  assert.ok(g.snapshot().players[0].x > start.players[0].x);
  assert.ok(g.snapshot().radius < start.radius);
  for (let i = 0; i < 2400; i++) g.update(STEP);
  assert.deepEqual(g.getResults(), ["b", "a"]);
});
test("only the host can start, votes tie, readiness gated by round and phase", () => {
  const r = lobby();
  const start = packet(r, "start");
  r.handle("b", start);
  assert.equal(r.phase, "LOBBY");
  r.handle("a", start);
  r.handle("a", start);
  assert.equal(r.roundId, 1);
  r.handle("a", packet(r, "vote", { id: "rush" }));
  r.handle("b", packet(r, "vote", { id: "ice" }));
  assert.equal(r.state().seconds, 20);
  advance(r, 19);
  assert.equal(r.phase, "VOTING");
  assert.equal(r.state().seconds, 1);
  advance(r, 4);
  assert.equal(r.phase, "LOADING");
  assert.equal(r.ties.length, 2);
  r.handle("b", { ...packet(r, "ready"), roundId: 0 });
  r.handle("a", packet(r, "ready"));
  advance(r, 1);
  assert.equal(r.phase, "LOADING");
  r.handle("b", packet(r, "ready"));
  r.tick(STEP);
  assert.equal(r.phase, "COUNTDOWN");
  assert.equal(r.state().seconds, 3);
  advance(r, 2);
  assert.equal(r.state().seconds, 1);
  r.handle("a", packet(r, "i", { v: [1, 0, 1] }));
  assert.equal(r.last.size, 0);
  advance(r, 1);
  assert.equal(r.phase, "PLAYING");
  r.handle("a", { ...packet(r, "i", { v: [1, 1, 1] }), roundId: 0 });
  assert.equal(r.last.size, 0);
  r.handle("a", packet(r, "i", { v: [Infinity, 88, 1] }));
  assert.equal(r.last.size, 1);
  r.connect("a", false);
  assert.equal(r.last.size, 0);
  assert.equal(r.host, "b");
  r.connect("a", true);
  assert.equal(r.people.get("a").name, "a");
  for (let i = 0; i < 4000 && r.phase === "PLAYING"; i++) r.tick(STEP);
  assert.equal(r.phase, "RESULTS");
  assert.equal(r.last.size, 0);
  assert.equal(
    r.online().reduce((n, p) => n + p.score, 0),
    1,
  );
  advance(r, 7.1);
  assert.equal(r.phase, "LOBBY");
});
test("loading times out and offline slots expire after forty seconds", () => {
  const r = lobby();
  r.handle("a", packet(r, "start"));
  advance(r, 30);
  assert.equal(r.phase, "COUNTDOWN");
  r.connect("b", false);
  advance(r, 39);
  assert.ok(r.people.has("b"));
  advance(r, 1.1);
  assert.ok(!r.people.has("b"));
});
test("bounded profile and capacity", () => {
  const r = lobby();
  r.handle(
    "b",
    packet(r, "look", { look: { name: "<b>test", scarf: -1, hat: 900 } }),
  );
  assert.equal(r.people.get("b").name, "btest");
  assert.equal(r.people.get("b").hat, 0);
  for (let i = 0; i < 6; i++) assert.ok(r.join(String(i), {}));
  assert.equal(r.join("extra", {}), false);
});
test("cardboard cast is bounded, distinct on join and stays on reconnect", () => {
  const room = new Room();
  room.join("a", { who: 9, suit: 3, hat: 4, scarf: 5 });
  room.join("b", { who: 9 });
  assert.notEqual(room.people.get("b").who, 9);
  room.connect("a", false);
  room.connect("a", true);
  const { who, suit, hat, scarf } = room.people.get("a");
  assert.deepEqual([who, suit, hat, scarf], [9, 3, 4, 5]);
  room.handle("a", packet(room, "look", { look: { who: 42, suit: -1 } }));
  assert.equal(room.people.get("a").who, 1);
  assert.equal(room.people.get("a").suit, 0);
});
import { isAvatar } from "../dist/room.js";
test("selfies accept only a fixed-size crop or removal", () => {
  const validBase64 = Buffer.alloc(18432).toString("base64");
  assert.equal(isAvatar(""), true);
  assert.equal(isAvatar(validBase64), true);
  assert.equal(isAvatar(validBase64.slice(0, -1)), false);
  assert.equal(isAvatar("!" + validBase64.slice(1)), false);
  assert.equal(isAvatar("invalidstring"), false);
  const r = lobby();
  assert.ok(r.setPhoto("a", validBase64));
  assert.ok(!JSON.stringify(r.state()).includes(validBase64));
  assert.ok(!r.setPhoto("stranger", validBase64));
  r.connect("a", false);
  advance(r, 41);
  assert.equal(r.photos.size, 0);
});
