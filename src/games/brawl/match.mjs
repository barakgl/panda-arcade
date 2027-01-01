import { Game, TOUCH, JUMP, SP, HIT, SKILL, ALT, SHIELD } from "./rules.mjs";
import { arenas, moveDecks } from "./maps.mjs";
import { BrawlScreen } from "./screen.mjs";

// The host simulates every fighter. Clients send button masks, never positions,
// hit results, character attributes, or another player's inputs.
const fields =
  "x y vx vy face damage stocks guard shield inv out stun dodge ground jumps special move age charge used skillCD altCD ward chill fuse reload kos".split(
    " ",
  );
const edgeButtons = JUMP | SP | HIT | SKILL | ALT | SHIELD;
const rounded = (n) => (typeof n === "number" ? Math.round(n * 100) / 100 : n);
export class Brawl {
  id = "brawl";
  title = "Panda Brawl";
  minPlayers = 1;
  maxPlayers = 8;
  events = [];
  serial = 0;
  lastEvent = 0;
  init(ctx, assets, net, players, option) {
    this.players = players;
    this.seats = players.map(() => ({ held: 0, pulse: 0, away: 0 }));
    this.g = new Game((kind, obj, power) => {
      if (!obj) return;
      this.events.push([
        ++this.serial,
        kind,
        rounded(obj.x),
        rounded(obj.y),
        obj.i,
        power,
      ]);
      if (this.events.length > 10) this.events.shift();
    });
    const map = arenas.find((m) => "brawl-" + m.id === option.id);
    const lineup = players.map((p) => p.who - 1);
    this.g.start("fight", lineup, false, map);
    if (!net.authority)
      this.screen = new BrawlScreen(ctx, net, players, this.g, lineup);
  }
  onInput(id, input) {
    const seat = this.seats[this.players.findIndex((p) => p.id === id)];
    if (!seat) return;
    const mask = input[5] ?? 0;
    // A press and release can arrive in the same tick, including during hitstop.
    seat.pulse |= mask & ~seat.held & edgeButtons;
    seat.held = mask;
    if (input.length === 3) seat.pulse = 0;
  }
  update() {
    if (this.screen) return;
    const g = this.g;
    const masks = this.seats.map((s, i) => {
      const player = this.players[i],
        a = g.f[i];
      if (player.bot) return undefined;
      if (!player.online) {
        if (++s.away >= 2400) a.stocks = 0;
        return 0;
      }
      s.away = 0;
      let raw = s.held | s.pulse;
      if (
        raw & TOUCH &&
        s.pulse & JUMP &&
        !a.jumps &&
        a.ground < 0 &&
        a.special
      )
        raw = (raw & ~JUMP) | SP;
      if (!g.freeze) s.pulse = 0;
      return raw;
    });
    g.tick(masks);
    for (const a of g.f)
      if (!a.stocks && a.eliminated === undefined) a.eliminated = g.mapTick;
  }
  getResults() {
    const g = this.g;
    if (g.mode !== "end") return null;
    return [...g.f]
      .sort(
        (a, b) =>
          b.stocks - a.stocks ||
          (b.eliminated ?? 0) - (a.eliminated ?? 0) ||
          a.damage - b.damage ||
          b.kos - a.kos ||
          a.i - b.i,
      )
      .map((a) => this.players[a.i].id);
  }
  snapshot() {
    const g = this.g;
    return {
      tick: g.mapTick,
      clock: g.clock,
      freeze: g.freeze,
      fighters: g.f.map((a) => fields.map((k) => rounded(a[k]))),
      shots: g.shots.map((s) => [
        rounded(s.x),
        rounded(s.y),
        rounded(s.vx),
        rounded(s.vy),
        !!s.ice,
      ]),
      zones: g.zones.map((z) => ({ ...z })),
      events: this.events.slice(),
    };
  }
  receive(frame) {
    const g = this.g;
    if (frame.tick < g.mapTick) return;
    g.clock = frame.clock;
    g.mapTick = frame.tick;
    g.t = frame.tick / 60;
    g.freeze = frame.freeze;
    moveDecks(g);
    frame.fighters.forEach((values, i) => {
      const a = g.f[i],
        x = a.x,
        y = a.y;
      fields.forEach((k, n) => (a[k] = values[n]));
      a.tx = a.x;
      a.ty = a.y;
      if (this.ready && !a.out && Math.hypot(x - a.tx, y - a.ty) < 2.7) {
        a.x = x;
        a.y = y;
      }
    });
    g.shots = frame.shots.map(([x, y, vx, vy, ice]) => ({ x, y, vx, vy, ice }));
    g.zones = frame.zones;
    for (const [id, kind, x, y, i, p] of frame.events)
      if (id > this.lastEvent) {
        if (this.ready)
          this.screen.effect(kind, { x, y, i: i ?? undefined }, p);
        this.lastEvent = id;
      }
    this.ready = true;
  }
  hud(phase, seconds) {
    this.screen?.status(phase, seconds);
  }
  renderScene() {
    this.screen?.draw();
  }
  dispose() {
    this.screen?.dispose();
    this.screen = undefined;
    this.events = [];
  }
}
