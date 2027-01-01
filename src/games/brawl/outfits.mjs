import * as T from "three";
import { heroes } from "./heroes.mjs";
// Decorative armor and equipment are joint-local, using the existing two
// instanced primitive batches. No new objects or draw calls on a hero swap.
function tailor({ skis, id, color: c, accent: a, trim: d }) {
  const shapes = [[], []],
    white = "#fffcde",
    black = "#141935";
  function shape(k, j, col, x, y, z, w, h, l, r = 0) {
    const m = new T.Matrix4().makeRotationZ(r);
    m.scale(new T.Vector3(w, h, l));
    m.setPosition(x, y, z);
    shapes[k].push({ joint: j, color: new T.Color(col), local: m });
  }
  const box = (...args) => shape(0, ...args),
    oval = (...args) => shape(1, ...args);
  const H = "head",
    T0 = "torso";
  const strap = (col, x, y, w, h, r = 0) =>
    box(T0, col, x, y, 0.305, w, h, 0.052, r);
  const crest = (col, x, y, w, h, r = 0) =>
    box(H, col, x, y, 0.503, w, h, 0.07, r);
  if (!skis) {
    // Sidecut, steel edge, kick tips, bindings and top sheet share one rigid frame.
    const b = "board";
    box(b, black, 0, 0, 0, 2.42, 0.13, 0.74);
    box(b, c, 0, 0.06, 0, 2.44, 0.09, 0.77);
    box(b, a, 0, 0.006, 0.38, 2.34, 0.045, 0.042);
    for (const s of [-1, 1]) {
      box(b, d, s * 0.465, 0.147, 0, 0.47, 0.13, 0.59);
      box(b, a, s * 0.465, 0.16, 0.304, 0.33, 0.065, 0.04);
      box(b, black, s * 1.34, 0.064, 0, 0.4, 0.14, 0.75, s * 0.43);
      box(b, c, s * 1.33, 0.121, 0, 0.41, 0.092, 0.78, s * 0.43);
      oval(b, a, s * 1.485, 0.183, 0, 0.34, 0.145, 0.77, s * 0.43);
      box(b, a, s * 0.96, 0.112, 0, 0.18, 0.032, 0.775);
      box(b, white, s * 0.77, 0.112, 0, 0.082, 0.032, 0.775);
    }
  }
  for (const s of [-1, 1]) {
    const arm = s < 0 ? "arms0" : "arms1",
      pole = s < 0 ? "poles0" : "poles1";
    switch (id) {
      case "comet": // swept racing fins and exhaust tubes
        box(H, a, s * 0.58, 0.57, -0.03, 0.19, 0.68, 0.21, -s * 1.02);
        box(H, c, s * 0.6, 0.44, -0.02, 0.19, 0.54, 0.22, -s * 1.18);
        oval(H, d, s * 0.51, 0.35, 0.12, 0.24, 0.32, 0.34);
        strap(a, s * 0.15, 0.36, 0.33, 0.12, s * 0.58);
        box(T0, d, s * 0.46, 0.39, -0.28, 0.21, 0.77, 0.26, s * 0.16);
        oval(T0, a, s * 0.51, 0.02, -0.24, 0.22, 0.18, 0.23);
        break;
      case "frost": // sapphire crystal crown, pale fur shoulders
        box(H, a, s * 0.31, 0.82, -0.02, 0.225, 0.54, 0.24, -s * 0.45);
        box(H, c, s * 0.52, 0.64, -0.07, 0.18, 0.47, 0.18, -s * 0.86);
        oval(arm, white, 0, -0.1, 0, 0.54, 0.34, 0.53);
        box(arm, a, 0, -0.65, 0.13, 0.29, 0.29, 0.2, 0.785);
        strap(a, s * 0.13, 0.34, 0.12, 0.56, -s * 0.48);
        break;
      case "quake": // heavy industrial helmet and hammer poles
        oval(arm, d, 0, -0.1, 0.04, 0.63, 0.54, 0.59);
        oval(arm, c, 0, -0.02, 0.04, 0.65, 0.43, 0.61);
        box(pole, d, 0, -0.98, 0, 0.54, 0.35, 0.35);
        box(pole, c, 0, -0.98, 0.1, 0.22, 0.4, 0.26);
        strap(d, s * 0.19, 0.33, 0.12, 0.56);
        strap(a, s * 0.19, 0.34, 0.14, 0.12);
        break;
      case "vortex": // wind swept feathers and layered wing pack
        for (let k = 0; k < 3; k++)
          oval(
            T0,
            k === 1 ? a : c,
            s * (0.62 + 0.06 * k),
            0.27 + k * 0.21,
            -0.4,
            0.95,
            0.22,
            0.16,
            s * (0.38 + k * 0.14),
          );
        oval(H, d, s * 0.47, 0.55, 0, 0.26, 0.51, 0.3, -s * 0.57);
        oval(H, a, s * 0.51, 0.66, 0.11, 0.13, 0.46, 0.1, -s * 0.64);
        break;
      case "blink": // pointed hood, twin blades
        box(H, d, 0.406 * s, 0.68, -0.055, 0.36, 0.57, 0.37, -s * 0.44);
        box(H, a, 0.42 * s, 0.76, 0.14, 0.19, 0.31, 0.08, -s * 0.44);
        box(pole, a, 0, -0.75, 0, 0.114, 0.82, 0.11);
        box(pole, white, 0, -0.75, 0.06, 0.046, 0.76, 0.04);
        box(pole, d, 0, -0.31, 0, 0.4, 0.11, 0.17);
        strap(a, s * 0.11, 0.44, 0.25, 0.082, s * 0.7);
        break;
      case "medic": // rescue radio and padded white cap
        oval(H, c, s * 0.48, 0.3, 0.045, 0.32, 0.51, 0.43);
        oval(H, white, s * 0.53, 0.33, 0.145, 0.25, 0.3, 0.31);
        box(T0, white, s * 0.38, 0.34, -0.23, 0.34, 0.73, 0.32);
        box(arm, white, 0, -0.19, 0.12, 0.33, 0.28, 0.23);
        break;
      case "mine": // striped engineer, mine canisters, ear protection
        oval(H, d, s * 0.52, 0.38, 0.09, 0.37, 0.55, 0.45);
        oval(H, a, s * 0.54, 0.4, 0.19, 0.27, 0.32, 0.3);
        oval(T0, d, s * 0.42, 0.45, -0.32, 0.45, 0.71, 0.41);
        box(arm, d, 0, -0.22, 0, 0.355, 0.13, 0.36);
        strap(d, 0, 0.35 + s * 0.101, 0.58, 0.097, -0.24);
        break;
      case "hook": // weathered cap, coil of rope and grappling picks
        oval(arm, a, 0, -0.15, 0.03, 0.45, 0.32, 0.48);
        box(pole, d, 0, -0.45, 0, 0.105, 1.15, 0.12);
        box(pole, a, 0, -1, 0.01, 0.62, 0.125, 0.125, -s * 0.26);
        box(pole, white, 0.26 * s, -0.83, 0, 0.095, 0.25, 0.16, s * 0.44);
        oval(H, a, s * 0.46, 0.37, 0.105, 0.27, 0.45, 0.31);
        strap(a, s * 0.18, 0.34, 0.1, 0.64, -0.18);
        break;
      case "bolt": // lightning horns and long split cape
        box(H, a, s * 0.5, 0.66, 0.02, 0.19, 0.61, 0.23, -s * 0.8);
        box(H, a, s * 0.68, 0.93, 0.03, 0.15, 0.42, 0.17, -s * 0.14);
        oval(T0, c, 0.37 * s, 0.02, -0.39, 0.53, 1.38, 0.16, s * 0.31);
        oval(arm, a, 0, -0.13, 0, 0.5, 0.22, 0.5);
        break;
    }
  }
  switch (id) {
    case "comet":
      oval(H, c, 0, 0.78, -0.08, 0.23, 0.42, 0.48);
      break;
    case "frost":
      box(H, white, 0, 0.92, 0, 0.31, 0.41, 0.31, 0.78);
      crest(a, 0, 0.51, 0.27, 0.27, 0.78);
      break;
    case "quake":
      box(H, c, 0, 0.42, 0.2, 1.35, 0.14, 0.77);
      oval(H, c, 0, 0.59, 0, 1.11, 0.68, 0.88);
      box(H, d, 0, 0.77, 0.16, 0.18, 0.34, 0.61);
      oval(H, d, 0, 0.59, 0.48, 0.4, 0.39, 0.12);
      oval(H, white, 0, 0.59, 0.55, 0.26, 0.26, 0.12);
      break;
    case "vortex":
      oval(H, a, 0, 0.81, 0.01, 0.25, 0.66, 0.19, -0.47);
      strap(white, 0, 0.32, 0.31, 0.31, 0.78);
      strap(c, 0, 0.32, 0.18, 0.18, 0.78);
      break;
    case "blink":
      oval(H, d, 0, 0.45, -0.06, 1.26, 0.91, 0.86);
      crest(a, 0, 0.47, 0.71, 0.077, -0.06);
      break;
    case "medic":
      oval(H, white, 0, 0.54, 0, 1.2, 0.74, 0.85);
      crest(c, 0, 0.58, 0.36, 0.12);
      crest(c, 0, 0.58, 0.12, 0.35);
      box(T0, d, 0.52, 0.96, -0.3, 0.046, 0.88, 0.05, -0.12);
      strap(white, 0, 0.33, 0.37, 0.14);
      strap(white, 0, 0.33, 0.14, 0.36);
      break;
    case "mine":
      box(H, d, 0, 0.87, 0, 0.064, 0.48, 0.07, 0.21);
      oval(H, c, -0.05, 1.12, 0, 0.24, 0.24, 0.24);
      box(H, d, 0, 0.47, 0.42, 0.92, 0.26, 0.15);
      for (const x of [-0.23, 0, 0.23]) crest(a, x, 0.47, 0.11, 0.15);
      break;
    case "hook":
      oval(H, d, 0, 0.61, 0.02, 1.25, 0.52, 0.8);
      oval(H, a, 0.21, 0.45, 0.45, 1.23, 0.15, 0.45, -0.07);
      crest(white, 0, 0.65, 0.25, 0.22, 0.78);
      strap(white, 0, 0.24, 0.44, 0.075);
      break;
    case "bolt":
      crest(a, 0.035, 0.61, 0.15, 0.3, -0.62);
      crest(a, -0.035, 0.43, 0.15, 0.27, -0.62);
      strap(a, 0.02, 0.42, 0.14, 0.27, -0.62);
      strap(a, -0.04, 0.26, 0.14, 0.27, -0.62);
      break;
  }
  return shapes;
}
const outfits = heroes.map(tailor);
export function reserveOutfits(batch, rigs) {
  for (let kind = 0; kind < 2; kind++) {
    const count = Math.max(...outfits.map((o) => o[kind].length));
    rigs.forEach((r, idx) => {
      for (let j = 0; j < count; j++)
        batch.parts.get(kind).push({
          idx,
          n: r.root,
          local: new T.Matrix4(),
          color: new T.Color(),
          kind,
          j,
        });
    });
  }
}
export function dress(batch, rigs, lineup) {
  const suits = new Map();
  for (const [kind, list] of batch.parts) {
    const mesh = batch.nodes.find((b) => b.list === list)?.mesh;
    list.forEach((p, index) => {
      const h = lineup[p.idx],
        hero = heroes[h],
        rig = rigs[p.idx];
      if (!suits.has(h))
        suits.set(
          h,
          [hero.color, hero.accent, hero.trim].map((c) => new T.Color(c)),
        );
      const [main, accent, dark] = suits.get(h);
      if (p.j !== undefined) {
        const extra = outfits[h][kind][p.j];
        p.hidden = !extra;
        if (extra) {
          p.local = extra.local;
          p.n = rig[extra.joint];
          p.color = extra.color;
        }
      } else {
        const col = p.original;
        if (
          p.n.parent === rig.boots0 ||
          p.n.parent === rig.boots1 ||
          p.n === rig.poles0 ||
          p.n === rig.poles1
        )
          p.hidden = !hero.skis;
        if (p.n === rig.head) {
          const y = p.local.elements[13];
          p.hidden =
            y > 0.79 || (p.local.elements[14] > 0.35 && h !== 0 && h !== 3);
        }
        if (col === "f63a47ff") p.color = p.n === rig.scarf ? accent : main;
        if (col === "8f2229ff") p.color = dark;
        if (col === "fff3daff" || col === "ffc43cff") p.color = accent;
        if (col === "19233fff") p.color = dark;
        if (hero.skis && p.n.parent === rig.boots0 && col === "f63a47ff")
          p.color = accent;
      }
      if (mesh) mesh.setColorAt(index, p.color);
    });
    if (mesh) mesh.instanceColor.needsUpdate = true;
  }
}
