import { arenas, moveDecks, terrain, ventPhase } from "./maps.mjs";
import {
  heroes,
  activate,
  activateAlt,
  advanceZones,
  botsUse,
  driveSkill,
  nearest,
  skillAttack,
} from "./heroes.mjs";
import { basicAttack } from "./moves.mjs";
// One fixed 60 Hz tick. No renderer, clocks, or DOM in the simulation.
export const LEFT = 1,
  RIGHT = 2,
  JUMP = 4,
  HIT = 8,
  SP = 16,
  SHIELD = 32,
  DOWN = 64,
  SKILL = 128,
  TOUCH = 256,
  WALK = 512,
  ALT = 1024;
const { abs, min, max, hypot } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const spans = { alt: 20, load: 99, rise: 34, throw: 26 };

const timers = [
  "stun",
  "heat",
  "inv",
  "cool",
  "drop",
  "dodge",
  "jumpBuffer",
  "reload",
  "skillCD",
  "altCD",
  "altBuffer",
  "chill",
  "ward",
  "skillBuffer",
  "hitBuffer",
  "rescueBuffer",
];
const alive = (a) => a.stocks > 0 && !a.out;
const begin = (a, move) => {
  a.move = move;
  a.age = 0;
  a.used = 0;
};
export class Game {
  constructor(fx = () => {}) {
    this.fx = fx;
    this.t = 0;
    this.seed = 775;
    this.start("menu");
  }
  random() {
    return (
      (this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0) /
      4294967296
    );
  }
  start(
    mode = "fight",
    lineup = [0, 1, 2, 3],
    practice = false,
    arena = arenas[0],
  ) {
    this.arena = arena;
    this.platforms = arena.decks.map((p) => p.slice());
    this.mapTick = 0;
    this.practice = practice;
    this.zones = [];
    this.mode = mode;
    this.win = -1;
    this.clock = 10800;
    this.count = 170;
    this.freeze = 0;
    this.shots = [];
    this.f = Array.from({ length: lineup.length }, (_, i) => {
      let x =
        mode === "menu"
          ? (i - 1.5) * 3.61
          : practice
            ? [-1.7, 0.57, -5.8, 5.8][i]
            : (i - (lineup.length - 1) / 2) *
              Math.min(5.6, (arena.decks[0][2] * 2 - 2) / (lineup.length - 1));
      return {
        i,
        hero: heroes[lineup[i]],
        skillCD: 0,
        altCD: 0,
        altBuffer: 0,
        ward: 0,
        chill: 0,
        fuse: 0,
        target: -1,
        skillBuffer: 0,
        hitBuffer: 0,
        rescueBuffer: 0,
        x,
        y: 0,
        vx: 0,
        vy: 0,
        stocks: 3,
        damage:
          practice && i === 0 && heroes[lineup[i]].id === "medic" ? 40 : 0,
        inv: 0,
        shield: false,
        guard: 100,
        face: x < 0 ? 1 : -1,
        jumps: 2,
        ground: 0,
        stun: 0,
        drop: 0,
        cool: 0,
        special: true,
        move: "",
        age: 0,
        charge: 0,
        used: 0,
        held: 0,
        jumpBuffer: 0,
        dodge: 0,
        reload: 0,
        last: -1,
        kos: 0,
        out: 0,
        ai: 0,
        wish: 0,
      };
    });
  }
  brain(a) {
    let best = Infinity,
      target = a;
    for (const b of this.f) {
      if (b === a || !alive(b)) continue;
      const d = hypot(a.x - b.x, a.y - b.y) + b.inv * 0.04;
      if (d < best) {
        best = d;
        target = b;
      }
    }
    const x = target.x - a.x,
      y = target.y - a.y;
    let v = 0;
    if (this.arena.id === "ridge" && abs(a.x) > 7.9 && a.y < 1.45) {
      v = a.x > 0 ? LEFT : RIGHT;
      if (a.vy < 0 && a.y < 0.38) v |= a.jumps ? JUMP : a.special ? SP : 0;
      return v;
    }
    if (abs(x) > 1.34 || a.face * x < 0) v |= x < 0 ? LEFT : RIGHT;
    if (y > 1.55 && a.vy <= 0 && abs(x) < 6 && a.jumps) v |= JUMP;
    const supported = this.platforms.some(
      ([px, py, w]) => py < a.y - 0.1 && abs(a.x - px) < w - 0.25,
    );
    if (y < -2 && a.ground > 0 && supported) v |= DOWN | JUMP;
    if (this.arena.id !== "ridge") {
      if (a.ground < 0 && a.vy < 0 && !supported && a.y < 1.3) {
        let dist = Infinity,
          aim = 0;
        for (const [px, py, w] of this.platforms) {
          const d = max(0, abs(px - a.x) - w) + abs(py - a.y) * 0.55;
          if (d < dist) {
            aim = px;
            dist = d;
          }
        }
        return (
          (aim < a.x ? LEFT : RIGHT) | (a.jumps ? JUMP : a.special ? SP : 0)
        );
      }
      if (a.ground >= 0) {
        const [px, , w] = this.platforms[a.ground],
          dir = Math.sign(x);
        if (
          abs(x) > 2 &&
          (a.x - px) * dir > w - 1.3 &&
          !supported &&
          !(v & DOWN)
        )
          v |= JUMP;
        if (
          this.arena.vents?.some(
            (vx, i) =>
              abs(vx - a.x) < 1.4 &&
              ventPhase(this.mapTick, i) > 300 &&
              a.y < 1,
          )
        )
          return JUMP;
      }
    }
    if (--a.ai <= 0) {
      a.ai = 9 + Math.floor(this.random() * 16);
      a.wish = 0;
      const r = this.random();
      if (
        this.clock < 10650 &&
        r < 0.19 &&
        !a.move &&
        !a.altCD &&
        !a.stun &&
        best < a.hero.alt.range &&
        a.ground >= 0 &&
        (a.hero.id !== "blink" || abs(a.x) < this.platforms[0][2] - 3)
      )
        v |= ALT;
      else if (
        this.clock < 10710 &&
        botsUse(a, best, y, this.platforms[0][2]) &&
        r < 0.38
      )
        v |= SKILL;
      else if (best < 3.1) {
        if (r < 0.18) a.wish = SHIELD;
        else if (r < 0.33 && a.special) v |= SP;
        else if (r < 0.66 && a.ground >= 0) a.wish = HIT;
        else v |= HIT;
      } else if (best < 5 && r < 0.28) v |= JUMP;
      else if (best < 10 && best > 4 && abs(y) < 1.5 && this.random() < 0.27)
        v |= DOWN | HIT;
    }
    return v | a.wish;
  }
  tick(inputs = []) {
    if (this.mode === "end" || this.mode === "pause") return;
    if (this.freeze) {
      this.freeze--;
      return;
    }
    this.t += 1 / 60;
    if (this.mode === "fight" || this.mode === "count") {
      if (this.mode === "fight" || this.arena.travel) this.mapTick++;
      moveDecks(this);
    }
    if (this.mode === "count") {
      if (--this.count === 0) {
        this.mode = "fight";
        this.fx("lift");
      } else if (this.count % 60 === 0) this.fx("bell");
      return;
    }
    if (this.mode !== "fight") return;
    if (!this.practice) this.clock--;
    for (const a of this.f) {
      if (!a.stocks) continue;
      if (a.out) {
        a.out--;
        continue;
      }
      const deck = this.platforms[a.ground];
      if (deck) {
        a.x += deck.dx || 0;
        a.y += deck.dy || 0;
      }
      this.step(a, inputs[a.i] ?? (this.practice ? 0 : this.brain(a)));
    }
    for (const a of this.f) if (alive(a)) this.attack(a);
    for (const a of this.f)
      if (alive(a) && !a.stun && !a.dodge)
        for (const b of this.f) {
          if (b.i <= a.i || !alive(b) || b.stun || b.dodge) continue;
          const dx = b.x - a.x;
          if (abs(dx) > 0.88 || abs(b.y - a.y) > 1.3) continue;
          const split = min(0.075, (0.88 - abs(dx)) * 0.5) * (dx >= 0 ? 1 : -1);
          a.x -= split;
          b.x += split;
        }
    this.fly();
    advanceZones(this);
    if (this.practice) return;
    const left = this.f.filter((a) => a.stocks > 0);
    if (left.length <= 1 || this.clock === 0) {
      const score = (a) => a.stocks * 2000 - a.damage + a.kos * 0.01;
      this.mode = "end";
      this.win = left.sort((a, b) => score(b) - score(a))[0]?.i ?? -1;
      this.fx("bell");
    }
  }
  step(a, v) {
    const edge = v & ~a.held,
      steer = Number(!!(v & RIGHT)) - Number(!!(v & LEFT));
    a.held = v;
    for (const k of timers) if (a[k] > 0) a[k]--;
    if (a.ground >= 0) {
      a.jumps = 2;
      a.special = true;
    }
    if (edge & JUMP) a.jumpBuffer = 8;
    if (edge & SKILL && a.skillCD <= 5) a.skillBuffer = 9;
    if (edge & ALT && a.altCD <= 5) a.altBuffer = 9;
    if (edge & HIT) a.hitBuffer = 7;
    if (edge & SP) a.rescueBuffer = 9;
    if (a.move) a.age++;
    if (a.move === "load") {
      a.charge = min(42, a.charge + 1);
      if (!(v & HIT) || a.charge >= 42)
        begin(a, a.charge >= 11 ? "smash" : "jab");
    }
    if (
      a.move &&
      a.age >=
        (a.move === "skill"
          ? a.hero.duration
          : (spans[a.move] ??
            a.hero.basic.duration + (a.move === "smash" ? 10 : 0)))
    )
      begin(a, "");
    a.shield = false;
    if (!a.stun && !a.dodge) {
      if (steer && !a.move) a.face = steer;
      else if (!a.move && (a.hitBuffer || a.skillBuffer || a.altBuffer)) {
        const target = a.altBuffer
          ? nearest(this, a, a.hero.alt.range)
          : a.skillBuffer
            ? nearest(this, a, a.hero.range)
            : v & DOWN
              ? null
              : nearest(this, a, Math.max(3.2, a.hero.basic.reach));
        if (target) a.face = Math.sign(target.x - a.x) || a.face;
      }
      if (!a.move && v & SHIELD && a.guard > 0 && a.ground >= 0) {
        if (edge & SHIELD && steer && !a.cool) {
          a.dodge = 13;
          a.inv = 12;
          a.cool = 39;
          a.vx = steer * 15;
          this.fx("jump", a);
        } else {
          a.shield = true;
          a.guard -= 0.58;
          if (a.guard <= 0) a.stun = 50;
        }
      }
      if (!a.shield && !a.dodge) {
        if (a.jumpBuffer && a.jumps && (!a.move || a.move === "air")) {
          if (v & DOWN && a.ground > 0) {
            a.drop = 14;
            a.vy = -3;
          } else {
            a.vy = a.jumps === 2 ? 15.5 : 14.3;
            a.jumps--;
            this.fx("jump", a);
          }
          a.ground = -1;
          a.jumpBuffer = 0;
        }
        if (a.rescueBuffer && a.special && (!a.move || a.move === "air")) {
          a.rescueBuffer = 0;
          if (!steer && abs(a.x) > this.platforms[0][2] - 0.8)
            a.face = -Math.sign(a.x);
          begin(a, "rise");
          a.special = false;
          a.vx = a.face * 8.5;
          a.vy = Math.min(
            18.6,
            Math.sqrt(60 * Math.max(0, this.arena.ceiling - 0.7 - a.y)),
          );
          a.ground = -1;
          a.jumps = 0;
          this.fx("lift", a);
        } else if (a.altBuffer && !a.altCD && !a.move) {
          a.altBuffer = 0;
          begin(a, "alt");
          activateAlt(this, a);
        } else if (a.skillBuffer && !a.skillCD && !a.move) {
          a.skillBuffer = 0;
          begin(a, "skill");
          activate(this, a);
        } else if (a.hitBuffer && !a.move) {
          a.hitBuffer = 0;
          a.charge = 0;
          if (v & DOWN && !a.reload) {
            begin(a, "throw");
            a.reload = 65;
          } else begin(a, a.ground >= 0 ? "load" : "air");
        }
        if (a.move === "smash" && a.age === a.hero.basic.start + 2)
          a.vx = a.face * 11;
        if (a.move === "jab" && a.hero.id === "comet" && a.age === 1)
          a.vx = a.face * 9;
      }
      if (
        !a.dodge &&
        a.move !== "rise" &&
        !(a.move === "alt" && a.hero.id === "hook" && a.age < 12)
      ) {
        const speed = a.shield
            ? 0
            : a.move === "load"
              ? 3.8
              : v & WALK
                ? 5.3
                : 10.4,
          quick = v & TOUCH && a.ground >= 0 && !a.move && !a.shield,
          acc =
            (quick ? (steer * a.vx <= 0 ? 108 : 79) : a.ground >= 0 ? 46 : 28) /
            60;
        a.vx += clamp(steer * speed * (a.chill ? 0.45 : 1) - a.vx, -acc, acc);
      }
    } else a.vx += steer / 6;
    if (a.move === "skill") driveSkill(a);
    if (a.move === "alt" && a.hero.id === "hook" && a.age === 12) {
      a.vx = 0;
      a.vy = 0;
    }
    if (!a.shield) a.guard = min(100, a.guard + 0.32);
    const prev = a.y,
      old = a.ground;
    a.vy = max(-27, a.vy - (v & DOWN && a.vy < 0 ? 48 : 30) / 60);
    a.x += a.vx / 60;
    a.y += a.vy / 60;
    a.ground = -1;
    for (let j = 0; j < this.platforms.length; j++) {
      const [x, y, w] = this.platforms[j];
      if (j && a.drop) continue;
      if (
        a.vy <= 0 &&
        prev >= y - (old === j ? 0 : this.platforms[j].dy || 0) - 0.015 &&
        a.y <= y &&
        abs(a.x - x) < w + 0.17
      ) {
        if (old < 0 && a.vy < -8) this.fx("land", a);
        a.ground = j;
        a.y = y;
        a.vy = 0;
        break;
      }
    }
    if (old >= 0 && a.ground < 0) a.jumps = min(1, a.jumps);
    if (
      abs(a.x) > this.arena.edge + 4.2 ||
      a.y < -5.2 ||
      a.y > this.arena.ceiling
    )
      this.ringOut(a);
    else terrain(this, a, v & DOWN);
  }
  attack(a) {
    if (a.move === "skill") return skillAttack(this, a);
    if (a.move === "jab" || a.move === "air" || a.move === "smash")
      return basicAttack(this, a);
    if (a.move === "alt" && a.hero.id === "hook" && a.age === 12) {
      for (const b of this.f)
        if (b !== a && alive(b) && hypot(a.x - b.x, a.y - b.y) < 2.3)
          this.strike(a, b, 13, a.face, 0.88);
    }
    if (a.move === "throw" && a.age === 7) {
      this.shots.push({
        o: a.i,
        x: a.x + a.face * 0.8,
        y: a.y + 1.27,
        vx: a.face * 15,
        vy: 4.3,
        life: 108,
        bounce: true,
      });
      this.fx("throw", a);
    }
    if (a.move !== "rise" || a.age < 1 || a.age > 16) return;
    for (const b of this.f) {
      if (a === b || b.inv || !alive(b) || a.used & (1 << b.i)) continue;
      let dx = (b.x - a.x) * a.face;
      if (abs(b.y - a.y) > 2.3 || dx > 1.92 || dx < -1.5) continue;
      a.used |= 1 << b.i;
      this.strike(a, b, 14, a.face * 0.5, 1);
    }
  }
  strike(a, b, power, x, y, guardScale = 1) {
    if (b.inv) return false;
    if (b.ward) {
      b.ward = 0;
      b.inv = 10;
      this.fx("block", b);
      return false;
    }
    if (b.shield) {
      b.guard -= power * 1.78 * guardScale;
      b.vx = x * 4;
      if (b.guard <= 0) {
        b.stun = 52;
        b.shield = false;
      }
      this.fx("block", b);
      return false;
    }
    b.damage = min(999, b.damage + power);
    const speed = 4.1 + power * 0.3 + b.damage * (0.091 + 0.0048 * power),
      scale = speed / hypot(x, y);
    Object.assign(b, {
      vx: x * scale,
      vy: y * scale,
      ground: -1,
      last: a.i,
      stun: min(48, Math.floor(9 + speed * 0.76)),
      inv: 9,
      move: "",
      age: 0,
      shield: false,
    });
    this.freeze = power >= 15 ? 5 : 3;
    this.fx(power >= 15 ? "heavy" : "hit", b, power);
    return true;
  }
  fly() {
    for (let j = this.shots.length - 1; j >= 0; j--) {
      const s = this.shots[j],
        old = s.y;
      s.life--;
      s.vy -= 16 / 60;
      s.x += s.vx / 60;
      s.y += s.vy / 60;
      for (const b of this.f) {
        if (
          b.i === s.o ||
          b.inv ||
          !alive(b) ||
          abs(b.x - s.x) > 0.86 ||
          abs(b.y + 1.1 - s.y) > 1.12
        )
          continue;
        if (b.shield) {
          s.vx *= -1.18;
          s.vy = 3.9;
          s.o = b.i;
          s.life = 86;
          this.fx("block", b);
        } else {
          this.strike(this.f[s.o], b, s.ice ? 12 : 8, Math.sign(s.vx), 0.45);
          s.life = 0;
        }
        break;
      }
      for (const [x, y, w] of this.platforms)
        if (abs(s.x - x) < w && s.y < y + 0.2 && old >= y + 0.2) {
          if (s.bounce) {
            s.bounce = false;
            s.vy = 5.5;
            s.y = y + 0.21;
          } else s.life = 0;
          break;
        }
      if (s.life <= 0 || abs(s.x) > this.arena.edge + 5.5) {
        this.fx("land", s);
        this.shots.splice(j, 1);
      }
    }
  }
  ringOut(a) {
    if (a.last >= 0) this.f[a.last].kos++;
    this.fx("ko", a);
    Object.assign(a, {
      stocks: this.practice ? 3 : a.stocks - 1,
      altCD: 0,
      altBuffer: 0,
      ward: 0,
      chill: 0,
      fuse: 0,
      skillCD: 0,
      target: -1,
      skillBuffer: 0,
      hitBuffer: 0,
      rescueBuffer: 0,
      last: -1,
      x: (a.i - (this.f.length - 1) / 2) * 1.8,
      y: 6.5,
      vx: 0,
      vy: 0,
      stun: 0,
      inv: 114,
      out: 52,
      ground: -1,
      shield: false,
      special: true,
      jumps: 2,
      guard: 100,
      damage: 0,
      move: "",
      used: 0,
      charge: 0,
      reload: 0,
      dodge: 0,
      jumpBuffer: 0,
    });
  }
}
