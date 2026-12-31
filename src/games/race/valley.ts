import * as T from "three";
import { road, length, width, strips, crates } from "./rules";
import { canvasMap, solid } from "../motors/model";
export function valley(scene: T.Scene) {
  scene.background = new T.Color("#9bd9fb");
  scene.fog = new T.Fog("#c8e4e2", 37, 142);
  const ground = new T.Mesh(
    new T.PlaneGeometry(520, 520),
    new T.MeshLambertMaterial({ color: "#85ba4f" }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  scene.add(ground);
  const dirt = canvasMap(768, 768, (g) => {
    g.fillStyle = "#d29a5c";
    g.fillRect(0, 0, 768, 768);
    const grad = g.createLinearGradient(0, 0, 768, 0);
    for (const [n, c] of [
      [0, "#85512b"],
      [0.12, "#f3cc8d"],
      [0.3, "#dcab6c"],
      [0.47, "#ecc58a"],
      [0.7, "#d7a365"],
      [0.9, "#e7b473"],
      [1, "#8c5028"],
    ] as const)
      grad.addColorStop(n, c);
    g.fillStyle = grad;
    g.fillRect(0, 0, 768, 768);
    for (let i = 0; i < 27500; i++) {
      g.fillStyle = i % 3 ? "#74422335" : "#fff5b64f";
      g.fillRect(
        (i * 123.46) % 768,
        (i * i * 0.142) % 768,
        1 + (i % 5),
        1 + (i % 3),
      );
    }
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = "#79492820";
      g.lineWidth = 2 + (i % 3);
      g.beginPath();
      g.moveTo(55 + 58 * i, 0);
      g.bezierCurveTo(15 + i * 58, 310, 95 + i * 58, 560, 55 + i * 58, 768);
      g.stroke();
    }
  });
  dirt.wrapT = T.RepeatWrapping;
  dirt.anisotropy = 4;
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= 512; i++) {
    for (const side of [-1, 1]) {
      const p = road((length * i) / 512, side * width);
      points.push(p.x, 0, p.z);
      uv.push((1 + side) / 2, (32 * i) / 512);
    }
    const j = 2 * i;
    if (i) index.push(j - 2, j - 1, j, j - 1, j + 1, j);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const track = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map: dirt, side: T.DoubleSide }),
  );
  scene.add(track);
  const fixtures = solid(),
    { box, add } = fixtures;
  const batches = new Map<T.BufferGeometry, [T.Matrix4, T.Color][]>();
  const sphere = new T.DodecahedronGeometry(0.5),
    stick = new T.CylinderGeometry(0.5, 0.53, 1, 7),
    peak = new T.ConeGeometry(0.5, 1, 7);
  const obj = new T.Object3D();
  function plant(
    shape: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, x + z, tilt);
    obj.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push([obj.matrix.clone(), new T.Color(c)]);
  }
  for (let j = 0; j < 38; j++) {
    const a = (j * 6.283) / 38,
      r = 110 + 16 * Math.sin(5 * a);
    plant(
      peak,
      "#678f8c",
      Math.sin(a) * r,
      0,
      Math.cos(a) * r,
      40,
      55 + 38 * Math.sin(a * 7),
      42,
    );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 152; j++) {
      const s = (length * j) / 152;
      const p = road(s, side * 8.36),
        q = road(s, side * (12 + 2 * Math.sin(j * 9.6)));
      box("#7a452c", p.x, 0.45, p.z, 0.26, 1.32, 0.32, 0, p.yaw);
      box(
        j % 4 < 2 ? "#ed5636" : "#fff2cc",
        p.x,
        0.64,
        p.z,
        0.3,
        0.55,
        length / 152 + 0.18,
        0,
        p.yaw,
      );
      plant(
        sphere,
        j % 2 ? "#549336" : "#629c37",
        q.x,
        0.28,
        q.z,
        6,
        2 + (j % 4) * 0.53,
        5,
      );
      if (j % 6 === 2) {
        plant(stick, "#6c3a2b", q.x, 3, q.z, 0.98, 6, 0.98, 0.14);
        for (let k = 0; k < 7; k++)
          plant(
            sphere,
            j % 12 === 2
              ? k % 2
                ? "#ff9ab6"
                : "#ffcede"
              : k % 2
                ? "#44914a"
                : "#6daa3e",
            q.x + 2.1 * Math.cos(k),
            6.6 + Math.sin(2 * k),
            q.z + 2 * Math.sin(k),
            4.9,
            4.5,
            4.4,
          );
      } else {
        for (let k = 0; k < 3; k++) {
          const x = q.x + 1.35 * Math.sin(k * 5 + j),
            z = q.z + 1.4 * Math.cos(k + j),
            h = 6 + ((j * 7 + k * 5) % 9);
          plant(
            stick,
            k % 2 ? "#468f43" : "#749f37",
            x,
            h / 2,
            z,
            0.31,
            h,
            0.31,
          );
          for (let n = 1; n < h; n += 2)
            plant(stick, "#324f2a", x, n, z, 0.365, 0.115, 0.365);
          for (let n = 0; n < 3; n++)
            plant(
              sphere,
              n % 2 ? "#459833" : "#78b844",
              x,
              h - n * 1.55,
              z,
              3,
              0.55,
              1.25,
              n * 0.28 - 0.3,
            );
        }
      }
      if (j % 15 === 0) {
        const sign = road(s, side * 8.6);
        const turn = -Math.sign(Math.sin(road(s + 14).yaw - sign.yaw));
        box("#2c2632", sign.x, 1.83, sign.z, 1.8, 1.67, 0.22, 0, sign.yaw);
        for (const k of [-1, 1]) {
          const stripe = new T.BoxGeometry(1, 0.28, 0.32);
          stripe.rotateZ(-k * 0.58 * turn);
          add(stripe, "#ffcc25", sign.x, 1.83 + k * 0.27, sign.z, 0, sign.yaw);
        }
      }
    }
  }
  for (const [x, z] of [
    [-63, -83],
    [12, 0],
    [94, 51],
    [-32, 83],
  ]) {
    for (let k = 0; k < 4; k++) {
      const y = 3 + 5 * k,
        w = 13 - 1.9 * k;
      box("#bd3930", x, y, z, w, 5, w);
      box("#ffcc69", x, y + 1, z, w + 0.2, 1, w + 0.2);
      for (let j = -2; j <= 2; j++)
        for (const s of [-1, 1]) {
          box("#652425", x + (w * j) / 5, y, z + (s * w) / 2, 0.45, 5, 0.55);
          box("#652425", x + (s * w) / 2, y, z + (w * j) / 5, 0.55, 5, 0.45);
        }
      add(
        new T.CylinderGeometry(0.46 * w, w * 1.04, 2.8, 4),
        "#193e4c",
        x,
        y + 3,
        z,
        0,
        Math.PI / 4,
      );
      add(
        new T.CylinderGeometry(w * 1.04, w * 1.04, 0.24, 4),
        "#d39548",
        x,
        y + 1.65,
        z,
        0,
        Math.PI / 4,
      );
    }
    add(new T.ConeGeometry(1, 6, 8), "#ffbf44", x, 23, z);
  }
  for (const s of [0, 31, length * 0.33, length * 0.66]) {
    const p = road(s);
    for (const k of [-0.5, 0, 0.5]) {
      const arch = new T.Mesh(
        new T.TorusGeometry(8.6, 0.27, 8, 40, Math.PI),
        new T.MeshStandardMaterial({ color: k ? "#678e33" : "#a5b645" }),
      );
      arch.scale.y = 1.22;
      arch.position.set(
        p.x + Math.sin(p.yaw) * k,
        0.1,
        p.z + Math.cos(p.yaw) * k,
      );
      arch.rotation.y = p.yaw;
      scene.add(arch);
    }
    for (let i = 1; i < 12; i++) {
      const a = (i * Math.PI) / 12;
      const q = road(s, 8.6 * Math.cos(a));
      box(
        "#81512a",
        q.x,
        0.1 + 8.6 * 1.22 * Math.sin(a),
        q.z,
        0.72,
        0.72,
        1.82,
        0,
        p.yaw,
      );
    }
    for (const side of [-1, 1]) {
      const q = road(s, side * 7.3);
      plant(sphere, "#ec4329", q.x, 3.45, q.z, 1.34, 1.65, 1.34);
      plant(stick, "#ffc83f", q.x, 2.54, q.z, 0.19, 0.6, 0.19);
    }
  }
  const line = road(0);
  const checker = canvasMap(512, 64, (g) => {
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#182032" : "white";
        g.fillRect(32 * i, 32 * j, 32, 32);
      }
  });
  const start = new T.Mesh(
    new T.PlaneGeometry(16, 2),
    new T.MeshBasicMaterial({ map: checker }),
  );
  start.rotation.order = "YXZ";
  start.rotation.x = -Math.PI / 2;
  start.rotation.y = line.yaw;
  start.position.set(line.x, 0.025, line.z);
  scene.add(start);
  for (const pad of strips) {
    const p = road(pad.s, pad.lane);
    box("#08abbb", p.x, 0.01, p.z, 4, 0.05, 4, 0, p.yaw);
    for (let i = -1; i <= 1; i++)
      for (const s of [-1, 1]) {
        const q = road(pad.s + i, pad.lane + 0.77 * s);
        box("#fff866", q.x, 0.06, q.z, 1.87, 0.04, 0.24, 0, p.yaw - s * 0.45);
      }
  }
  scene.add(fixtures.build());
  for (const [mesh, list] of batches) {
    const batch = new T.InstancedMesh(
      mesh,
      new T.MeshLambertMaterial({ flatShading: true }),
      list.length,
    );
    list.forEach(([m, c], i) => {
      batch.setMatrixAt(i, m);
      batch.setColorAt(i, c);
    });
    scene.add(batch);
  }
  const map = canvasMap(128, 128, (g) => {
    const fill = g.createLinearGradient(0, 0, 128, 128);
    fill.addColorStop(0, "#4adeff");
    fill.addColorStop(0.5, "#a052ff");
    fill.addColorStop(1, "#ff86a7");
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#fff";
    g.lineWidth = 10;
    g.strokeRect(0, 0, 128, 128);
    g.font = "900 107px Arial";
    g.textAlign = "center";
    g.fillStyle = "#fff";
    g.fillText("?", 64, 102);
  });
  return crates.map((c) => {
    const p = road(c.s, c.lane);
    const m = new T.Mesh(
      new T.BoxGeometry(1.85, 1.85, 1.85),
      new T.MeshBasicMaterial({ map }),
    );
    m.position.set(p.x, 1.35, p.z);
    scene.add(m);
    return m;
  });
}
