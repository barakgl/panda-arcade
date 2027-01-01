import * as T from "three";
import { lodge, print, pineArt, cliff, cableCar } from "./prints.mjs";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ground, lift, snow, barrel } from "./rules.mjs";
const { sin, cos, abs, PI } = Math;
const cream = "#fff3ca",
  ink = "#20213b",
  snowcap = "#f9ffff",
  gold = "#ffbd23",
  red = "#ee3050",
  ice = "#65e0ff",
  wood = "#a4532f";

// One bounded batch per shape. Reuse it on every frame and across stage changes.
export function scenery(ctx, kit) {
  const { toon, outline, grain, glow } = kit;
  const obj = new T.Object3D(),
    color = new T.Color(),
    batches = {},
    edges = {};
  const mat = toon({ map: grain });
  const light = new T.MeshBasicMaterial();
  const art = (map) =>
    toon({ map, emissiveMap: map, emissive: 0x564e51, alphaTest: 0.4 });
  const mist = (map, opacity, blending = T.NormalBlending) =>
    new T.MeshBasicMaterial({
      map,
      opacity,
      blending,
      transparent: true,
      depthWrite: false,
    });
  const plane = new T.PlaneGeometry();
  function batch(id, geo, n, m = mat, edge = true) {
    const mesh = (batches[id] = new T.InstancedMesh(geo, m, n));
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    ctx.scene.add(mesh);
    if (edge) edges[id] = outline(mesh);
  }
  batch("box", new T.BoxGeometry(), 1100);
  batch("orb", new T.SphereGeometry(0.5, 12, 8), 440);
  batch("cone", new T.ConeGeometry(0.5, 1, 9), 200);
  batch("wheel", new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(PI / 2), 90);
  batch("jewel", new T.OctahedronGeometry(0.5), 100);
  batch("deck", new RoundedBoxGeometry(1, 1, 1, 1, 0.12), 160);
  batch("lodge", plane, 10, art(print(lodge, 1024, 560)), false);
  batch("cliff", plane, 100, art(print(cliff)), false);
  batch("tram", plane, 9, art(print(cableCar)), false);
  batch("fir", plane, 70, art(print(pineArt)), false);
  batch("lit", new T.SphereGeometry(0.5, 8, 6), 160, light, false);
  batch("halo", plane, 100, mist(glow, 0.85, T.AdditiveBlending), false);
  batch(
    "shadow",
    new T.PlaneGeometry().rotateX(-PI / 2),
    120,
    mist(glow, 0.88),
    false,
  );
  batch("ring", new T.TorusGeometry(0.5, 0.022, 8, 36), 38, light, false);
  batch(
    "shield",
    new T.SphereGeometry(0.5, 24, 16),
    2,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
    }),
    false,
  );
  batch(
    "cube",
    new RoundedBoxGeometry(1, 1, 1, 1, 0.11),
    8,
    toon({ transparent: true, opacity: 0.53, depthWrite: false, map: grain }),
    false,
  );
  let clock = 0;
  function piece(id, c, x, y, z, w, h, d, r = 0, ry = 0) {
    const m = batches[id];
    if (m.count >= m.instanceMatrix.count) return;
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
    piece("fir", "#ffffff", x, y + 2.3 * k, z, 3.95 * k, 5 * k, 1);
  }
  function gate(x, y, check) {
    for (const dx of [-0.14, 0.14]) box(ink, x + dx, y + 1.5, -1, 0.1, 3, 0.12);
    for (let j = 0; j < 4; j++)
      box(
        check ? (j % 2 ? ink : snowcap) : red,
        x + 0.23 + j * 0.36,
        y + 2.68 + 0.12 * sin(clock * 7 + j),
        -0.98,
        0.37,
        0.77,
        0.12,
      );
    orb(gold, x, y + 3.1, -0.94, 0.34, 0.34, 0.34);
  }
  function hut(x, y, k) {
    piece("lodge", "#ffffff", x, y + 2.4 * k, -6, 8.9 * k, 5.1 * k, 1);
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
  const shade = (x, y, w, z = 0) =>
    piece("shadow", "#191032", x, y + 0.026, z, w, 1, 1.94);
  const shine = (x, y, z, c, w) => piece("halo", c, x, y, z, w, w, 1);
  const strip = (x, y, z, w, h, d, c, angle = 0) =>
    piece("deck", c, x, y, z, w, h, d, angle);
  function lantern(x, y, z) {
    box(ink, x, y + 0.35, z, 0.061, 0.75, 0.07);
    peak(ink, x, y + 0.28, z, 0.59, 0.35, 0.59);
    piece("lit", "#ffdf72", x, y, z, 0.38, 0.61, 0.4);
    box(ink, x, y - 0.3, z, 0.41, 0.09, 0.42);
    shine(x, y, z + 0.36, "#ff9f3e", 2 + 0.26 * sin(clock * 5 + x));
  }
  function deck(a, y, w, hot = false) {
    strip(a, y - 0.36, -1.19, w, 0.64, 2, hot ? red : wood);
    strip(a, y - 0.32, -0.17, w, 0.2, 0.14, hot ? gold : "#de8850");
    strip(a, y - 0.1, -1.15, w + 0.17, 0.24, 2.22, snowcap);
    for (const d of [-1, 1]) {
      box(ink, a + d * (w * 0.5 - 0.33), y - 0.34, -0.1, 0.21, 0.46, 0.11);
      wheel(gold, a + d * (w * 0.5 - 0.33), y - 0.34, -0.03, 0.14, 0.14, 0.11);
      if (w > 3)
        box(
          wood,
          a + d * w * 0.27,
          y - 0.88,
          -0.63,
          w * 0.36,
          0.18,
          0.23,
          d * 0.42,
        );
    }
  }
  function span(left, right, h, car, night, boss) {
    const m = (left + right) / 2,
      y = h(m),
      w = Math.hypot(right - left, h(right) - h(left)),
      angle = Math.atan2(h(right) - h(left), right - left);
    if (w < 0.01) return;
    const beam = (depth, thick, z, d, c) =>
      box(
        c,
        m + sin(angle) * depth,
        y - cos(angle) * depth,
        z,
        w + 0.01,
        thick,
        d,
        angle,
      );
    beam(0.44, 0.65, 0, 3.45, night ? "#394698" : "#477ca8");
    beam(0.19, 0.38, 0, 3.64, car ? "#504962" : snowcap);
    beam(0.47, 0.17, 1.79, 0.14, car ? gold : "#91ebff");
    if (!car && !boss) {
      const step = night ? 4.4 : 6;
      for (let j = left; j < right; j += step) {
        const n = Math.min(j + step, right),
          mid = (n + j) * 0.5,
          length = (n - j) / cos(angle);
        const depth = night ? 5.35 : 3.4;
        piece(
          "cliff",
          night ? "#9edbff" : "#ffe6ef",
          mid + sin(angle) * depth * 0.5,
          h(mid) - cos(angle) * depth * 0.5 - 0.1,
          1.85,
          length + 0.032,
          depth,
          1,
          angle,
        );
        if (!night) {
          box(wood, mid, h(mid) - 1.41, 1.94, length, 0.22, 0.17, angle);
          for (const x of [j + 0.19, n - 0.19]) {
            box("#673c45", x, h(x) - 1.24, 2, 0.25, 1.1, 0.24);
            wheel(gold, x, h(x) - 1.37, 2.16, 0.16, 0.16, 0.1);
          }
        }
      }
    } else {
      beam(0.89, 0.32, 0, 3.27, car ? ink : "#854233");
      beam(2.52, 0.2, 0, 2.95, car ? "#26243b" : "#804432");
      const posts = car ? "#4d3445" : "#aa5e3b";
      for (let j = Math.ceil(left / 3) * 3; j < right; j += 3) {
        box(posts, j, h(j) - 5.63, 0.72, 0.37, 10.12, 0.45);
        box(ink, j, h(j) - 1.42, 0.78, 0.57, 0.34, 0.54);
        for (const d of [-1, 1]) {
          const len = Math.min(right - j, 3);
          box(
            posts,
            j + len / 2,
            h(j + len / 2) - 1.72,
            1.12 + d * 0.18,
            Math.hypot(len, 1.43),
            0.24,
            0.26,
            angle + d * Math.atan2(1.43, len),
          );
        }
        wheel(ink, j, h(j) - 0.88, 1.67, 0.41, 0.41, 0.14);
        wheel(gold, j, h(j) - 0.88, 1.79, 0.21, 0.21, 0.14);
        if (j % 9 === 0) lantern(j, h(j) - 1.7, 1.9);
      }
    }
    for (let j = Math.ceil(left); j < right; j++) {
      if (car) {
        if (j % 2 === 0)
          box(snowcap, j, h(j) - 0.16, 1.88, 1, 0.14, 0.04, angle);
        if (j % 4 === 0) {
          box(ink, j, h(j) + 0.43, -1.54, 0.17, 1, 0.22);
          piece("lit", gold, j, h(j) + 0.9, -1.54, 0.21, 0.21, 0.21);
        }
      } else {
        orb(snowcap, j, h(j) - 0.24, 1.75, 1.32, 0.43 + 0.12 * sin(j), 0.54);
        peak(
          "#b4eeff",
          j + 0.23,
          h(j) - 0.68,
          1.96,
          0.39,
          0.66 + 0.37 * cos(7 * j),
          0.35,
          PI,
        );
      }
    }
  }
  function summit(s, f, t) {
    const b = f.boss;
    hut(13, -0.86, 2.8);
    for (const a of [3.84, 22.16]) {
      gate(a, 10.6, false);
      lantern(a, 7.67, -4);
      for (const j of [2.5, 4.65]) shine(a, j, -4.2, "#ff9c32", 3.1);
    }
    for (const a of [1.65, 4.84, 21.16, 24.35]) {
      box(wood, a, 1, -1.1, 0.28, 2, 0.28);
      lantern(a, 1.15, -0.81);
    }
    for (const [i, x] of s.boss.plates.entries()) {
      const lit = b.pads[i] > 0 || b.open,
        c = lit ? "#49ffaf" : i ? "#ff8060" : "#4de0ff";
      strip(x, 2.48, -1.1, 2.64, 0.18, 1.62, ink);
      strip(x, 2.61, -1.1, 2.24, 0.17, 1.58, c);
      shine(x, 2.76, 0.1, c, lit ? 2.48 : 1.45);
    }
    strip(s.boss.summon, 5.09, -1.1, 2.3, 0.24, 1.47, b.cool ? ink : gold);
    if (!b.cool) shine(s.boss.summon, 5.24, 0.4, gold, 2.8);
    if (f.win) {
      shade(13, 0, 3.7, -1.1);
      return;
    }
    shade(b.x, 0, 4.85);
    if (!b.open && !b.hurt) {
      const c = b.phase === 3 ? "#ff3650" : "#64eaff";
      piece("shield", c, b.x, 1.96, 0, 4.45, 4.61, 4.5);
      piece("ring", c, b.x, 2, 1.68, 4.33, 4.45, 0.57);
    }
    if (b.car) shade(b.car[0], 0, 4.1);
    for (const [x, dir, phase] of b.shots) {
      shade(x, 0, 2.12);
      if (phase < 3) ball(x, 0.73, t * dir);
      else {
        for (let j = 0; j < 4; j++) {
          const y = 0.47 + j * 0.86;
          piece(
            "jewel",
            j % 2 ? gold : red,
            x - dir * 0.14 * j,
            y,
            0,
            1.2,
            1.53,
            0.9,
            0.21 * dir,
          );
          shine(x, y, 0.67, "#ff6e1c", 1.85);
        }
      }
    }
    for (const [x, delay, y] of b.spikes) {
      if (delay > 0) {
        shine(x, 0.22, 1, red, 2.5);
        continue;
      }
      peak(ice, x, y + 0.69, 0, 0.83, 1.84, 0.86, PI);
    }
  }
  function embellish(s, f, p, cx, cy, r, t) {
    const near = (a) => abs(a - cx) < r + 3,
      h = (x) => ground(s, x);
    for (const x of s.springs || [])
      if (near(x)) {
        const y = h(x);
        shade(x, y, 2.45);
        orb(cream, x, y + 0.39, 0, 0.89, 1, 0.95);
        orb("#c92145", x, y + 0.76, 0, 1.98, 0.82, 1.48);
        orb("#ff6341", x, y + 0.87, 0, 1.86, 0.69, 1.41);
        for (let j = -1; j <= 1; j++)
          orb(
            snowcap,
            x + j * 0.56,
            y + 0.93,
            0.64 - abs(j) * 0.15,
            0.32,
            0.24,
            0.17,
          );
        for (const d of [-1, 1])
          orb(ink, x + 0.14 * d, y + 0.3, 0.47, 0.057, 0.17, 0.05);
      }
    for (const [arr, mask] of [
      [s.crates, p[7]],
      [s.cocoa, p[8]],
      [s.ice, f.ice],
      [s.barriers, f.broken],
      [s.flags, 0],
    ])
      arr?.forEach((a, i) => {
        if (near(a) && !(mask & (1 << i))) shade(a, h(a), 1.95);
      });
    for (const [i, [a]] of (s.gems || []).entries())
      if (near(a) && !(p[6] & (1 << i)) && s.gems[i][2] === undefined)
        shade(a, h(a), 1.2);
    for (const [i, [a, b, c]] of (s.switches || []).entries()) {
      if (near(a)) {
        const y = s.decks.find((d) => d[0] === a)[1];
        strip(
          a,
          y + 0.12,
          -1.1,
          1.87,
          0.24,
          1.64,
          f.links[i] > t ? "#45ffb6" : gold,
        );
        shine(a, y + 0.41, 0.4, gold, 2);
      }
      if (f.links[i] > t && near((b + c) / 2))
        for (let x = b; x < c; x++) deck(x + 0.5, h(x + 0.5), 1);
    }
    for (const [i, [x, y]] of (s.rings || []).entries())
      if (near(x) && !(p[19] & (1 << i))) {
        piece("ring", gold, x, h(x) + y, -0.25, 4.55, 4.55, 0.31);
        shine(x, h(x) + y, -0.37, gold, 3.35);
      }
    for (const [i, v] of f.riders.entries()) {
      const [x, y] = v;
      if (!v[21] || !near(x)) continue;
      if (v[17]) {
        piece("cube", "#70eaff", x, y + 1, 0, 1.79, 2.54, 1.72);
        box(snowcap, x - 0.42, y + 1.54, 0.9, 0.09, 0.6, 0.08, -0.48);
      }
    }
    const z = h(cx);
    for (let i = -7; i <= 7; i++) {
      const j = Math.floor(cx * 0.29) + i,
        x = j * 4 - cx * 0.16;
      const height = 8.4 + 3.8 * cos(j * 19.4);
      piece(
        "fir",
        s.id === "ridge" ? "#3f3486" : "#3b436b",
        x,
        z - 3.4 - height * 0.5 + 0.68 * sin(j * 5.7),
        6.8,
        6.8,
        height,
        1,
      );
      piece(
        "fir",
        "#7888af",
        x + 2,
        z - 6.8,
        4.8,
        6,
        7 + 3.1 * cos(j * 22.9),
        1,
      );
      orb("#90a9da", x, z - 13.3 + 0.87 * sin(j), 6, 13, 9.2, 3);
    }
  }
  return (s, f, p, cx, cy, r, t) => {
    clock = t;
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
      const y = h(cx) - 3.65 + 1.2 * cos(i * 9.6);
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
        piece(
          "tram",
          "#ffffff",
          a,
          y - 1.4,
          -7.63,
          2.34,
          2.38,
          1,
          0.06 * sin(t * 2 + i),
        );
      }
    }
    for (let i = 1; i < s.terrain.length; i++) {
      const a = s.terrain[i - 1][0],
        b = s.terrain[i][0];
      let prev = a;
      const gaps = [...s.gaps];
      if (s.boss && f.boss.tile >= 0 && f.boss.fracture <= 2.45)
        gaps.push(s.boss.tiles[f.boss.tile]);
      for (const x of [...gaps.flat().filter((v) => v > a && v < b), b]) {
        const left = Math.max(cx - r - 3, prev),
          right = Math.min(cx + r + 3, x);
        prev = x;
        const m = (left + right) / 2;
        if (right <= left || gaps.some(([u, v]) => m > u && m < v)) continue;
        span(left, right, h, car, night, !!s.boss);
      }
    }
    if (s.boss) summit(s, f, t);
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
    for (const pair of s.towers || []) {
      const [l, r] = pair;
      box(ink, (l + r) / 2, h(l) + 4.36, -1.44, r - l, 0.085, 0.14);
      for (let j = 0; j < 6; j++)
        peak(
          j % 2 ? red : gold,
          l + 0.5 + j,
          h(l) + 4.07,
          -1.4,
          0.52,
          0.59,
          0.1,
          PI + 0.12 * sin(t * 6 + j),
        );
      for (const a of pair)
        if (see(a)) {
          box(wood, a, h(a) + 2.4, -0.72, 0.52, 4.8, 0.6);
          for (let i = 1; i < 5; i++)
            box(gold, a, h(a) + i, -0.4, 0.59, 0.19, 0.17);
          strip(a, h(a) + 4.76, -0.72, 1.13, 0.33, 0.83, snowcap);
          for (const d of [-1, 1])
            box(
              wood,
              a + 0.33 * d,
              h(a) + 0.83,
              -1,
              0.22,
              1.82,
              0.27,
              0.35 * d,
            );
          wheel(ink, a, h(a) + 4, -0.28, 0.81, 0.81, 0.17);
          wheel(gold, a, h(a) + 4, -0.12, 0.47, 0.47, 0.16);
          lantern(a, h(a) + 5.29, -0.77);
        }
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
      if (s.switches?.some(([, x], n) => x === a && f.links[n] > t)) return;
      for (let j = a; j < b; j++)
        deck(j + 0.5, h(j + 0.5), 0.95, f.crumble[i] && age < 1);
    });
    embellish(s, f, p, cx, cy, r, t);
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
      strip(a, y, 0, 1.57, 1.57, 1.4, wood);
      for (const d of [-1, 1])
        box("#fde495", a + 0.64 * d, y, 0.74, 0.11, 1.4, 0.16);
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
        const [x, y] = barrel(s, a, t);
        deck(a, h(a) + 3.55, 3);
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
      for (const d of [-1, 1])
        box(wood, a + 0.33 * d, h(a) + 0.83, 0, 0.18, 1.85, 1.45, 0.36 * d);
      box(wood, a, h(a) + 0.84, 0, 0.56, 1.7, 1.8);
      piece("lit", gold, a, h(a) + 1.84, 0, 0.46, 0.45, 0.51);
      shine(a, h(a) + 1.84, 0.38, gold, 1.25 + 0.45 * sin(t * 10));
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
    for (const [id, edge] of Object.entries(edges))
      edge.count = batches[id].count;
    for (const m of Object.values(batches)) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
