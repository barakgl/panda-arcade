// The host runs this encounter at 60 Hz. All positions use the same X,Y plane as the slopes.
const { abs, sign, max, min, sin } = Math,
  round = (n) => Math.round(n * 100) / 100;
export const phases = [
  {
    name: "Snowball siege",
    interval: 3.4,
    tell: 1.15,
    speed: 7.5,
    height: 1.28,
  },
  { name: "Fracture", interval: 3.1, tell: 1, speed: 9, height: 1.36 },
  { name: "Fury", interval: 2.45, tell: 0.85, speed: 13.5, height: 3.55 },
];
const count = (n, dt) => max(0, n - dt);
export function freeze(p) {
  if (p.guard || p.frozen) return;
  p.frozen = 1.85;
  p.v = p.vy = p.boost = p.lock = p.buffer = 0;
  p.points = max(0, p.points - 2);
}
export function thaw(p) {
  p.frozen = 0;
  p.guard = 1.35;
  p.savesReceived++;
}
export class Fight {
  constructor(stage, players) {
    this.cfg = stage.boss;
    this.players = players;
    this.hp = this.cfg.hits;
    this.x = 13;
    this.travel = 0;
    this.open = 0;
    this.hurt = 0;
    this.stun = 0;
    this.stop = 0;
    this.pads = [0, 0];
    this.solo = players.length === 1;
    this.shots = [];
    this.spikes = [];
    this.cycle = 0;
    this.fire = 3.4;
    this.tile = -1;
    this.fracture = 0;
    this.fallAt = 3;
    this.car = null;
    this.cool = 0;
    this.impact = 0;
    this.kind = "";
  }
  get phase() {
    return min(3, 4 - this.hp);
  }
  get pattern() {
    return phases[this.phase - 1];
  }
  get hole() {
    return this.tile >= 0 && this.fracture > 0 && this.fracture <= 2.45
      ? this.cfg.tiles[this.tile]
      : null;
  }
  get warning() {
    return !this.stun && !this.hurt && this.fire <= this.pattern.tell;
  }
  impactAt(kind) {
    this.impact++;
    this.kind = kind;
    this.stop = 4 / 60;
  }
  tick(dt) {
    const b = this;
    for (const key of ["hurt", "open", "cool", "stun", "fracture"])
      b[key] = count(b[key], dt);
    if (!b.fracture) b.tile = -1;
    if (!b.hurt && !b.stun) {
      b.fire -= dt;
      if (!b.warning) {
        b.travel += dt * (0.84 + b.phase * 0.18);
        b.x = 13 + sin(b.travel) * 1.56;
      }
      if (b.fire <= 0) {
        for (const d of [-1, 1]) b.shots.push({ x: b.x, d, phase: b.phase });
        b.fire = b.pattern.interval;
      }
      if (b.phase >= 2 && (b.fallAt -= dt) <= 0) {
        b.tile = b.cycle++ % 2;
        b.fracture = 3.95;
        b.fallAt = b.phase === 2 ? 6.9 : 5.15;
        const targets = b.players.filter((p) => p.seat.online !== false);
        if (targets.length) {
          const first = targets[b.cycle % targets.length];
          b.spikes.push({ x: first.x, delay: 1.45, y: 12 });
          if (b.phase === 3)
            b.spikes.push({ x: 26 - first.x, delay: 1.85, y: 12 });
        }
      }
    }
    for (const o of b.shots) o.x += o.d * phases[o.phase - 1].speed * dt;
    b.shots = b.shots.filter((o) => o.x > -0.6 && o.x < 26.6);
    for (const s of b.spikes) {
      s.delay -= dt;
      if (s.delay < 0) s.y -= dt * 19;
    }
    b.spikes = b.spikes.filter((s) => s.y > -0.6);
    if (b.car) {
      const car = b.car;
      if (car.y > 0) car.y = max(0, car.y - 15 * dt);
      else car.x += dt * car.d * 19;
      if (abs(car.x - b.x) < 2) {
        b.car = null;
        b.stun = 3.1;
        b.fire = b.pattern.tell + 1.25;
        b.shots = [];
        b.impactAt("ram");
      }
    }
  }
  // Resolve occupancy after all movement, so two simultaneous arrivals are order independent.
  resolve(game, dt) {
    const active = this.players.filter((p) => p.seat.online !== false);
    const standing = (p, x, h) =>
      !p.frozen && p.land && abs(p.x - x) < 1.38 && abs(p.y - h) < 0.12;
    this.solo = active.length === 1;
    if (!this.open && !this.hurt) {
      this.cfg.plates.forEach((x, i) => {
        const pressed = active.some((p) => standing(p, x, 2.4));
        this.pads[i] = pressed
          ? this.solo
            ? this.cfg.soloHold
            : 1
          : this.solo
            ? count(this.pads[i], dt)
            : 0;
      });
      if (this.pads.every((n) => n > 0) && active.length) {
        this.open = this.cfg.window;
        this.pads.fill(0);
      }
    } else this.pads.fill(0);
    const driver = active.find((p) => standing(p, this.cfg.summon, 5));
    if (driver && !this.cool && !this.car && !this.hurt) {
      this.cool = this.cfg.carCooldown;
      this.car = { x: 1.85, y: 7, d: 1 };
    }
    for (const p of active) {
      if (p.frozen) continue;
      const dx = p.x - this.x;
      if (abs(dx) < 1.68 && p.before >= 3.38 && p.y <= 3.48 && p.vy < 0) {
        p.vy = this.open ? 12 : 9;
        p.land = false;
        p.spring = true;
        p.coyote = 0;
        p.v = sign(dx || 1) * 6;
        p.lock = 0.18;
        if (this.open && !this.hurt) {
          this.hp--;
          p.points += 50;
          p.hits++;
          this.open = 0;
          this.stun = 0;
          this.hurt = 1.55;
          this.fire = 2.8;
          this.fallAt = 1.6;
          this.car = null;
          this.cool = 0;
          this.shots = [];
          this.spikes = [];
          this.tile = -1;
          this.fracture = 0;
          this.impactAt(this.hp ? "stomp" : "rescue");
          if (!this.hp) {
            game.win = true;
            game.end = 4;
          }
          return;
        }
      } else if (abs(dx) < 1.45 && p.y < 3 && !this.stun && !this.hurt) {
        // The rat's coat deflects skiers, but cannot block the solo route beneath the balconies.
        if (!p.boost && !this.open) {
          p.v = sign(dx || 1) * 6;
          p.lock = 0.12;
        }
      }
      for (const o of this.shots)
        if (
          abs(p.x - o.x) < 1 &&
          p.y >= -0.3 &&
          p.y < phases[o.phase - 1].height
        )
          freeze(p);
      for (const s of this.spikes)
        if (
          s.delay <= 0 &&
          abs(p.x - s.x) < 0.78 &&
          s.y <= p.y + 1.95 &&
          s.y + 0.9 >= p.y
        )
          freeze(p);
    }
  }
  snapshot() {
    const b = this;
    return {
      x: round(b.x),
      hp: b.hp,
      phase: b.phase,
      solo: b.solo,
      pads: b.pads.map(round),
      open: round(b.open),
      stun: round(b.stun),
      hurt: round(b.hurt),
      warn: b.warning ? round(b.fire) : 0,
      shots: b.shots.map((o) => [round(o.x), o.d, o.phase]),
      spikes: b.spikes.map((o) => [round(o.x), round(o.delay), round(o.y)]),
      tile: b.tile,
      fracture: round(b.fracture),
      car: b.car && [round(b.car.x), round(b.car.y)],
      cool: round(b.cool),
      impact: b.impact,
      kind: b.kind,
    };
  }
}
