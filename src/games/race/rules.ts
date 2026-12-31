import * as T from "three";
import type { Input } from "../../types";
const spline = new T.CatmullRomCurve3(
  [
    [-72, 22],
    [-72, -26],
    [-60, -59],
    [-30, -72],
    [-4, -58],
    [20, -30],
    [54, -40],
    [80, -22],
    [76, 12],
    [48, 36],
    [44, 68],
    [16, 84],
    [-16, 68],
    [-51, 66],
    [-72, 45],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
  true,
);
export const length = spline.getLength(),
  laps = 3,
  width = 8;
const count = 512;
const samples = spline.getSpacedPoints(count);
export function wrap(s: number) {
  return ((s % length) + length) % length;
}
export function road(s: number, lane = 0) {
  const t = (wrap(s) * count) / length,
    i = Math.floor(t),
    a = samples[i],
    b = samples[i + 1];
  const prev = samples[(i + count - 1) % count],
    next = samples[(i + 2) % count];
  const u = t - i,
    dx = (b.x - prev.x) * (1 - u) + (next.x - a.x) * u,
    dz = (b.z - prev.z) * (1 - u) + (next.z - a.z) * u;
  const yaw = Math.atan2(-dx, -dz);
  return {
    x: a.x + (b.x - a.x) * u + Math.cos(yaw) * lane,
    z: a.z + (b.z - a.z) * u - Math.sin(yaw) * lane,
    yaw,
  };
}
export const crates = Array.from({ length: 9 }, (_, i) => ({
  s: ((i + 0.55) * length) / 9,
  lane: [-3.5, 3.5, 0][i % 3],
}));
export const strips = [0.14, 0.48, 0.84].map((t, i) => ({
  s: length * t,
  lane: i === 1 ? -4 : 4,
}));
const clamp = (v: number, r: number) => Math.min(r, Math.max(-r, v));
export function race(ids: string[], bots: string[] = []) {
  const players = ids.map((id, i) => ({
    id,
    s: -4 - 5 * Math.floor(i / 2),
    lane: i % 2 ? 2.3 : -2.3,
    speed: 0,
    side: 0,
    steer: 0,
    drift: false,
    charge: 0,
    boost: 0,
    item: "",
    spin: 0,
    finished: false,
    finish: Infinity,
    hit: 0,
  }));
  const inputs = new Map<string, Input>(),
    use = new Set<string>();
  const waits = crates.map(() => 0);
  let melons: { s: number; lane: number; owner: string; time: number }[] = [];
  let ticks = 0,
    limit = 10800;
  const ranked = () =>
    [...players].sort((a, b) => a.finish - b.finish || b.s - a.s);
  const done = () => ticks >= limit || players.every((p) => p.finished);
  function update(dt: number) {
    if (done()) return;
    ticks++;
    for (let k = 0; k < waits.length; k++)
      waits[k] = Math.max(0, waits[k] - dt);
    for (const [i, p] of players.entries()) {
      if (p.finished) continue;
      let [steer, axis, trigger, , drift] = inputs.get(p.id) ?? [0, 0, 0];
      const current = road(p.s),
        ahead = road(p.s + 7);
      const bend = Math.sin(ahead.yaw - current.yaw) / 7;
      const bot = bots.includes(p.id);
      if (bot) {
        const aim = Math.sin(p.s * 0.039 + i) * 2.9;
        steer = clamp((aim - p.lane) * 0.32 + bend * 8, 1);
        axis = -0.76;
        trigger = Number(!!p.item);
        drift = Number(Math.abs(bend) > 0.042);
      }
      const pressed = use.delete(p.id);
      if ((pressed || (bot && trigger)) && p.item && !p.spin) {
        if (p.item === "Turbo") p.boost = 1.75;
        else
          melons.push({ s: p.s + 2.7, lane: p.lane, owner: p.id, time: 2.8 });
        p.item = "";
      }
      p.spin = Math.max(0, p.spin - dt);
      p.boost = Math.max(0, p.boost - dt);
      p.hit = Math.max(0, p.hit - dt);
      if (p.spin) {
        axis = steer = drift = 0;
      }
      const sliding = !!drift && Math.abs(steer) > 0.12 && p.speed > 10;
      if (sliding) p.charge = Math.min(1, p.charge + dt * 1.24);
      else {
        if (p.charge >= 0.7) p.boost = Math.max(p.boost, p.charge * 0.95);
        p.charge = 0;
      }
      p.drift = sliding;
      p.steer = steer;
      const vmax = p.boost ? 35 : bot ? 19.2 + (i % 3) : 24;
      const target = p.boost ? vmax : axis > 0 ? -8 * axis : -axis * vmax;
      p.speed +=
        (target - p.speed) *
        dt *
        (axis * p.speed > 0 ? 4 : p.boost ? 4 : axis ? 1.65 : 2.05);
      // Track-relative motion assists cornering. Curves push fast cars to the outside.
      const lateral =
        steer * Math.min(13, Math.abs(p.speed) * 0.75) * (sliding ? 1.18 : 1) +
        bend * p.speed * p.speed * 0.27;
      p.side += (lateral - p.side) * dt * (sliding ? 4.6 : 9);
      p.lane += p.side * dt;
      if (Math.abs(p.lane) > width - 1.18) {
        p.lane = clamp(p.lane, width - 1.18);
        p.side *= -0.42;
        if (!p.hit) {
          p.speed *= 0.64;
          p.hit = 0.52;
          p.boost = 0;
        }
      }
      const before = p.s;
      p.s = Math.max(
        -25,
        p.s + p.speed * dt * clamp(1 - p.lane * bend * 0.62, 1.23),
      );
      if (p.s >= length * laps) {
        p.finished = true;
        p.finish =
          ticks - (p.s - length * laps) / Math.max(0.00001, p.s - before);
        p.speed = 0;
        p.s = length * laps;
        limit = Math.min(limit, ticks + 1200);
        continue;
      }
      const pos = wrap(p.s);
      for (const pad of strips)
        if (
          Math.abs(pos - pad.s) < 1.9 &&
          Math.abs(p.lane - pad.lane) < 1.94 &&
          p.speed > 0
        )
          p.boost = 1;
      crates.forEach((c, k) => {
        if (
          waits[k] ||
          p.item ||
          Math.abs(c.s - pos) > 1.8 ||
          Math.abs(c.lane - p.lane) > 1.95
        )
          return;
        p.item = (k + Math.floor(p.s / length)) % 2 === 0 ? "Turbo" : "Melon";
        waits[k] = 4;
      });
    }
    for (const m of melons) {
      m.s += dt * 44;
      m.time -= dt;
      for (const p of players) {
        if (
          p.id === m.owner ||
          p.finished ||
          Math.abs(p.lane - m.lane) > 1.75 ||
          Math.abs(wrap(p.s - m.s + length / 2) - length / 2) > 2.6
        )
          continue;
        p.spin = 0.7;
        p.speed *= 0.28;
        p.boost = p.charge = 0;
        m.time = 0;
        break;
      }
    }
    melons = melons.filter((m) => m.time > 0);
    for (let i = 0; i < players.length; i++)
      for (const q of players.slice(i + 1)) {
        const p = players[i];
        if (
          p.finished ||
          q.finished ||
          Math.abs(wrap(p.s - q.s + length / 2) - length / 2) > 3.85 ||
          Math.abs(q.lane - p.lane) > 2.08
        )
          continue;
        const sign = q.lane >= p.lane ? 1 : -1;
        const n = (2.12 - Math.abs(q.lane - p.lane)) * 0.5;
        p.lane = clamp(p.lane - sign * n, 6.82);
        q.lane = clamp(q.lane + sign * n, 6.82);
        p.side = -sign * 4;
        q.side = sign * 4;
      }
  }
  return {
    update,
    onInput(id: string, v: Input) {
      if (v[2] && !inputs.get(id)?.[2]) use.add(id);
      inputs.set(id, v);
    },
    getResults: () => (done() ? ranked().map((p) => p.id) : null),
    snapshot: () => {
      const order = ranked();
      return {
        players: players.map(({ finish, ...p }, i) => ({
          ...p,
          place: order.indexOf(players[i]) + 1,
          lap: Math.max(1, Math.min(laps, 1 + Math.floor(p.s / length))),
        })),
        melons: melons.map((m) => ({ ...m })),
        waits: [...waits],
        seconds: Math.ceil((limit - ticks) / 60),
        time: ticks / 60,
        closing: limit < 10800,
      };
    },
  };
}
export type RaceFrame = ReturnType<ReturnType<typeof race>["snapshot"]>;
