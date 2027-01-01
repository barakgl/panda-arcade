// Original rules only. One resort per server build because the original
// mountain module keeps a single active height field.
import { CARS, trackById } from "original/data.js";
import { buildTrack } from "original/track.js";
import { useMountain } from "original/stages/mountain.js";
import { ORDER, FIRST, enter, pack, lastStage } from "original/stages/index.js";
import { DT, newCar, stepCar, collide, botControl } from "original/physics.js";
import {
  arm,
  after,
  hand,
  target,
  aim,
  fly,
  flying,
  struck,
  asThing,
  bagAt,
  KEEP,
  kick,
  PACE,
  onTheHouse,
} from "original/play.js";

const rnd = (v) => Math.round(v * 1000) / 1000;
const bounded = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
export class Tour {
  constructor(players, route) {
    useMountain(route);
    this.route = route;
    this.T = buildTrack(trackById(route));
    this.seed = Math.floor(Math.random() * 1e6);
    this.time = 0;
    this.cabs = {};
    this.drops = [];
    this.balls = [];
    this.cups = new Map();
    this.seq = 0;
    this.list = players.map(({ id, bot }, slot) => {
      const gear = bot ? (slot % 2 ? "board" : "ski") : null;
      const car = CARS[slot % CARS.length];
      return {
        id,
        slot,
        bot,
        gear,
        car: car.id,
        c: newCar(this.T, car, slot),
        ai: { lane: ((slot % 4) - 1.5) * 0.3, skill: 1, lvl: 1 },
        fin: 0,
        b: arm(
          enter(FIRST, { slot, gear, seed: this.seed, cups: 0, time: 0 }),
          id,
        ),
        keys: [],
        edges: [],
        events: [],
        gap: 0,
      };
    });
  }
  input(id, v) {
    const r = this.list.find((p) => p.id === id);
    if (!r || r.bot || r.fin) return;
    if (v.length === 3) {
      r.auto = false;
      r.edges = [];
      r.boost = false;
      r.put = null;
    }
    for (const i of [2, 3, 4]) if (v[i] && !r.keys[i]) r.edges[i] = true;
    r.keys = v;
  }
  put(id, o) {
    const r = this.list.find((p) => p.id === id);
    if (r && !r.b && o === "throttle") {
      r.auto = !r.auto;
      return;
    }
    if (o === "boost" && r?.b?.stage > 0) {
      r.boost = true;
      return;
    }
    if (
      r?.b?.stage !== -1 ||
      r.b.mode !== "pack" ||
      !o ||
      !bounded(o.i, 6) ||
      !bounded(o.r, 4)
    )
      return;
    if (o.out === true) r.put = { out: true, i: o.i, r: o.r };
    else if (bounded(o.x, 5) && bounded(o.z, 6))
      r.put = { i: o.i, r: o.r, x: o.x, z: o.z };
  }
  progress(r) {
    return r.b ? pack(this.T, r.b)[5] : r.c.total;
  }
  rank() {
    return [...this.list].sort((a, b) =>
      a.fin && b.fin
        ? a.fin - b.fin
        : a.fin
          ? -1
          : b.fin
            ? 1
            : this.progress(b) - this.progress(a),
    );
  }
  step() {
    this.time += DT;
    const lead = Math.max(...this.list.map((r) => this.progress(r)));
    for (const [i, t] of this.cups) if (t <= this.time) this.cups.delete(i);
    this.balls = this.balls.filter((q) => {
      const hit = fly(
        q,
        DT,
        this.list
          .map((r) => r.b)
          .filter((b) => b?.stage === q.stage && !b.done),
        ORDER[q.stage].ground,
      );
      if (hit && hit !== "snow") struck(ORDER[q.stage], hit);
      return !hit;
    });
    const road = this.list.filter((r) => !r.b);
    for (const r of this.list) {
      if (r.fin) continue;
      r.gap = (lead - this.progress(r)) / PACE;
      onTheHouse(r.b || r.c, r.gap, DT);
      if (r.b) this.stage(r);
      else this.drive(r, road);
      r.edges = [];
      r.put = null;
    }
    for (let i = 0; i < road.length; i++)
      for (const o of road.slice(i + 1)) {
        const r = road[i];
        if (o.b || r.b) continue;
        const h = collide(r.c, { ...o.c, mass: o.c.spec.mass });
        if (h) {
          o.c.vx += h.x;
          o.c.vz += h.z;
          if (h.f > 2)
            for (const hit of [o, r]) this.event(hit, { k: "bump", f: h.f });
        }
      }
    if (this.list.some((r) => r.fin && !r.bot)) this.first ??= this.time;
    if (this.list.every((r) => r.fin || r.bot) && this.first)
      this.last ??= this.time;
  }
  drive(r, road) {
    const { c, keys: k, edges: e } = r;
    const u = r.bot
      ? botControl(this.T, c, r.ai)
      : {
          steer: k[0] || 0,
          gas: k[1] < -0.1 || (!!r.auto && !(k[1] > 0.1)),
          brake: k[1] > 0.1 || !!k[4],
        };
    const ahead = road.some((o) => {
      if (o === r) return false;
      const dx = o.c.x - c.x,
        dz = o.c.z - c.z;
      const f = dx * Math.sin(c.h) + dz * Math.cos(c.h);
      return (
        f > 3 &&
        f < 14 &&
        Math.abs(dz * Math.sin(c.h) - dx * Math.cos(c.h)) < 1.6
      );
    });
    c.draft += (Number(ahead) - c.draft) * DT * 2;
    const was = c.boost;
    if (c.cups && (r.bot ? Math.abs(c.loc.p.k) < 0.01 && !c.boost : e[2])) {
      c.cups--;
      c.boost = 1.7 * kick(r.gap);
    }
    stepCar(this.T, c, u);
    if (c.boost > was + 0.3) this.event(r, { k: "boost" });
    if (c.hit) {
      this.event(r, { k: "bump", f: c.hit * 8 });
      c.hit = 0;
    }
    this.T.cups.forEach((p, i) => {
      if (
        !this.cups.has(i) &&
        Math.abs(p.x - c.x) < 1.6 &&
        Math.abs(p.z - c.z) < 1.6
      ) {
        this.cups.set(i, this.time + 4);
        this.event(r, { k: "cup" });
        c.cups = Math.min(3, c.cups + 1);
      }
    });
    if (c.total >= this.T.dist)
      r.b = arm(
        enter(1, { slot: r.slot, gear: r.gear, cups: c.cups, time: this.time }),
        r.id,
      );
  }
  event(r, { k, i, n, f, cup }) {
    r.events.push({ seq: ++this.seq, k, i, n, f, cup });
    if (r.events.length > 4) r.events.shift();
  }
  stage(r) {
    const { b, keys: k, edges: e } = r,
      S = ORDER[b.stage];
    if (!b.gear) {
      if (!e[2] && !e[3] && this.time < 9) return;
      r.gear = b.gear = e[3] ? "board" : "ski";
      e[2] = false;
    }
    const others = this.list
      .filter((o) => o !== r && o.b?.stage === b.stage)
      .map((o) => o.b);
    const env = {
      time: this.time,
      others,
      cabs: this.cabs,
      drops: this.drops.map(asThing),
    };
    const u = r.bot
      ? S.bot(b, r.ai, env)
      : {
          steer: k[0] || 0,
          hold: !!k[3],
          tap: !!e[2],
          boost: !!r.boost || (k[1] < -0.5 && !r.up),
          put: r.put,
        };
    r.boost = false;
    r.up = k[1] < -0.5;
    S.step(b, u, DT, env);
    for (const event of b.ev) {
      if (event.k === "steal" && !this.cabs[event.n])
        this.cabs[event.n] = { id: r.id, at: this.time };
      this.event(r, event);
    }
    b.ev.length = 0;
    after(b, DT);
    const h = hand(b);
    if (e[4] && h?.n) {
      if (h.k === "bag" && !b.up && !b.down) {
        b.bags--;
        this.drops.push({ ...bagAt(b), id: r.id, n: ++this.seq });
        if (this.drops.length > KEEP) this.drops.shift();
      } else if (h.k === "ball") {
        const q = aim(b, target(b, others), S.ground);
        this.balls.push(flying(q.p, q.v, { by: r.id, stage: b.stage }));
        b.balls--;
        b.arm = 0.42;
      }
    }
    if (!b.done) return;
    r.events = [];
    if (b.stage < 0) {
      r.c.cups = b.cups;
      r.b = null;
    } else if (b.stage < lastStage(this.T))
      r.b = arm(
        enter(b.stage + 1, {
          slot: r.slot,
          gear: b.gear,
          cups: b.cups,
          time: this.time,
        }),
        r.id,
      );
    else r.fin = this.time;
  }
  results() {
    if (
      this.time >= 1200 ||
      this.time >= this.last + 7 ||
      this.time >= this.first + 75 ||
      (this.list.every((r) => r.fin) && this.list.every((r) => r.bot))
    )
      return this.rank().map((r) => r.id);
    return null;
  }
  snapshot() {
    const ranking = this.rank();
    return {
      route: this.route,
      seed: this.seed,
      time: rnd(this.time),
      cabs: this.cabs,
      drops: this.drops,
      balls: this.balls,
      hidden: [...this.cups.keys()],
      players: this.list.map((r) => {
        const { b, c, id, slot, car, gear, fin } = r;
        const st = b
          ? pack(this.T, b)
          : [
              c.x,
              c.z,
              c.h,
              c.vx,
              c.vz,
              c.total,
              (c.drift ? 1 : 0) |
                (c.boost ? 2 : 0) |
                (gear === "board" ? 4 : 0),
              c.steer,
              0,
              0,
            ];
        const hud = b
          ? ORDER[b.stage].hud(b)
          : {
              kmh: Math.round(c.speed * 3.6),
              line:
                Math.ceil((this.T.dist - c.total) / 100) / 10 +
                " km to " +
                this.T.def.name,
            };
        const body =
          b?.stage === -1
            ? {
                s: rnd(b.s),
                mode: b.mode,
                found: b.found,
                at: b.at,
                rot: b.rot,
                due: b.due,
                t: rnd(b.t || 0),
                slot,
                seed: this.seed,
                gear,
              }
            : b
              ? { s: rnd(b.s || 0), on: b.on?.id }
              : null;
        return {
          id,
          slot,
          car,
          gear,
          fin: rnd(fin),
          rank: ranking.indexOf(r) + 1,
          st: st.map(rnd),
          body,
          hud,
          events: r.events,
          hand: hand(b),
          cups: (b || c).cups,
          charge: rnd(c.charge),
          auto: r.auto,
          i: c.i,
        };
      }),
    };
  }
}
