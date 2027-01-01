import { attackStyle } from "./moves.mjs";
import { ventPhase } from "./maps.mjs";
import * as T from "three";
const { min, max, cos, sin, abs, PI } = Math;
const ice = [0xffffff, 0x9cf3ff, 0x18b2ff],
  fire = [0xffffed, 0xffcb33, 0xff5a24];
const hues = new Map();
function tint(c) {
  if (!hues.has(c)) hues.set(c, new T.Color(c));
  return hues.get(c);
}
// One dynamic mesh for all the tapered swipes, motion trails and flying chips.
// Geometry is in the combat plane, so drawing an effect cannot change a hit.
export class Trails {
  constructor(scene, colors) {
    const geo = new T.BufferGeometry();
    const array = (name, size) => {
      const attr = new T.BufferAttribute(new Float32Array(size * 11200), size);
      attr.setUsage(T.DynamicDrawUsage);
      geo.setAttribute(name, attr);
      return attr;
    };
    this.xy = array("position", 3);
    this.rgba = array("color", 4);
    const m = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        side: T.DoubleSide,
        depthTest: false,
        depthWrite: false,
      }),
    );
    m.material.forceSinglePass = true;
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
    this.geometry = geo;
    this.colors = colors;
    this.particles = Array.from({ length: 96 }, () => ({ life: 0 }));
    this.next = 0;
    this.used = 0;
  }
  reset() {
    for (const n of this.particles) n.life = 0;
  }
  point(x, y, color, opacity) {
    const c = tint(color);
    this.xy.setXYZ(this.used, x, y, 0.02);
    this.rgba.setXYZW(this.used++, c.r, c.g, c.b, opacity);
  }
  streak(x, y, dx, dy, w, color, a) {
    const len = Math.hypot(dx, dy) || 1,
      h = (-dy * w) / len,
      v = (dx * w) / len;
    this.point(x + h, y + v, color, a);
    this.point(x - h, y - v, color, a);
    this.point(x + dx, y + dy, color, 0);
  }
  fan(x, y, dir, r, start, end, width, col, opacity = 1) {
    for (let j = 0; j < 16; j++) {
      const u = j / 16,
        v = (j + 1) / 16;
      const t = start + (end - start) * u,
        q = start + (end - start) * v;
      const p = r - width * sin(PI * u),
        s = r - width * sin(PI * v);
      const dx = dir * cos(t),
        dy = sin(t),
        ex = dir * cos(q),
        ey = sin(q);
      this.point(x + p * dx, y + p * dy, col, opacity * 0.4);
      this.point(x + r * dx, y + r * dy, col, opacity);
      this.point(x + r * ex, y + r * ey, col, opacity);
      this.point(x + r * ex, y + r * ey, col, opacity);
      this.point(x + s * ex, y + s * ey, col, opacity * 0.4);
      this.point(x + p * dx, y + p * dy, col, opacity * 0.4);
    }
  }
  event(k, a, map) {
    const hit = k === "heavy" || k === "hit" || k === "block",
      ko = k === "ko";
    const count = ko ? 30 : k === "heavy" ? 19 : hit ? 11 : 6;
    for (let i = 0; i < count; i++) {
      const n = this.particles[this.next++ % this.particles.length];
      const t = Math.random() * PI * 2,
        speed = (3 + Math.random() * 8) * (ko ? 1.8 : hit ? 1 : 0.56);
      n.x = ko ? min(map.edge, max(-map.edge, a.x)) : a.x;
      n.y = ko ? min(map.ceiling - 3, max(-1, a.y)) : a.y + (hit ? 1.2 : 0);
      n.vx = cos(t) * speed;
      n.vy = (hit || ko ? sin(t) : abs(sin(t))) * speed;
      n.color = (k === "block" || (!hit && !ko) ? ice : fire)[i % 3];
      n.max = n.life = (ko ? 0.57 : 0.28) + Math.random() * 0.12;
      n.w = hit || ko ? 0.079 : 0.057;
    }
  }
  ring(x, y, r, w, col, alpha = 1) {
    this.fan(x, y, 1, r, 0, PI, w, col, alpha);
    this.fan(x, y, 1, r, PI, PI * 2, w, col, alpha);
  }
  skillEffects(g) {
    for (const a of g.f) {
      if (a.out || !a.stocks) continue;
      if (a.ward)
        this.ring(
          a.x,
          a.y + 1.18,
          1.56 + 0.07 * sin(g.t * 9),
          0.17,
          0x50ffbc,
          0.95,
        );
      if (a.chill)
        for (let i = -1; i < 2; i++)
          this.streak(
            a.x + i * 0.58,
            a.y + 0.1,
            0,
            0.72 + 0.25 * sin(g.t * 12 + i),
            0.24,
            0x73faff,
            0.95,
          );
      if (a.fuse)
        this.ring(a.x, a.y + 1.1, 0.43 + a.fuse * 0.034, 0.22, 0xff551c, 0.95);
      if (a.move === "alt")
        this.ring(
          a.x,
          a.y + 1.15,
          1.2 + a.age * 0.066,
          0.21,
          a.hero.accent,
          1 - a.age / 20,
        );
      if (a.move !== "skill") continue;
      const { id, color, accent, duration } = a.hero,
        p = a.age / duration;
      const x = a.x,
        y = a.y + 1.1;
      if (id === "comet") {
        for (let i = -2; i <= 2; i++)
          this.streak(
            x,
            y + i * 0.29,
            -a.face * 4.4 * (1 - p),
            i * 0.17,
            0.21,
            i % 2 ? color : accent,
            1 - p,
          );
      } else if (id === "vortex") {
        for (let i = 0; i < 3; i++)
          this.fan(
            x,
            y,
            1,
            1.5 + i * 0.45,
            g.t * 14 + i * 2,
            g.t * 14 + i * 2 + 4,
            0.35,
            i === 1 ? accent : color,
            0.85,
          );
      } else {
        this.ring(x, y, 1.3 + p * 0.61, 0.2, accent, 1 - p);
        if (id === "blink")
          this.fan(
            x,
            y,
            a.face,
            2.3,
            1.4,
            -1.4,
            0.48,
            accent,
            Math.sin(p * PI),
          );
      }
    }
    for (const z of g.zones) {
      const { x, y, type, color, radius: r } = z,
        f = z.time / z.max;
      if (type === "patch") {
        for (let i = -6; i <= 6; i++)
          this.streak(
            x + (i * r) / 6,
            y + 0.04,
            0.05,
            0.5 + 0.28 * sin(i + g.t * 5),
            0.39,
            color,
            min(1, f * 5),
          );
      } else if (type === "flare" || type === "plow") {
        for (let i = -4; i <= 4; i++)
          this.streak(
            x + r * i * 0.21,
            y + 0.05,
            type === "plow" ? -1.4 * z.d : i * 0.27,
            2.6 - 0.3 * abs(i),
            0.38,
            i % 2 ? 0xff5a16 : 0xffed47,
            min(1, f * 4),
          );
      } else if (type === "gust") {
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++)
            this.streak(
              x + s * f * r,
              y + 0.5 + i * 0.7,
              -s * 2,
              0.42,
              0.21,
              color,
              0.91,
            );
      } else if (type === "echo") {
        this.ring(x, y + 1, r * (0.5 + 0.5 * f), 0.24, color, 0.9);
        this.ring(x, y + 1.64, 0.59, 0.55, 0x5322a3, 0.84);
        this.streak(x, y + 0.95, 0, -1.18, 0.69, 0x7213db, 0.93);
      } else if (type === "bomb") {
        this.ring(x, y, 0.49, 0.46, 0x1c233c);
        this.ring(x, y, 0.41, 0.15, color);
        this.streak(x, y + 0.4, -0.32, 0.54, 0.16, 0xff9c1b, 1);
      } else if (type === "beam") {
        const fired = z.time <= 13;
        for (let i = 0; i < 10; i++) {
          const sign = i % 2 ? 1 : -1;
          this.streak(
            x + (z.d * r * i) / 10,
            y + 1.16 + (fired ? sign * 0.23 : 0),
            z.d * r * 0.16,
            fired ? -sign * 0.68 : 0,
            fired ? 0.38 : 0.07,
            color,
            fired ? 1 : 0.8,
          );
        }
        if (fired) this.streak(x, y + 1.16, z.d * r, 0, 0.18, 0xffffff, 0.95);
      } else if (type === "mine") {
        this.ring(x, y + 0.36, 0.48, 0.39, 0x1c233c);
        this.ring(x, y + 0.36, 0.36, 0.28, z.time >= 270 ? 0xffffff : 0xff3e30);
        this.ring(x, y + 0.36, 0.6 + 0.12 * sin(g.t * 10), 0.12, color);
      } else if (type === "rope" || type === "step") {
        const dy = (z.ey ?? y) - y;
        this.streak(x, y + 1.24, z.end - x, dy, 0.12, color, f);
        this.streak(z.end, y + 1.24 + dy, x - z.end, -dy, 0.12, color, f);
        this.ring(z.end, y + 1.24 + dy, 0.36, 0.17, color, f);
      } else if (type === "storm") {
        for (const s of [-1, 1])
          this.streak(x + s * r, y, 0, 9, 0.08, 0xffca18, 0.9);
        this.ring(x, y + 0.3, r * (0.8 + 0.1 * sin(15 * g.t)), 0.16, 0xffcb28);
        this.streak(x, y + 0.4, 0, 5, 0.58, 0xff5631, 1 - f);
      } else if (type === "bolt") {
        for (let i = 0; i < 12; i++) {
          const dx = (i % 2 ? 1 : -1) * 0.47;
          this.streak(x + dx, y + i, -2 * dx, 1.4, 0.45, color, f);
          this.streak(x + dx, y + i, -2 * dx, 1.3, 0.2, 0xffffff, f);
        }
      } else if (type === "heal") {
        this.ring(x, y + 0.95, r * (1 - f) + 0.2, 0.35, 0x58ff9f, f);
        for (let i = -1; i < 2; i++)
          for (let s of [-1, 1]) {
            this.streak(x + i, y + 3 - f * 2, 0, s * 0.47, 0.135, 0x46ffaf, f);
            this.streak(x + i, y + 3 - f * 2, s * 0.47, 0, 0.135, 0x46ffaf, f);
          }
      } else if (type === "quake") {
        for (let i = -8; i <= 8; i++) {
          const dx = (i * r) / 8;
          this.streak(
            x + dx,
            y,
            dx * 0.13,
            0.82 + Math.abs(sin(i * 5)) * f * 1.8,
            0.32,
            color,
            f,
          );
        }
      }
    }
  }
  frame(dt, g) {
    this.used = 0;
    if (g.mode === "fight" || g.mode === "end") {
      this.skillEffects(g);
      for (const [x, y] of g.arena.pads ?? []) {
        for (let i = 0; i < 2; i++) {
          const p = (g.mapTick / 52 + i / 2) % 1;
          for (const d of [-1, 1])
            this.streak(
              x,
              y + 0.75 + p * 0.91,
              d * 0.62,
              -0.46,
              0.138,
              0xffed56,
              1 - p,
            );
        }
      }
      for (const [i, x] of (g.arena.vents ?? []).entries()) {
        const phase = ventPhase(g.mapTick, i);
        if (phase < 234) continue;
        if (phase < 324) {
          const blink = 0.62 + 0.33 * sin(phase * 0.46);
          for (const s of [-1, 1])
            this.streak(x + s, 0.05, 0, 3.1, 0.09, 0xff4414, blink);
          this.streak(x, 1.99, 0, -1.39, 0.24, 0xff3923, 1);
          this.ring(x, 0.45, 0.17, 0.16, 0xffe023, 1);
        } else {
          for (let j = -3; j <= 3; j++) {
            const h = 3.35 + 0.54 * sin(j + g.t * 26);
            this.streak(
              x + j * 0.28,
              0.02,
              0.13 * sin(g.t * 15 + j),
              h,
              0.41,
              0xff3821,
              0.95,
            );
            this.streak(x + j * 0.28, 0.02, 0, h * 0.8, 0.19, 0xffde48, 0.95);
          }
        }
      }
      for (const n of this.particles) {
        n.life -= dt;
        if (n.life <= 0) continue;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.vy -= 17 * dt;
        const p = n.life / n.max;
        this.streak(
          n.x,
          n.y,
          -n.vx * 0.115,
          -n.vy * 0.115,
          n.w * p,
          n.color,
          min(p * 2, 1),
        );
        this.streak(n.x, n.y, n.vx * 0.016, n.vy * 0.016, n.w * p, n.color, p);
      }
      for (const a of g.f)
        if (a.stocks && !a.out) {
          const x = a.x,
            y = a.y + 1.17,
            d = a.face,
            col = this.colors[a.i];
          if (a.move === "load") {
            const charge = min(1, a.charge / 32),
              angle = g.t * 10;
            for (let j = 0; j < 2; j++) {
              const theta = angle + j * PI;
              this.fan(
                x,
                y,
                d,
                1.21 + charge * 0.22,
                theta,
                theta + 2.35,
                0.1 + charge * 0.16,
                charge > 0.35 ? 0xffbe17 : ice[1],
                0.88,
              );
              this.fan(
                x,
                y,
                d,
                1.27 + charge * 0.22,
                theta + 0.57,
                theta + 2.24,
                0.075,
                0xffffff,
              );
            }
          }
          if (["jab", "smash", "air", "rise"].includes(a.move)) {
            const power = a.move === "smash",
              up = a.move === "rise";
            const style = attackStyle(a);
            const p = up ? a.age / 14 : (a.age - style.start + 5) / 14;
            if (p > 0 && p < 1) {
              const r = up ? 1.69 : style.reach - 0.23;
              if (!up) {
                const tone = a.hero.accent;
                if (style.pose === "spin")
                  this.fan(x, y - 0.55, -d, r, -1, 1, 0.55, tone, 0.96);
                if (style.pose === "press")
                  this.streak(x, y - 0.88, d * r * 1.28, 0.38, 0.35, tone, 1);
                if (
                  style.pose === "stab" ||
                  style.pose === "zap" ||
                  style.pose === "hook"
                )
                  for (let i = -1; i <= 1; i++)
                    this.streak(
                      x + d * r,
                      y + i * 0.11,
                      -d * r,
                      i * 0.18,
                      0.16,
                      i === 0 ? 0xffffff : tone,
                      1,
                    );
                if (style.pose === "hammer")
                  for (let j = 0; j < 3; j++)
                    this.streak(
                      x + d * (r - 0.26 * j),
                      y + 1.27,
                      0,
                      -2.6,
                      0.24,
                      tone,
                      0.94,
                    );
                if (style.pose === "palm" || style.pose === "fuse")
                  this.ring(x + d * 1.7, y, 0.25 + p * 0.61, 0.19, tone, 1 - p);
                if (style.pose === "cut")
                  this.streak(
                    x + d * 2,
                    y + (style.second ? 1 : -1),
                    -d * 1.7,
                    style.second ? -2 : 2,
                    0.23,
                    tone,
                    1,
                  );
              }
              const arc = sin(PI * p),
                tip = (up ? -1 : 1) * (1.4 - p * 3);
              const tail = tip + (up ? -1 : 1) * arc * 1.95;
              this.fan(
                x,
                y,
                d,
                r,
                tail,
                tip,
                0.43 * arc,
                up ? ice[2] : power ? 0xff4b12 : col,
                arc,
              );
              this.fan(
                x,
                y,
                d,
                r - 0.075,
                tail,
                tip,
                0.18 * arc,
                power ? 0xffed87 : a.hero.accent,
                arc,
              );
              this.fan(
                x,
                y,
                d,
                r - 0.085,
                tail * 0.78,
                tip,
                0.095,
                0xffffff,
                arc,
              );
            }
          }
          if (a.stun || a.dodge || a.move === "rise") {
            for (let i = -2; i <= 2; i++) {
              const f = 0.078 + 0.078 * abs(sin(i * 33));
              this.streak(
                x + i * 0.19,
                y + i * 0.23,
                -a.vx * f,
                -a.vy * f,
                0.108,
                i % 2 ? col : 0xffffff,
                0.72,
              );
            }
          } else if (a.ground >= 0 && abs(a.vx) > 3) {
            for (let j = 0; j < 5; j++) {
              const q = (g.t * 3.2 + j * 0.2) % 1;
              this.streak(
                x - a.vx * (0.082 + q * 0.115),
                a.y + 0.09 + 0.5 * q * ((j % 2) + 0.35),
                a.vx * 0.09,
                -0.3 * q,
                0.11 * (1 - q),
                ice[j % 2],
                0.9,
              );
            }
          }
        }
      for (const s of g.shots)
        this.streak(s.x, s.y, -s.vx * 0.13, -s.vy * 0.13, 0.21, ice[1], 0.87);
    }
    this.geometry.setDrawRange(0, this.used);
    for (const a of [this.xy, this.rgba]) {
      a.clearUpdateRanges();
      if (this.used) {
        a.addUpdateRange(0, this.used * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
}
