import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const teams = ["#ec283d", "#2278ef"];
export function canvasMap(
  w: number,
  h: number,
  paint: (g: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
// Bake rigid colored parts into a single mesh per assembly.
export function solid() {
  const parts: T.BufferGeometry[] = [];
  function add(
    geo: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    const a = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    r = 0,
  ) {
    add(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      rx,
      ry,
    );
  }
  function build() {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.49,
        metalness: 0.18,
      }),
    );
    parts.forEach((g) => g.dispose());
    return mesh;
  }
  return { box, add, build };
}
export function car(team: number, number: number, color = teams[team]) {
  const group = new T.Group(),
    body = solid(),
    { box, add } = body;
  const paint = color,
    rubber = "#151925",
    glass = "#29435b",
    chrome = "#b3c9d5";
  box(paint, 0, 0.83, 0, 2.08, 0.95, 4.08, 0, 0, 0.14);
  box(paint, 0, 1.23, -1.33, 2.02, 0.23, 1.39, -0.06, 0, 0.08);
  box(rubber, 0, 0.52, 0, 2.14, 0.34, 4.22, 0, 0, 0.09);
  box(glass, 0, 1.64, 0.62, 1.88, 0.8, 2.34, 0, 0, 0.09);
  box(paint, 0, 2.06, 0.63, 1.91, 0.14, 2.54, 0, 0, 0.07);
  box(glass, 0, 1.64, -0.83, 1.83, 0.94, 0.08, 0.57);
  box(glass, 0, 1.65, 1.92, 1.85, 0.87, 0.1, -0.19);
  box("#59768c", 0, 1.88, 1.936, 1.73, 0.085, 0.02, -0.19);
  for (let j = 0; j < 5; j++)
    box(
      "#152d43",
      0,
      1.41 + j * 0.096,
      2.026 - j * 0.018,
      1.72,
      0.015,
      0.016,
      -0.19,
    );
  box("#7fa2ba", 0, 1.97, 1.924, 1.76, 0.024, 0.017, -0.19);
  box("#161d29", 0, 1.22, 2.046, 0.35, 0.057, 0.04);
  box(rubber, 0, 1.29, 1.99, 1.89, 0.06, 0.07);
  box(rubber, 0, 1.53, 2.028, 0.05, 0.05, 0.05);
  box(rubber, 0.24, 1.59, 2, 0.71, 0.036, 0.038, 0, 0.035);
  box(paint, 0, 2.09, 1.89, 1.99, 0.09, 0.28, 0, 0, 0.03);
  box(rubber, 0, 0.96, -2.038, 1.28, 0.33, 0.05);
  for (const s of [-1, 1]) {
    box("#54738a", s * 0.944, 1.93, 0.62, 0.012, 0.08, 2.35);
    box(paint, s * 0.932, 1.65, -0.83, 0.092, 0.99, 0.115, 0.57);
    box(paint, s * 0.93, 1.65, 1.91, 0.125, 0.88, 0.14, -0.19);
    box(rubber, s * 0.945, 1.67, 0.61, 0.063, 0.79, 0.12);
    box(rubber, s * 1.05, 0.74, 0, 0.05, 0.12, 3.92);
    box(rubber, s * 1.04, 1.15, 0.43, 0.045, 0.063, 0.24);
    box(rubber, s * 1.1, 1.43, -0.74, 0.29, 0.16, 0.19, 0, 0, 0.042);
    box("#fff4b8", s * 0.803, 1, -2.046, 0.376, 0.275, 0.066);
    box("#ffad36", s * 0.876, 1.14, 2.03, 0.236, 0.14, 0.08);
    box("#ff2636", s * 0.876, 0.97, 2.048, 0.25, 0.186, 0.07);
    box("#ffe0b5", s * 0.876, 0.829, 2.04, 0.235, 0.058, 0.07);
    for (const [r, z, c] of [
      [0.234, 2.14, rubber],
      [0.216, 2.207, chrome],
      [0.175, 2.23, "#24192b"],
    ] as const)
      add(
        new T.CylinderGeometry(r, r, 0.3, 16),
        c,
        s * 0.59,
        0.51,
        z,
        Math.PI / 2,
      );
  }
  group.add(body.build());
  const wheel = solid();
  for (const [r, w, c] of [
    [0.437, 0.32, rubber],
    [0.312, 0.342, chrome],
    [0.221, 0.354, "#475869"],
    [0.12, 0.37, chrome],
  ] as const)
    wheel.add(
      new T.CylinderGeometry(r, r, w, 20),
      c,
      0,
      0,
      0,
      0,
      0,
      Math.PI / 2,
    );
  for (let j = 0; j < 8; j++)
    wheel.box(
      chrome,
      0,
      0.18 * Math.cos(j * 0.7854),
      0.18 * Math.sin(j * 0.7854),
      0.36,
      0.195,
      0.041,
      j * 0.7854,
    );
  const tire = wheel.build();
  const wheels = [-1, 1].flatMap((s) =>
    [-1.32, 1.32].map((z) => {
      const m = tire.clone();
      m.position.set(s * 0.955, 0.442, z);
      group.add(m);
      return m;
    }),
  );
  const plate = new T.Mesh(
    new T.PlaneGeometry(0.92, 0.245),
    new T.MeshBasicMaterial({
      map: canvasMap(256, 68, (g) => {
        g.fillStyle = "#101929";
        g.fillRect(0, 0, 256, 68);
        g.fillStyle = "#ffe488";
        g.textAlign = "center";
        g.font = "bold 51px Arial";
        g.fillText("PANDA " + number, 128, 53);
      }),
    }),
  );
  plate.position.set(0, 0.977, 2.047);
  group.add(plate);
  const badge = new T.MeshBasicMaterial({
    map: canvasMap(128, 128, (g) => {
      g.fillStyle = "#fff9d7";
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = "#162039";
      g.font = "900 90px Arial";
      g.textAlign = "center";
      g.fillText(String(number), 64, 96);
    }),
  });
  const fires = [-1, 1].map((s) => {
    const n = new T.Mesh(new T.PlaneGeometry(0.55, 0.55), badge);
    n.position.set(1.044 * s, 1, -0.14);
    n.rotation.y = (s * Math.PI) / 2;
    group.add(n);
    const glow = new T.Group();
    glow.position.set(s * 0.59, 0.51, 2.34);
    group.add(glow);
    for (const [radius, length, color] of [
      [0.245, 2.4, "#ff6909"],
      [0.19, 1.68, "#ffda43"],
      [0.14, 1.26, "#fffde0"],
    ] as const) {
      const m = new T.Mesh(
        new T.ConeGeometry(radius, length, 9),
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.87,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      m.rotation.x = Math.PI / 2;
      m.position.z = length / 2;
      glow.add(m);
    }
    return glow;
  });
  return { group, wheels, fires };
}
