// Adapted from Panda Race stages/kit.js. No skis or racing scenery are bundled.
import * as THREE from "three";
import { uvAt, bleach, dressHead, suitMaterial } from "./skier-view.js";
import { cutout } from "./friend-view.js";
// One skinned mesh each, so a person is one draw call. Faces +z; the left hand is at +x.
const J = {
    // joint: [parent, x, y, z at rest]
    hips: [null, 0, 0.95, 0],
    chest: ["hips", 0, 1.12, 0],
    head: ["chest", 0, 1.5, 0],
    armL: ["chest", 0.2, 1.4, 0],
    foreL: ["armL", 0.245, 1.13, 0],
    armR: ["chest", -0.2, 1.4, 0],
    foreR: ["armR", -0.245, 1.13, 0],
    thighL: ["hips", 0.095, 0.92, 0],
    shinL: ["thighL", 0.1, 0.5, 0],
    thighR: ["hips", -0.095, 0.92, 0],
    shinR: ["thighR", -0.1, 0.5, 0],
  },
  NAMES = Object.keys(J);
const bodies = {};
/** low: fewer corners, for bystanders. bare: no helmet, so a hat can go on. */
function bodyGeometry(low = false, bare = false, headless = false) {
  // headless: friend-view.js brings its own head
  const key = `${low},${bare},${headless}`;
  if (bodies[key]) return bodies[key];
  const P = [],
    N = [],
    C = [],
    UV = [],
    SI = [],
    SW = [],
    I = [],
    col = (c) => new THREE.Color(c);
  // slot: which colour the vertex takes. Red channel > 2 marks the jacket, > 1 its darker trim; see recolour().
  const tube = (rings, seg, slot, w, part) => {
    if (low) {
      seg = seg > 12 ? 8 : 5;
      if (typeof slot === "function" && rings.length === 11) {
        const f = slot;
        slot = (i, k) => f(i, k * 2);
      }
    } // rings: [x, y, z, rx, rz]
    const b0 = P.length / 3;
    rings.forEach(([x, y, z, rx, rz], i) => {
      const a = rings[Math.max(0, i - 1)],
        b = rings[Math.min(rings.length - 1, i + 1)],
        dy = b[1] - a[1],
        dr = b[3] - a[3],
        ny = dy ? -dr / dy : 0;
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * Math.PI * 2,
          c = Math.cos(t),
          s = Math.sin(t),
          n = new THREE.Vector3((c / rx) * 0.1, 0, (s / rz) * 0.1).normalize();
        n.y = Math.max(-3, Math.min(3, ny * (dy < 0 ? 1 : 1)));
        n.normalize();
        P.push(x + c * rx, y, z + s * rz);
        N.push(n.x, n.y, n.z);
        const q = typeof slot === "function" ? slot(i, k, t) : slot;
        C.push(...q);
        UV.push(...uvAt(q[0] >= 1.5 ? part : null, k / seg, y));
        const [j0, j1, f] = w(y);
        SI.push(j0, j1, 0, 0);
        SW.push(1 - f, f, 0, 0);
      }
    });
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < seg; k++) {
        const a = b0 + i * (seg + 1) + k,
          b = a + seg + 1;
        rings.at(-1)[1] > rings[0][1]
          ? I.push(a, b, a + 1, b, b + 1, a + 1)
          : I.push(a, a + 1, b, b, a + 1, b + 1);
      }
  };
  const j = (n) => NAMES.indexOf(n),
    one = (n) => () => [j(n), 0, 0],
    sm = THREE.MathUtils.smoothstep,
    two = (lo, hi, y, w) => (v) => [j(lo), j(hi), sm(v, y - w, y + w)];
  const JK = [3, 0, 0],
    TR = [1.5, 0, 0],
    PT = [2, 0, 0],
    q = (c) => {
      const k = col(c);
      return [k.r, k.g, k.b];
    },
    SKIN = q("#d9a37e"),
    BLK = q("#1b1d20"),
    BOOT = q("#2b2e33");
  tube(
    [
      [0, 0.86, 0, 0.001, 0.001],
      [0, 0.86, 0, 0.15, 0.11],
      [0, 0.93, 0, 0.168, 0.118],
      [0, 1.03, 0, 0.165, 0.112],
      [0, 1.15, 0.004, 0.172, 0.115],
      [0, 1.28, 0.008, 0.19, 0.125],
      [0, 1.38, 0.004, 0.195, 0.12],
      [0, 1.45, 0, 0.16, 0.1],
      [0, 1.49, 0, 0.085, 0.078],
      [0, 1.545, 0, 0.078, 0.074],
      [0, 1.55, 0, 0.001, 0.001],
    ],
    16,
    (i, k) =>
      i < 3
        ? PT
        : i > 7
          ? TR
          : (k % 16 === 4 || k % 16 === 12) && i < 7
            ? TR
            : JK,
    two("hips", "chest", 1.1, 0.1),
    "torso",
  );
  if (!headless) {
    // head: face, helmet, goggles
    const ball = (y, z, r, a, b, slot, sx = 1, sz = 1) => {
      const n = low ? 5 : 9,
        rg = [];
      for (let i = 0; i <= n; i++) {
        const t = a + ((b - a) * i) / n;
        rg.push([
          0,
          y - Math.cos(t) * r,
          z,
          Math.max(0.001, Math.sin(t) * r * sx),
          Math.max(0.001, Math.sin(t) * r * sz),
        ]);
      }
      tube(rg, 16, slot, one("head"));
    };
    ball(1.635, 0.012, 0.108, 0, Math.PI, SKIN, 0.92, 1.02);
    if (!bare) ball(1.675, -0.008, 0.137, 1.25, Math.PI, JK, 0.98, 1.1);
    const b0 = P.length / 3,
      n = 10;
    for (let i = 0; i <= n; i++) {
      const t = -1.15 + (2.3 * i) / n;
      for (const [y, r] of [
        [1.622, 0.118],
        [1.635, 0.134],
        [1.69, 0.137],
        [1.703, 0.12],
      ]) {
        P.push(Math.sin(t) * r, y, 0.01 + Math.cos(t) * r * 1.02);
        N.push(Math.sin(t), 0, Math.cos(t));
        C.push(...(y > 1.63 && y < 1.7 ? q("#ff9d2e") : BLK));
        UV.push(...uvAt());
        SI.push(j("head"), 0, 0, 0);
        SW.push(1, 0, 0, 0);
      }
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const a = b0 + i * 4 + k;
        I.push(a, a + 4, a + 1, a + 4, a + 5, a + 1);
      }
  }
  for (const s of ["L", "R"]) {
    const k = s === "L" ? 1 : -1;
    tube(
      [
        [0.2 * k, 1.46, 0, 0.001, 0.001],
        [0.2 * k, 1.45, 0, 0.05, 0.055],
        [0.208 * k, 1.4, 0, 0.072, 0.074],
        [0.225 * k, 1.27, 0, 0.062, 0.064],
        [0.242 * k, 1.15, 0, 0.054, 0.056],
        [0.247 * k, 1.1, 0.002, 0.054, 0.056],
        [0.25 * k, 0.98, 0.006, 0.05, 0.052],
        [0.252 * k, 0.92, 0.01, 0.046, 0.048],
        [0.252 * k, 0.915, 0.01, 0.05, 0.056],
        [0.252 * k, 0.85, 0.016, 0.05, 0.062],
        [0.252 * k, 0.78, 0.022, 0.036, 0.05],
        [0.252 * k, 0.76, 0.022, 0.001, 0.001],
      ],
      10,
      (i) => (i > 7 ? BLK : i > 5 ? TR : JK),
      (y) =>
        y > 1.3
          ? [j("arm" + s), 0, 0]
          : [j("fore" + s), j("arm" + s), sm(y, 1.07, 1.19)],
      "arm" + s,
    );
    tube(
      [
        [0.095 * k, 0.95, 0, 0.001, 0.001],
        [0.095 * k, 0.94, 0, 0.08, 0.09],
        [0.097 * k, 0.84, 0, 0.092, 0.1],
        [0.1 * k, 0.68, 0.003, 0.08, 0.088],
        [0.1 * k, 0.54, 0.006, 0.068, 0.074],
        [0.1 * k, 0.46, 0.004, 0.066, 0.072],
        [0.1 * k, 0.3, -0.004, 0.066, 0.074],
        [0.1 * k, 0.23, -0.004, 0.07, 0.078],
      ],
      10,
      PT,
      (y) =>
        y > 0.75
          ? [j("thigh" + s), 0, 0]
          : [j("shin" + s), j("thigh" + s), sm(y, 0.43, 0.57)],
      "leg" + s,
    );
    tube(
      [
        [0.1 * k, 0.3, -0.004, 0.062, 0.07],
        [0.1 * k, 0.27, -0.002, 0.07, 0.08],
        [0.1 * k, 0.13, 0.012, 0.062, 0.092],
        [0.1 * k, 0.08, 0.045, 0.06, 0.135],
        [0.1 * k, 0.02, 0.05, 0.062, 0.145],
        [0.1 * k, 0, 0.05, 0.06, 0.142],
        [0.1 * k, 0, 0.05, 0.001, 0.001],
      ],
      10,
      (i) => (i > 3 ? BLK : BOOT),
      one("shin" + s),
    );
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, n] of [
    ["position", P, 3],
    ["normal", N, 3],
    ["color", C, 3],
    ["uv", UV, 2],
    ["skinWeight", SW, 4],
  ])
    g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4));
  g.setIndex(I);
  return (bodies[key] = g);
}
export function rig(look) {
  const low = false,
    col = look.col;
  const geo = dressHead(
      bleach(bodyGeometry(low, true, look.who > 0)),
      look,
      col,
      NAMES.indexOf("head"),
    ),
    mesh = new THREE.SkinnedMesh(geo, suitMaterial(look, col)),
    parts = {},
    bones = NAMES.map((n) => {
      const b = (parts[n] = new THREE.Bone()),
        [p, x, y, z] = J[n];
      if (p) {
        const q = J[p];
        b.position.set(x - q[1], y - q[2], z - q[3]);
        parts[p].add(b);
      } else b.position.set(x, y, z);
      return b;
    });
  if (look?.who) parts.head.add(cutout(look.who));
  mesh.add(parts.hips);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const g = new THREE.Group();
  g.add(mesh);
  function run(ph) {
    const p = parts,
      s = Math.sin(ph),
      c = Math.cos(ph),
      lean = 0;
    for (const [n, a] of [
      ["L", ph],
      ["R", ph + Math.PI],
    ]) {
      const u = Math.sin(a),
        w = Math.cos(a);
      p["thigh" + n].rotation.x = -0.35 - u * 0.85;
      p["shin" + n].rotation.x =
        0.35 + Math.max(0, 0.55 - u * 0.5 + w * 0.95) * 0.95;
      const o = n === "L" ? 1 : -1;
      p["arm" + n].rotation.set(0.1 + u * 0.85, 0, o * 0.14);
      p["fore" + n].rotation.x = -1.55 - u * 0.25;
    }
    p.hips.position.y = 0.915 + Math.abs(c) * 0.055;
    p.hips.rotation.set(0.1, s * 0.12, lean * 0.14);
    p.chest.rotation.set(0.12, -s * 0.24, lean * 0.1);
    p.head.rotation.set(-0.16, s * 0.1, -lean * 0.1);
  }
  return { g, parts, run };
}
