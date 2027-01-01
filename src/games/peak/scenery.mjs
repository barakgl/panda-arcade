import * as T from "three";
import { ground, lift, snow, barrel } from "./rules.mjs";
const { sin, cos, abs, PI } = Math;
const ink = "#20213b",
  snowcap = "#f9ffff",
  gold = "#ffbd23",
  red = "#ee3050",
  ice = "#65e0ff",
  wood = "#a4532f",
  pine = "#086d72",
  purple = "#643194";

// One bounded batch per shape. Reuse it on every frame and across stage changes.
export function scenery(ctx) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.83 });
  const cone = new T.ConeGeometry(0.5, 1, 10),
    shapes = {
      box: new T.BoxGeometry(),
      orb: new T.SphereGeometry(0.5, 12, 8),
      cone,
      jewel: new T.OctahedronGeometry(0.5),
      wheel: new T.CylinderGeometry(0.5, 0.5, 1, 18).rotateX(PI / 2),
    };
  const obj = new T.Object3D(),
    color = new T.Color(),
    batches = {};
  for (const [id, geo] of Object.entries(shapes)) {
    const m = new T.InstancedMesh(geo, mat, id === "box" ? 1300 : 500);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches[id] = m;
    ctx.scene.add(m);
  }
  function piece(id, c, x, y, z, w, h, d, r = 0, ry = 0) {
    const m = batches[id];
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, ry, r);
    obj.updateMatrix();
    m.setMatrixAt(m.count, obj.matrix);
    m.setColorAt(m.count++, color.set(c));
  }
  const box = (...v) => piece("box", ...v),
    orb = (...v) => piece("orb", ...v),
    peak = (...v) => piece("cone", ...v),
    wheel = (...v) => piece("wheel", ...v);
  const gem = (x, y, t) => {
    piece("jewel", "#0c3977", x, y, 0, 0.96, 1.26, 0.92, 0, t);
    piece("jewel", "#2affff", x, y + 0.03, 0.11, 0.79, 1.08, 0.85, 0, t);
    orb("#f4ffff", x - 0.07, y + 0.16, 0.45, 0.15, 0.23, 0.12);
  };
  function fir(x, y, z, k) {
    box("#663c40", x, y + k, z, 0.32 * k, 2 * k, 0.38 * k);
    for (let i = 0; i < 3; i++) {
      const w = (3 - i * 0.58) * k,
        h = y + (1.8 + i * 0.94) * k;
      peak(i === 0 ? "#0b425b" : pine, x, h, z, w, 2.5 * k, w);
      peak("#d6f2ff", x, h + 0.35 * k, z, w * 0.84, 2.05 * k, w * 0.84);
    }
  }
  function gate(x, y, check) {
    for (const dx of [-0.14, 0.14]) box(ink, x + dx, y + 1.5, -1, 0.1, 3, 0.12);
    for (let j = 0; j < 4; j++)
      box(
        check ? (j % 2 ? ink : snowcap) : red,
        x + 0.23 + j * 0.36,
        y + 2.68,
        -0.98,
        0.37,
        0.77,
        0.12,
      );
    orb(gold, x, y + 3.1, -0.94, 0.34, 0.34, 0.34);
  }
  function hut(x, y, k) {
    box("#572542", x, y + 1.7 * k, -5, 5.8 * k, 3.4 * k, 2);
    for (let j = 0; j < 8; j++)
      box(wood, x, y + (0.2 + j * 0.4) * k, -3.92, 5.8 * k, 0.34 * k, 0.15);
    box(ink, x, y + 1.4 * k, -3.65, 1.6 * k, 2.8 * k, 0.26);
    for (const side of [-1, 1]) {
      const a = x + side * 1.92 * k;
      box(gold, a, y + 1.9 * k, -3.7, k, 1.4 * k, 0.14);
      box(ink, a, y + 1.9 * k, -3.57, 0.11 * k, 1.5 * k, 0.1);
      box(ink, a, y + 1.9 * k, -3.57, 1.1 * k, 0.11 * k, 0.1);
      box(
        "#842343",
        x + side * 1.6 * k,
        y + 4 * k,
        -4,
        4.1 * k,
        0.59 * k,
        3,
        -side * 0.49,
      );
      box(
        snowcap,
        x + side * 1.6 * k,
        y + 4.26 * k,
        -4,
        4.1 * k,
        0.26 * k,
        3.2,
        -side * 0.49,
      );
    }
  }
  function rat(x, y, k, t, z) {
    const ball = (c, a, b, d, w, h = w, depth = w) =>
      orb(c, x + k * a, y + k * b, z + k * d, k * w, k * h, k * depth);
    const line = (c, a, b, d, w, h, r) =>
      box(c, x + k * a, y + k * b, z + k * d, k * w, k * h, k * 0.09, r);
    peak(purple, x, y + k * 1.49, z - 0.45 * k, 3.6 * k, 3.8 * k, 1.45 * k);
    ball("#49445f", 0, 1.1, 0, 2.05, 2.25, 1.46);
    ball("#efe1be", 0, 1.15, 0.39, 1.54, 1.72, 0.9);
    for (const d of [-1, 1]) {
      ball(ink, d * 0.63, 0.25, 0.39, 0.95, 0.53, 0.86);
      ball(
        "#f78997",
        d * 1.05,
        1.25 + 0.22 * sin(t * 7 + d),
        0.32,
        0.65,
        0.65,
        0.73,
      );
      ball(ink, d * 0.94, 3.27, -0.09, 1.15, 1.18);
      ball("#fb8499", d * 0.94, 3.27, 0.15, 0.9, 0.9, 0.76);
    }
    ball("#767592", 0, 2.65, 0.14, 2.39, 2.11, 1.74);
    for (const d of [-1, 1]) {
      ball(snowcap, d * 0.45, 2.79, 0.88, 0.68, 0.72, 0.45);
      ball(ink, d * 0.37, 2.77, 1.06, 0.3, 0.41, 0.17);
      line(ink, d * 0.46, 3.12, 1.24, 0.88, 0.19, d * 0.38);
      ball("#fff2d0", d * 0.29, 2.29, 1.0, 0.96, 0.65, 0.62);
      line(snowcap, d * 0.134, 1.97, 1.32, 0.225, 0.34, 0);
      for (const a of [-1, 1])
        line(ink, d * 0.99, 2.25 + a * 0.14, 1.29, 1.12, 0.044, a * d * 0.18);
    }
    ball("#ec365c", 0, 2.5, 1.39, 0.61, 0.42, 0.39);
    line(gold, 0, 1.68, 1, 1.65, 0.17, 0);
    ball(red, 0, 1.64, 1.1, 0.41);
    for (let i = 0; i < 13; i++)
      ball(
        "#fc8495",
        1.56 + cos(4.1 + i * 0.34) * 0.79,
        0.98 + sin(4.1 + i * 0.34) * 0.69 + 0.11 * sin(t * 5),
        -0.4,
        0.23,
      );
  }
  function castle(s, f, t) {
    const [x, hp, hurt, drop, warning, shots] = f.boss;
    const won = f.win && f.end;
    hut(13, 0, 1.68);
    for (const a of [2, 24]) {
      box("#423e64", a, 3.5, -6, 4.5, 8, 4);
      for (let j = 0; j < 6; j++)
        box("#72608a", a, 0.5 + j * 1.3, -3.88, 4.6, 0.15, 0.15);
      peak(purple, a, 9.1, -6, 7, 5, 7);
      peak(snowcap, a, 10.3, -6, 4.3, 3, 4.4);
      for (const h of [2, 4.7]) box("#ffad32", a, h, -3.8, 0.62, 1.32, 0.21);
      gate(a, 11.1, true);
    }
    const nx = s.princess.x,
      ny = s.princess.y - (won ? Math.min(1, (4 - f.end) / 2.7) * 4.2 : 0);
    box(gold, nx, ny + 5, -2.9, 0.11, 5, 0.16);
    box(ink, nx, ny, -2.2, 3.4, 0.3, 1.9);
    box(ice, nx, ny + 3.05, -2.2, 3.35, 0.3, 1.8);
    peak("#fc438b", nx, ny + 0.84, -2.22, 1.64, 2.07, 1.5);
    orb("#672a26", nx, ny + 1.86, -2.25, 1.58, 1.63, 1.2);
    orb("#ffcd9d", nx, ny + 1.79, -1.78, 1.18, 1.13, 0.85);
    for (const d of [-1, 1]) {
      orb(ink, nx + d * 0.21, ny + 1.82, -1.36, 0.13, 0.21, 0.1);
      box(
        "#ffd2ad",
        nx + d * 0.68,
        ny + 1.22,
        -1.94,
        0.23,
        1,
        0.25,
        d === 1 ? -0.75 + 0.53 * sin(t * 9) : -0.76,
      );
      if (!won)
        for (const a of [0.79, 1.42])
          box(gold, nx + a * d, ny + 1.54, -1.11, 0.14, 3, 0.16);
    }
    box(gold, nx, ny + 2.46, -1.74, 0.95, 0.27, 0.35);
    for (const d of [-1, 0, 1])
      peak(gold, nx + d * 0.34, ny + 2.71, -1.75, 0.36, 0.52, 0.38);
    if (!won) {
      rat(x, 0.06 + 0.1 * abs(sin(t * 6)), hurt ? 0.86 : 1, t, 0);
      if (warning < 0.55) box(red, x, 0.08, 0.4, 5, 0.13, 1.1);
      if (drop) {
        box(gold, drop, 1, 0, 2.14, 0.79, 1);
        box(red, drop, 1.61, 0, 1.54, 0.58, 0.88);
        for (const a of [-0.66, 0.66])
          wheel(ink, drop + a, 0.66, 0.48, 0.59, 0.59, 0.24);
      }
      for (const [a, y, k] of shots)
        if (k) ball(a, y, t);
        else {
          wheel(gold, a, y, 0.58, 1.47, 1.47, 0.74);
          for (let i = 0; i < 3; i++)
            wheel(
              "#ca6420",
              a + 0.38 * cos(i * 2.1 + t * 9),
              y + 0.38 * sin(i * 2.1 + t * 9),
              0.97,
              0.26,
              0.26,
              0.04,
            );
        }
    }
  }
  function ball(x, y, t) {
    orb("#aac6ee", x, y, 0, 1.65, 1.65, 1.65);
    orb(snowcap, x - 0.07, y + 0.09, 0.08, 1.55, 1.55, 1.55);
    for (let i = 0; i < 4; i++)
      orb(
        "#a3dbf9",
        x + 0.56 * cos(i * 1.6 + t * 6),
        y + 0.56 * sin(i * 1.6 + t * 6),
        0.62,
        0.27,
        0.24,
        0.22,
      );
  }
  function deck(a, y, w, hot = false) {
    box(ink, a, y - 0.32, 0, w, 0.57, 2);
    box(hot ? red : wood, a, y - 0.32, 1.02, w, 0.28, 0.1);
    box(snowcap, a, y - 0.07, 0, w + 0.1, 0.2, 2.2);
    for (const d of [-1, 1])
      box(gold, a + d * (w * 0.5 - 0.32), y - 0.33, 1.08, 0.18, 0.42, 0.11);
  }
  return (s, f, p, cx, cy, r, t) => {
    for (const m of Object.values(batches)) m.count = 0;
    const h = (x) => ground(s, x),
      see = (x) => abs(x - cx) < r + 4;
    const car = s.id === "highway",
      night = s.id === "ridge";
    // Distant pines, cables and gondolas scroll at different speeds.
    const start = Math.floor((cx * 0.46) / 4);
    for (let i = start - 9; i < start + 10; i++) {
      const x = i * 4 + cx * 0.54;
      if (!see(x)) continue;
      const y = h(cx) - 3.7 + 1.2 * cos(i * 9.6);
      fir(x, y, -10, 1.03 + 0.48 * sin(i * 35));
      if (!s.boss && i % 5 === 0 && x > 14) hut(x, y, 0.73);
    }
    if (!s.boss) {
      const ty = h(cx) + 6.45;
      box(ink, cx, ty, -8, r * 2 + 6, 0.065, 0.1, 0.045);
      for (let i = -2; i <= 2; i++) {
        const a = cx + i * 15 + ((t * 2.85 - cx * 0.7) % 15),
          y = ty + (a - cx) * 0.045;
        box(ink, a, y - 0.7, -8, 0.12, 1.42, 0.13);
        wheel(ink, a, y, -7.94, 0.54, 0.54, 0.2);
        box(snowcap, a, y, -7.81, 0.09, 0.45, 0.12, t * 4);
        box(red, a, y - 1.8, -8, 1.85, 1.54, 1.36);
        box("#21374f", a, y - 1.61, -7.95, 1.97, 0.73, 1.44);
        box(red, a, y - 1.62, -7.16, 0.1, 0.86, 0.13);
      }
    }
    for (let i = 1; i < s.terrain.length; i++) {
      const a = s.terrain[i - 1][0],
        b = s.terrain[i][0];
      let prev = a;
      for (const x of [...s.gaps.flat().filter((v) => v > a && v < b), b]) {
        const left = Math.max(cx - r - 3, prev),
          right = Math.min(cx + r + 3, x);
        prev = x;
        const m = (left + right) / 2;
        if (right <= left || s.gaps.some(([u, v]) => m > u && m < v)) continue;
        const y = h(m),
          w = Math.hypot(right - left, h(right) - h(left)),
          theta = Math.atan2(h(right) - h(left), right - left);
        const band = (c, d, k, z, thick) =>
          box(
            c,
            m + sin(theta) * d,
            y - cos(theta) * d,
            z,
            w + 0.03,
            k,
            thick,
            theta,
          );
        band(night ? "#314293" : "#344474", 11.6, 22.4, 0, 3.6);
        band("#4b76b4", 1.07, 1.3, 0, 3.8);
        band(car ? "#49435e" : "#91d9ff", 0.43, 0.81, 0, 4);
        band(car ? "#37304e" : snowcap, 0.14, 0.28, 0, 4.1);
        band(car ? gold : ice, 0.52, 0.13, 2.01, 0.12);
        for (let j = Math.ceil(left); j < right; j++) {
          if (car) {
            if (j % 2 === 0)
              box(snowcap, j, h(j) - 0.16, 2.06, 1, 0.14, 0.04, theta);
          } else {
            orb(snowcap, j + 0.38, h(j + 0.38) - 0.22, 1.91, 1.25, 0.53, 0.47);
            peak(
              "#b2e7ff",
              j + 0.32,
              h(j) - 0.89,
              1.98,
              0.53,
              1.2 + 0.72 * cos(j * 8),
              0.36,
              PI,
            );
            piece(
              "jewel",
              "#405486",
              j,
              h(j) - 3 + 0.46 * sin(j),
              1.77,
              1.65,
              2.7,
              0.57,
              0.4,
            );
          }
        }
      }
    }
    if (s.boss) castle(s, f, t);
    else {
      if (see(0)) hut(-2, 0, 1.12);
      if (see(s.finish)) {
        hut(s.finish + 1, h(s.finish), 1.7);
        gate(s.finish, h(s.finish), true);
      }
      for (const a of s.flags) if (see(a)) gate(a, h(a), false);
    }
    for (const [a, y, w] of s.decks || []) if (see(a)) deck(a, y, w);
    for (const l of s.lifts || [])
      if (see(l[0])) {
        const [a, y, w] = lift(l, t);
        deck(a, y, w);
        for (const side of [-1, 1])
          box(ink, a + side * w * 0.42, y + 4, -0.92, 0.09, 8, 0.1);
        box(gold, a, y - 0.32, 1.08, 2, 0.2, 0.1);
      }
    for (const pair of s.towers || [])
      for (const a of pair)
        if (see(a)) {
          box(wood, a, h(a) + 2.4, -0.72, 0.52, 4.8, 0.6);
          for (let i = 1; i < 5; i++)
            box(gold, a, h(a) + i, -0.4, 0.59, 0.19, 0.17);
          box(snowcap, a, h(a) + 4.76, -0.72, 0.86, 0.33, 0.83);
        }
    for (const [a, b] of s.gusts || [])
      if (see((a + b) / 2))
        for (let i = 0; i < 10; i++) {
          const x = a + ((b - a) * i) / 10;
          box(ice, x, h(x) + ((i + t * 6) % 5), -0.76, 0.07, 0.96, 0.08, -0.26);
        }
    s.bridges?.forEach(([a, b], i) => {
      const age = t - f.crumble[i];
      if (!see((a + b) / 2) || (f.crumble[i] && age >= 0.98 && age <= 4.6))
        return;
      for (let j = a; j < b; j++)
        deck(j + 0.5, h(j + 0.5), 0.95, f.crumble[i] && age < 1);
    });
    for (const a of s.springs || [])
      if (see(a)) {
        const y = h(a);
        orb("#ffe2a7", a, y + 0.4, 0, 1, 0.98, 1);
        orb(red, a, y + 0.79, 0, 1.83, 0.76, 1.48);
        for (let i = -1; i <= 1; i++)
          orb(
            snowcap,
            a + i * 0.55,
            y + 0.87,
            0.65 - abs(i) * 0.14,
            0.26,
            0.25,
            0.17,
          );
      }
    s.gems?.forEach(([a, d, block], i) => {
      if (
        (block === undefined || f.ice & (1 << block)) &&
        see(a) &&
        !(p[6] & (1 << i))
      )
        gem(a, h(a) + d + 0.1 * sin(t * 5), t * 3);
    });
    s.crates?.forEach((a, i) => {
      if (!see(a) || p[7] & (1 << i)) return;
      const y = h(a) + 0.82;
      box(wood, a, y, 0, 1.54, 1.54, 1.4);
      box(gold, a, y, 0.72, 1.29, 1.29, 0.12);
      for (const d of [-1, 1])
        for (const j of [-1, 1])
          orb(ink, a + 0.55 * d, y + 0.55 * j, 0.8, 0.11, 0.11, 0.09);
    });
    s.ice?.forEach((a, i) => {
      if (!see(a) || f.ice & (1 << i)) return;
      box("#1976bb", a, h(a) + 1.1, 0, 1.48, 2.2, 1.5);
      box(ice, a, h(a) + 1.1, 0.78, 1.3, 2, 0.14);
      for (const j of [-1, 1])
        box(snowcap, a + j * 0.28, h(a) + 1.1, 0.87, 0.12, 1.19, 0.11, -0.48);
    });
    s.cocoa?.forEach((a, i) => {
      if (!see(a) || p[8] & (1 << i)) return;
      const y = h(a) + 1.1;
      wheel(gold, a + 0.6, y, -0.1, 0.68, 0.68, 0.2);
      wheel(wood, a + 0.6, y, 0.02, 0.41, 0.41, 0.18);
      box(red, a, y, 0, 1.05, 1, 0.8);
      box(snowcap, a, y + 0.47, 0, 1.14, 0.14, 0.91);
      for (let j = 0; j < 3; j++)
        orb(
          snowcap,
          a + sin(j + t * 4) * 0.27,
          y + 0.7 + j * 0.24,
          0,
          0.21,
          0.28,
          0.21,
        );
    });
    for (const a of s.snowballs || [])
      if (see(a - 7) || see(a)) ball(...snow(s, a, t), t);
    for (const a of s.ambush || [])
      if (a > cx - r - 4 && a < cx + r + 24) {
        const [x, y, age] = barrel(s, a, t);
        deck(a, h(a) + 3.55, 3);
        if (age < 2) {
          rat(a + Math.max(0, age - 1.3) * 4, h(a) + 3.55, 0.63, t, -1);
        }
        wheel(ink, x, y, 0, 1.42, 1.42, 1.2);
        wheel(wood, x, y, 0.63, 1.23, 1.23, 0.23);
        box(gold, x, y, 0.8, 0.8, 0.7, 0.12, t * 6);
      }
    for (const a of s.ramps || [])
      if (see(a)) {
        box(ink, a - 1.4, h(a) + 0.41, 0, 4, 0.59, 2.1, 0.38);
        for (let i = 0; i < 4; i++)
          box(
            gold,
            a - 2.8 + i * 0.95,
            h(a) + i * 0.36 - 0.05,
            1.13,
            0.51,
            0.48,
            0.12,
            0.38,
          );
      }
    s.barriers?.forEach((a, i) => {
      if (!see(a) || f.broken & (1 << i)) return;
      box(wood, a, h(a) + 0.84, 0, 0.59, 1.68, 1.75);
      for (let j = 0; j < 5; j++)
        box(
          j % 2 ? red : snowcap,
          a,
          h(a) + 0.2 + j * 0.33,
          0.94,
          0.64,
          0.31,
          0.12,
        );
    });
    for (const m of Object.values(batches)) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
