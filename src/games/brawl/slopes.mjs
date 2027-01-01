import * as T from "three";
import { platformPosition } from "./camera.mjs";

// Lazily build one instanced set per visited arena. Only lifts need to move.
export function buildSlopes(scene, view, Batch, map) {
  const group = new T.Group(),
    fixed = new Batch(view, group),
    moving = new Batch(view, group);
  scene.add(group);
  const lifts = new Map(),
    ice = map.id === "aurora",
    shrine = map.id === "lantern";
  const dark = ice ? "16275d" : shrine ? "461c36" : "201838";
  const accent = ice ? "42ffea" : shrine ? "ffb41f" : "ff5615";
  const trim = ice ? "4065d8" : shrine ? "bc2e35" : "683a56";
  const snow = ice ? "c5faff" : shrine ? "fff0ef" : "ffe0ca";
  map.decks.forEach((deck, i) => {
    const node = new T.Group(),
      w = deck[2],
      main = i === 0,
      z = main ? 0 : -1.85,
      thick = main ? 3.1 : 2.2;
    const lift = map.travel?.find(([j]) => j === i);
    if (lift) lifts.set(i, node);
    const batch = lift ? moving : fixed;
    node.position.set(...platformPosition(deck, z));
    group.add(node);
    function piece(m, x, y, d, sx, sy, sz, c, theta = 0) {
      const a = Math.cos(theta),
        b = Math.sin(theta);
      batch.add(
        node,
        {
          m,
          inst: [
            [[sx * a, sx * b, 0, -sy * b, sy * a, 0, 0, 0, sz, x, y, d], c],
          ],
        },
        -2,
      );
    }
    const box = (...p) => piece(0, ...p);
    const lip = thick * 0.5;
    box(0, -0.43, 0, 2 * w - 0.1, 0.57, thick, dark);
    box(0, -0.42, lip, 2 * w - 0.3, 0.24, 0.08, lift ? accent : trim);
    box(0, -0.16, 0, 2 * w, 0.32, thick + 0.16, ice ? "93ceff" : "9da6cf");
    box(0, -0.075, 0, 2 * w + 0.04, 0.16, thick + 0.21, snow);
    for (const s of [-1, 1]) {
      const x = s * (w - 0.24);
      box(x, -0.42, lip + 0.055, 0.19, 0.43, 0.12, accent, s * 0.25);
      box(x - s * 0.3, -0.42, lip + 0.055, 0.105, 0.37, 0.13, accent, s * 0.25);
      piece(1, x, -0.112, lip, 0.54, 0.29, 0.51, snow);
    }
    if (lift) {
      for (const s of [-1, 1]) {
        box(s * (w - 0.5), -0.77, 0, 0.74, 0.28, 1.9, trim);
        box(s * (w - 0.5), -0.93, 0, 0.43, 0.08, 1.5, accent);
        box(
          s * 0.2,
          -0.39,
          lip + 0.08,
          0.47,
          0.12,
          0.1,
          dark,
          s * (lift[1] ? -0.46 : 0.46),
        );
      }
      return;
    }
    const n = Math.ceil((2 * w) / 0.82);
    for (let j = 0; j < n; j++) {
      const x = 2 * w * ((j + 0.5) / n - 0.5),
        v = 0.5 + 0.5 * Math.sin(j * 54 + i * 33);
      if (shrine) {
        box(x, -0.68, 0.43, 0.22, 0.22, thick - 0.36, "782332");
        piece(1, x, -0.68, lip + 0.23, 0.16, 0.16, 0.11, "ffd263");
      } else if (ice) {
        const h = (0.28 + v * 0.83) * (main ? 2 : 1);
        piece(
          2,
          x,
          -0.55 - h * 0.5,
          0.42,
          0.72,
          h,
          1.25,
          j % 2 ? "52b2f6" : "87dcfa",
          Math.PI + 0.17 * (v - 0.5),
        );
        piece(
          2,
          x + 0.28,
          -0.63 - h * 0.2,
          0.71,
          0.3,
          h * 0.51,
          0.45,
          "c6fdff",
          Math.PI,
        );
      } else {
        const h = 0.38 + v * (main ? 1.8 : 0.57);
        box(
          x,
          -0.58 - h * 0.5,
          0.15,
          0.8,
          h,
          1.61,
          j % 2 ? "45243e" : "312140",
          0.24 * (0.5 - v),
        );
        box(
          x,
          -0.65 - h * 0.34,
          0.98,
          0.054,
          h * 0.58,
          0.09,
          "ff7735",
          0.15 * (v - 0.5),
        );
      }
    }
    if (shrine)
      for (const s of [-1, 1]) {
        const x = s * (w - 0.84);
        box(x, -0.86, 0.4, 0.055, 0.51, 0.055, "42172c");
        piece(1, x, -1.16, 0.42, 0.44, 0.59, 0.44, "ff4e1a");
        piece(1, x, -1.16, 0.48, 0.418, 0.41, 0.44, "ffc34c");
        box(x, -1.45, 0.42, 0.24, 0.088, 0.27, dark);
        box(x, -1.6, 0.42, 0.06, 0.26, 0.08, accent);
      }
    if (main) {
      for (let j = 0; j < Math.floor(w); j++) {
        const x = (j - (Math.floor(w) - 1) / 2) * 2;
        if (shrine) {
          box(x, -2.53, -0.41, 1.88, 3.45, 1.25, "572233");
          box(x, -2.08, 0.25, 1.59, 1.65, 0.1, "ff9843");
          for (let k = -1; k <= 1; k++)
            box(x + 0.4 * k, -2.08, 0.36, 0.065, 1.66, 0.08, "973736");
          box(x, -2.16, 0.36, 1.65, 0.079, 0.09, "973736");
        } else {
          box(
            x,
            -3,
            -0.52,
            2,
            4.6,
            1.89,
            j % 2 ? dark : trim,
            Math.sin(j) * 0.12,
          );
          piece(
            3,
            x,
            -2.1,
            -0.06,
            1.96,
            2.6,
            1.22,
            ice ? "314f9e" : "401e3f",
            Math.PI,
          );
        }
      }
      for (const x of map.vents ?? []) {
        box(x, -0.09, 0.05, 2.12, 0.24, thick + 0.36, dark);
        box(x, 0.036, 0.05, 1.93, 0.045, thick + 0.38, "ff5814");
        for (let k = -3; k <= 3; k++)
          box(x + k * 0.27, 0.072, 0.05, 0.13, 0.06, thick + 0.42, dark);
      }
    }
    for (const [x, y] of map.pads ?? []) {
      if (y !== deck[1] || Math.abs(x - deck[0]) > w) continue;
      const u = x - deck[0];
      box(u, -0.06, 0, 1.97, 0.27, thick + 0.41, dark);
      box(u, 0.05, 0, 1.79, 0.17, thick + 0.45, accent);
      for (const s of [-1, 1])
        box(
          u + s * 0.27,
          -0.4,
          lip + 0.14,
          0.67,
          0.17,
          0.12,
          "ffea62",
          -s * 0.51,
        );
    }
  });
  group.updateMatrixWorld(true);
  fixed.build();
  moving.build();
  return {
    group,
    update(g) {
      if (!lifts.size) return;
      for (const [i, n] of lifts) {
        n.position.set(...platformPosition(g.platforms[i], -1.85));
        n.updateMatrixWorld(true);
      }
      moving.refresh();
    },
  };
}
