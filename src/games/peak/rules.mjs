import stages from "./stages.json" with { type: "json" };
export { stages };
const { abs, min, max, sin, sign } = Math;
export const clamp = (n, a, b) => max(a, min(n, b));
export function ground(s, x) {
  const p = s.terrain;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1],
      [c, d] = p[i];
    if (x <= c) return b + (d - b) * clamp((x - a) / (c - a), 0, 1);
  }
  return p.at(-1)[1];
}
export function lift([x, y, w, dx, dy], time) {
  return [x + sin(time * 1.8) * dx, y + sin(time * 2.2) * dy, w];
}
export function snow(s, x, t) {
  const a = x - ((t * 5 + x) % 14);
  return [a, ground(s, a) + 0.75];
}
export function barrel(s, x, t) {
  const age = (t + x) % 4;
  const a = x - age * 5.3;
  return [
    a,
    max(ground(s, a) + 0.68, ground(s, x) + 4.6 + age * 2 - age * 7),
    age,
  ];
}
const round = (n) => Math.round(n * 100) / 100;
const inside = (x, [a, b]) => x > a && x < b;
function spawn(p, x, y) {
  Object.assign(p, {
    x,
    y,
    v: 0,
    vy: 0,
    land: true,
    face: 1,
    coyote: 0,
    buffer: 0,
    wall: 0,
    boost: 0,
    lock: 0,
    spring: false,
    ride: -1,
    guard: 1.1,
    stun: 0,
  });
}
export class Adventure {
  constructor(players, choice) {
    this.campaign = choice === "peak-story";
    this.people = players.map(({ id }) => ({ id, points: 0, hits: 0 }));
    this.start(
      this.campaign ? 0 : stages.findIndex((s) => "peak-" + s.id === choice),
    );
  }
  start(index) {
    this.index = index;
    const s = (this.s = stages[index]);
    this.time = 0;
    this.limit = s.seconds;
    this.wait = 0;
    this.done = false;
    this.broken = 0;
    this.ice = 0;
    this.crumble = (s.bridges || []).map(() => 0);
    this.arrived = 0;
    this.win = false;
    this.end = 0;
    this.boss = {
      x: 13,
      hp: s.boss?.hits ?? 0,
      hurt: 0,
      next: 3,
      shots: [],
      drop: 0,
      carAt: 9,
    };
    this.people.forEach((p, i) => {
      Object.assign(p, {
        axis: 0,
        jump: false,
        dash: false,
        push: false,
        cool: 0,
        finish: 0,
        flag: 0,
        cocoa: 0,
        car: 0,
        items: 0,
        boxes: 0,
        cups: 0,
        falls: 0,
      });
      spawn(p, s.boss ? (i % 2 ? 21 : 5) : 1 + (i % 4) * 0.75, 0);
    });
  }
  input(id, v) {
    const [axis, , jump, dash] = v;
    const p = this.people.find((q) => q.id === id);
    if (!p || this.done || this.end || this.wait) return;
    p.axis = clamp(axis, -1, 1);
    if (jump && !p.jump) p.buffer = 0.12;
    if (dash && !p.dash) p.push = true;
    p.jump = !!jump;
    p.dash = !!dash;
  }
  step(dt) {
    if (this.done) return;
    if (this.wait > 0) {
      this.wait = max(0, this.wait - dt);
      return;
    }
    if (this.end) {
      this.end -= dt;
      if (this.end <= 0) {
        if (this.win && this.campaign && this.index < 3) {
          this.start(this.index + 1);
          this.wait = 3;
        } else {
          this.done = true;
          this.end = 0;
        }
      }
      return;
    }
    const s = this.s;
    this.time += dt;
    if (s.boss) this.moveBoss(dt);
    for (const p of this.people) if (!p.finish && !this.end) this.move(p, dt);
    if (
      !this.end &&
      (this.time >= this.limit || this.arrived === this.people.length)
    ) {
      this.win = this.arrived > 0;
      this.end = 2.4;
    }
  }
  moveBoss(dt) {
    const b = this.boss,
      c = this.s.boss;
    b.hurt = max(0, b.hurt - dt);
    if (!b.hurt) {
      b.travel = (b.travel || 0) + dt;
      b.x = 13 + sin(b.travel * c.speed) * c.range;
    }
    if (this.time >= b.next) {
      const n = Math.floor(b.next / c.fire);
      for (const dir of [-1, 1]) b.shots.push([b.x, 0, dir, n % 2]);
      b.next += c.fire - 0.24 * (c.hits - b.hp);
    }
    for (const o of b.shots) {
      o[0] += dt * o[2] * (o[3] ? 7 : 8.6);
      o[1] = 0.68 + (o[3] ? abs(sin(this.time * 4)) * 0.95 : 0);
    }
    b.shots = b.shots.filter((o) => o[0] > -1 && o[0] < this.s.finish + 1);
    if (this.time >= b.carAt) {
      b.drop =
        c.carSpots[Math.floor(this.time / c.carEvery) % c.carSpots.length];
      b.carAt += c.carEvery;
    }
  }
  hurt(p, dir) {
    if (p.guard > 0 || p.boost > 0) return;
    p.guard = 1.55;
    p.stun = 0.39;
    p.lock = 0;
    p.v = dir * 6;
    p.vy = 6;
    p.land = false;
    p.ride = -1;
    p.points = max(0, p.points - 2);
  }
  bossContact(p, oldY) {
    const b = this.boss,
      s = this.s,
      c = s.boss;
    if (b.drop && abs(p.x - b.drop) < 1.45 && p.y < 2) {
      p.car = c.carDuration;
      b.drop = 0;
      p.cool = 0;
    }
    const dx = p.x - b.x;
    if (!b.hurt && abs(dx) < (p.car ? 2.6 : 1.7)) {
      if (
        (oldY >= 3.45 && p.y <= 3.52 && p.vy < 0) ||
        (p.car && p.boost && p.y < 3)
      ) {
        p.points += 50;
        p.hits++;
        b.hp--;
        b.hurt = 1.75;
        p.boost = 0;
        p.v = sign(dx || 1) * 6;
        p.vy = 11;
        p.land = false;
        p.guard = 1.2;
        p.ride = -1;
        if (!b.hp) {
          this.win = true;
          this.end = 4;
          b.shots = [];
        }
      } else if (p.y < 3.1) this.hurt(p, sign(dx || 1));
    }
    for (const [x, y, dir] of b.shots)
      if (abs(x - p.x) < 1 && p.y < y + 0.56) this.hurt(p, dir);
  }
  move(p, dt) {
    const s = this.s,
      x = p.x,
      y = p.y;
    for (const key of [
      "stun",
      "guard",
      "cocoa",
      "boost",
      "cool",
      "lock",
      "car",
    ])
      p[key] = max(0, p[key] - dt);
    const car = this.index === 2 || p.car > 0,
      speed = car ? 11.95 : p.cocoa ? 9.7 : 6.65;
    if (p.axis && !p.boost && !p.stun && !p.lock) p.face = sign(p.axis);
    if (p.push && !p.cool && !p.stun) {
      p.boost = car ? 0.4 : 0.235;
      p.cool = car ? 1.55 : 0.94;
    }
    p.push = false;
    if (p.land) p.coyote = 0.1 + dt;
    if (p.buffer > 0 && !p.stun && (p.coyote > 0 || p.wall)) {
      p.vy = car ? 13.25 : 12.8;
      if (p.wall && !p.land) {
        p.v = p.wall * 8;
        p.face = p.wall;
        p.lock = 0.25;
      }
      p.buffer = p.coyote = 0;
      p.land = false;
      p.ride = -1;
    }
    p.buffer = max(0, p.buffer - dt);
    p.coyote = max(0, p.coyote - dt);
    if (!p.stun && !p.lock) {
      const target = p.boost ? p.face * speed * 1.8 : p.axis * speed;
      p.v += clamp(target - p.v, -dt * (car ? 35 : 61), dt * (car ? 35 : 61));
    }
    if (p.ride >= 0) {
      const r = s.lifts[p.ride];
      p.x += lift(r, this.time)[0] - lift(r, this.time - dt)[0];
    }
    p.x = clamp(p.x + p.v * dt, 0.5, s.finish);
    const wind = s.gusts?.some((r) => inside(p.x, r));
    const gravity =
      (!p.jump && p.vy > 0 && !p.lock && !p.spring ? 51 : 25) - (wind ? 11 : 0);
    p.vy = max(-22, p.vy - dt * gravity);
    p.y += dt * p.vy;
    p.wall = 0;
    // One-way tower faces leave the piste open beneath the upper gem route.
    for (const [a, b] of s.towers || []) {
      if (p.y <= 0.1 + ground(s, p.x) || p.y >= ground(s, p.x) + 4.4) continue;
      for (const edge of [a, b]) {
        const side = edge === a ? 1 : -1;
        if ((x - edge) * side >= 0 && (p.x - edge) * side <= 0.38) {
          p.wall = side;
          p.x = edge + 0.38 * side;
          p.v = 0;
          p.vy = max(p.vy, -3);
        }
      }
    }
    const h = ground(s, p.x),
      gap = s.gaps.some((r) => inside(p.x, r));
    const bridge = s.bridges?.findIndex((r) => inside(p.x, r)) ?? -1;
    const intact =
      bridge >= 0 &&
      (!this.crumble[bridge] ||
        this.time - this.crumble[bridge] < 0.98 ||
        this.time - this.crumble[bridge] > 4.6);
    let floor = -Infinity,
      ride = -1;
    if (
      (!gap || intact) &&
      (p.land || y >= ground(s, x) - 0.13) &&
      p.y <= h + 0.06 &&
      p.vy <= 0
    )
      floor = h;
    function platform([cx, cy, w], i) {
      if (
        abs(p.x - cx) < w / 2 + 0.14 &&
        y >= cy - 0.1 &&
        p.y <= cy + 0.08 &&
        p.vy <= 0 &&
        cy > floor
      ) {
        floor = cy;
        ride = i;
      }
    }
    for (const d of s.decks || []) platform(d, -1);
    s.lifts?.forEach((l, i) => platform(lift(l, this.time), i));
    p.land = floor !== -Infinity;
    p.ride = ride;
    if (p.land) {
      p.y = floor;
      p.vy = 0;
      p.spring = false;
      if (
        intact &&
        floor === h &&
        (!this.crumble[bridge] || this.time - this.crumble[bridge] > 4.6)
      )
        this.crumble[bridge] = this.time;
      const ramp = s.ramps?.some((a) => x < a && p.x >= a);
      if (
        floor === h &&
        (ramp || s.springs?.some((a) => abs(p.x - a) < 0.76))
      ) {
        p.vy = ramp ? 19.6 : 18.65;
        p.spring = true;
        p.land = false;
        p.coyote = 0;
        if (ramp) {
          p.v = max(15.4, p.v);
          p.lock = 1.43;
        }
      }
      if (!gap && floor === h)
        for (const a of s.flags) if (p.x >= a) p.flag = max(a, p.flag);
    }
    if (p.y < h - 4.2) {
      const a = p.flag || 1;
      spawn(p, a, ground(s, a));
      p.points = max(0, p.points - 4);
      p.falls++;
      return;
    }
    const near = (a, r = 1) => abs(p.x - a) < r && p.y < ground(s, a) + 1.75;
    s.gems?.forEach(([a, d, ice], i) => {
      if (ice !== undefined && !(this.ice & (1 << ice))) return;
      if (
        !(p.items & (1 << i)) &&
        abs(p.x - a) < 0.85 &&
        abs(p.y + 1 - ground(s, a) - d) < 1.3
      ) {
        p.items |= 1 << i;
        p.points += 5;
      }
    });
    s.crates?.forEach((a, i) => {
      if (
        !(p.boxes & (1 << i)) &&
        near(a) &&
        (p.boost || (p.vy < 0 && p.y > h + 0.35))
      ) {
        p.boxes |= 1 << i;
        p.points += 10;
        p.cool = 0;
        if (!p.boost) {
          p.vy = 9;
          p.land = false;
          p.spring = true;
        }
      }
    });
    s.cocoa?.forEach((a, i) => {
      if (!(p.cups & (1 << i)) && near(a)) {
        p.cups |= 1 << i;
        p.cocoa = 6;
      }
    });
    s.ice?.forEach((a, i) => {
      if (this.ice & (1 << i) || !near(a)) return;
      if (p.cocoa) {
        this.ice |= 1 << i;
        p.points += 10;
      } else if (x < a) {
        p.x = a - 1;
        p.v = 0;
      }
    });
    s.barriers?.forEach((a, i) => {
      if (this.broken & (1 << i) || !near(a, 1.65)) return;
      if (p.boost || abs(p.v) > 11) {
        this.broken |= 1 << i;
        p.points += p.boost ? 10 : 3;
        if (!p.boost) p.v *= 0.35;
      } else if (x < a) {
        p.x = a - 1.66;
        p.v = 0;
      }
    });
    if (p.boost && this.index === 2)
      for (const q of this.people) {
        if (
          q !== p &&
          !q.finish &&
          abs(q.x - p.x) < 2.8 &&
          abs(q.y - p.y) < 1.5 &&
          (q.x - p.x) * p.face > 0
        )
          this.hurt(q, p.face);
      }
    const collide = ([a, b]) => {
      if (abs(p.x - a) < 1.03 && abs(p.y + 0.8 - b) < 1.28) this.hurt(p, -1);
    };
    for (const a of s.snowballs || []) collide(snow(s, a, this.time));
    for (const a of s.ambush || []) collide(barrel(s, a, this.time));
    if (s.boss) this.bossContact(p, y);
    else if (p.x >= s.finish) {
      p.finish = ++this.arrived;
      p.points += max(20, 65 - p.finish * 5);
      this.limit = min(this.limit, this.time + 16);
    }
  }
  snapshot() {
    // Rider tuple: x, y, facing, vx, vy, points, gems/crates/cocoa masks, cooldown,
    // dash, cocoa, immunity, car time, finish order, falls, boss hits.
    const b = this.boss;
    return {
      stage: this.index,
      time: round(this.time),
      left: Math.ceil(max(0, this.limit - this.time)),
      wait: Math.ceil(this.wait),
      end: round(this.end),
      win: this.win,
      broken: this.broken,
      ice: this.ice,
      crumble: this.crumble.map(round),
      boss: this.s.boss
        ? [
            round(b.x),
            b.hp,
            round(b.hurt),
            b.drop,
            round(b.next - this.time),
            b.shots.map(([x, y, , k]) => [round(x), round(y), k]),
          ]
        : null,
      riders: this.people.map((p) => [
        round(p.x),
        round(p.y),
        p.face,
        round(p.v),
        round(p.vy),
        p.points,
        p.items,
        p.boxes,
        p.cups,
        round(p.cool),
        round(p.boost),
        round(p.cocoa),
        round(p.guard),
        round(p.car),
        p.finish,
        p.falls,
        p.hits,
      ]),
    };
  }
  ranking() {
    return [...this.people].sort(
      (a, b) => b.points - a.points || b.x - a.x || a.falls - b.falls,
    );
  }
  outcome() {
    const list = this.ranking(),
      best = list[0],
      rescue = this.s.boss && this.win;
    return {
      winners: rescue ? list.map((p) => p.id) : this.win ? [best.id] : [],
      summary: rescue
        ? "Princess Nurit rescued!"
        : this.win
          ? "Peak champion · " + best.points + " pts"
          : "Time’s up · Try again",
      goals: Object.fromEntries(list.map((p) => [p.id, p.points])),
    };
  }
}
