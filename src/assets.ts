import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { palette, type Look } from "./types";
import { bump } from "./audio.js";
// Panda Race skier-view.js hat profiles, scaled to the new bear's head.
export function createAssets() {
  const shared = new Set<object>(),
    cache = new Map<string, T.BufferGeometry>();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.76,
  });
  shared.add(mat);
  function panda(p: Look) {
    const key = [p.fur, p.hat, p.face, p.scarf].join(":");
    let geo = cache.get(key);
    if (!geo) {
      const parts: T.BufferGeometry[] = [];
      const black = ["#222039", "#693d35", "#344798", "#204e48"][p.fur],
        white = ["#fffbed", "#ffebc8", "#e4f7ff", "#f1ffdc"][p.fur],
        accent = palette[p.scarf];
      function add(
        g: T.BufferGeometry,
        c: string,
        x: number,
        y: number,
        z: number,
        a = 0,
      ) {
        g.rotateZ(a);
        g.translate(x, y, z);
        const colors = [],
          color = new T.Color(c);
        for (let i = 0; i < g.attributes.position.count; i++)
          colors.push(color.r, color.g, color.b);
        g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
        parts.push(g);
      }
      function ball(
        c: string,
        x: number,
        y: number,
        z: number,
        w: number,
        h = w,
        d = w,
        a = 0,
      ) {
        add(new T.SphereGeometry(1, 16, 12).scale(w, h, d), c, x, y, z, a);
      }
      ball(black, 0, 0.59, 0, 0.48, 0.49, 0.39);
      ball(white, 0, 0.49, 0.13, 0.405, 0.38, 0.32);
      ball(white, 0, 1.25, 0, 0.73, 0.62, 0.59);
      for (const s of [-1, 1]) {
        ball(black, s * 0.51, 1.69, -0.03, 0.245, 0.25, 0.16);
        ball("#f6a093", s * 0.53, 1.71, 0.095, 0.115, 0.12, 0.04);
        ball(black, s * 0.48, 0.64, 0, 0.146, 0.29, 0.17, s * 0.48);
        ball(black, s * 0.26, 0.16, 0.09, 0.21, 0.16, 0.25);
        ball(black, s * 0.275, 1.26, 0.499, 0.158, 0.218, 0.08, s * 0.54);
        if (p.face === 1)
          ball("#ffeece", s * 0.268, 1.25, 0.58, 0.085, 0.022, 0.024, s * 0.2);
        else {
          ball("#111126", s * 0.264, 1.27, 0.567, 0.087, 0.102, 0.036);
          ball("#fff", s * 0.245, 1.311, 0.602, 0.032);
        }
        ball("#ff9888", s * 0.425, 1.1, 0.464, 0.085, 0.047, 0.036);
      }
      ball(white, 0, 1.082, 0.536, 0.2, 0.14, 0.086);
      ball("#241f32", 0, 1.124, 0.625, 0.08, 0.049, 0.03);
      ball(
        p.face === 2 ? "#ed4964" : "#382539",
        0,
        1.027,
        0.618,
        0.055,
        p.face === 2 ? 0.072 : 0.018,
        0.016,
      );
      ball(accent, 0, 0.842, 0, 0.53, 0.123, 0.468);
      ball(accent, 0.283, 0.66, 0.39, 0.092, 0.229, 0.059, 0.32);
      if (p.hat === 1) {
        ball(accent, 0, 1.784, -0.04, 0.45, 0.32, 0.42);
        ball(accent, 0, 1.735, 0, 0.52, 0.135, 0.46);
        ball("#fff5da", 0, 2.124, 0, 0.135);
      }
      if (p.hat === 2) {
        ball(accent, 0.07, 1.838, 0, 0.51, 0.173, 0.49, -0.24);
        add(
          new T.CylinderGeometry(0.018, 0.027, 0.12, 6),
          black,
          0.13,
          2.049,
          -0.06,
          -0.24,
        );
      }
      if (p.hat === 3) {
        add(new T.CylinderGeometry(0.29, 0.31, 0.3, 18), "#fff", 0, 1.93, 0);
        for (let i = 0; i < 7; i++)
          ball(
            i % 2 ? "#fff" : "#fff4e1",
            Math.sin(i * 0.898) * 0.21,
            2.09,
            Math.cos(i * 0.898) * 0.21,
            0.175,
          );
      }
      geo = mergeGeometries(parts);
      parts.forEach((g) => g.dispose());
      if (cache.size >= 24) {
        const oldest = cache.keys().next().value!;
        const old = cache.get(oldest)!;
        cache.delete(oldest);
        shared.delete(old);
        old.dispose();
      }
      cache.set(key, geo);
      shared.add(geo);
    } else {
      cache.delete(key);
      cache.set(key, geo);
    }
    const rig = new T.Group();
    rig.add(new T.Mesh(geo, mat));
    return rig;
  }
  return { shared, panda, impact: bump };
}
