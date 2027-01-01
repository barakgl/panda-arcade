import * as T from "three";
import { print, ratFace, princessFace } from "./prints.mjs";
import { ground } from "./rules.mjs";
import { car } from "../motors/model";
const { sin, cos, PI, max, min } = Math;
export function cast(ctx, kit) {
  const { scene } = ctx,
    { outline, toon, grain } = kit;
  function joint(parent, x = 0, y = 0, z = 0) {
    const p = new T.Group();
    p.position.set(x, y, z);
    parent.add(p);
    return p;
  }
  const mats = new Map();
  function paint(c) {
    if (typeof c !== "string") return c;
    if (!mats.has(c)) mats.set(c, toon({ color: c, map: grain }));
    return mats.get(c);
  }
  function mesh(parent, geo, c, x, y, z, edge = true) {
    const m = new T.Mesh(geo, paint(c));
    m.position.set(x, y, z);
    parent.add(m);
    if (edge) outline(m);
    return m;
  }
  const globe = new T.SphereGeometry(0.5, 20, 12);
  function oval(p, c, x, y, z, w, h, d, line = true) {
    const m = mesh(p, globe, c, x, y, z, line);
    m.scale.set(w, h, d);
    return m;
  }
  // Wrap the portrait around a curved visor. The volumetric skull completes the silhouette.
  function face(parent, draw, w, h, depth) {
    const geo = new T.SphereGeometry(1, 36, 22, 0, PI);
    const uv = geo.attributes.uv,
      pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, 0.5 + pos.getX(i) * 0.5, 0.5 + pos.getY(i) * 0.5);
    const map = print(draw);
    const m = mesh(
      parent,
      geo,
      toon({ map, emissiveMap: map, emissive: 0x756576 }),
      0,
      0,
      0,
      false,
    );
    m.scale.set(w * 0.5, h * 0.5, depth);
  }
  const gold = "#ffbc38",
    black = "#25192c",
    rose = "#ff8798",
    cream = "#fff0cf";
  const rat = joint(scene),
    torso = joint(rat),
    head = joint(torso, 0, 2.57, 0),
    ears = [],
    hands = [];
  const hot = new T.MeshBasicMaterial({ color: "#ff5934" });
  const coat = paint("#59337f");
  const cape = mesh(
    torso,
    new T.PlaneGeometry(1, 1, 10, 8),
    toon({ color: "#bf1645", map: grain, side: T.DoubleSide }),
    0,
    1.9,
    -0.57,
    false,
  );
  cape.frustumCulled = false;
  const hem = cape.geometry.attributes.position;
  const tail = mesh(
    torso,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        [
          [0.4, 0.4, -0.3],
          [1.5, 0.55, -0.7],
          [2.1, 1.52, -0.7],
          [1.7, 1.85, -0.8],
          [1.48, 1.4, -0.8],
        ].map((a) => new T.Vector3(...a)),
      ),
      22,
      0.102,
      7,
    ),
    rose,
    0,
    0,
    0,
  );
  oval(torso, coat, 0, 1.19, 0, 2.1, 2.1, 1.65);
  oval(torso, cream, 0, 1.1, 0.48, 1.52, 1.49, 0.88);
  oval(torso, gold, 0, 1.74, 0, 2.45, 0.4, 1.84);
  oval(torso, "#ff2351", 0, 1.62, 0.91, 0.44, 0.5, 0.29);
  oval(head, "#817297", 0, 0, -0.025, 2.63, 2.18, 1.66);
  face(head, ratFace, 2.62, 2.17, 0.94);
  const eyes = [];
  for (const d of [-1, 1]) {
    const ear = joint(head, d * 0.92, 0.58, -0.15);
    oval(ear, "#9486aa", d * 0.22, 0.18, 0, 1.18, 1.28, 0.58);
    oval(ear, rose, d * 0.22, 0.17, 0.18, 0.9, 1, 0.37);
    oval(ear, "#b02f5e", d * 0.22, 0.11, 0.3, 0.59, 0.62, 0.2, false);
    if (d === 1)
      mesh(
        ear,
        new T.TorusGeometry(0.17, 0.045, 7, 15),
        gold,
        0.64,
        -0.16,
        0.33,
        false,
      );
    ears.push(ear);
    eyes.push(
      oval(head, hot, d * 0.43, 0.12, 0.896, 0.105, 0.11, 0.075, false),
    );
    const hand = joint(torso, d * 0.88, 1.42, 0);
    oval(hand, coat, d * 0.16, -0.1, 0.29, 0.69, 0.78, 0.82);
    oval(hand, rose, d * 0.34, -0.22, 0.65, 0.65, 0.55, 0.51);
    hands.push(hand);
    oval(torso, black, d * 0.66, 0.27, 0.26, 1.02, 0.55, 1.22);
  }
  const cage = joint(scene, 13, 6.55, -1.7),
    gate = joint(cage);
  const steel = "#43385f",
    frost = "#8ceaff";
  mesh(cage, new T.CylinderGeometry(1.6, 1.4, 0.24, 12), steel, 0, 0, 0);
  mesh(gate, new T.CylinderGeometry(1.34, 1.63, 0.32, 12), steel, 0, 3.28, 0);
  mesh(gate, new T.CylinderGeometry(0.34, 1.43, 0.57, 12), frost, 0, 3.69, 0);
  const chain = joint(gate, 0, 4, 0);
  // Iron links share their geometry and material.
  const link = new T.TorusGeometry(0.19, 0.058, 6, 12);
  const links = new T.InstancedMesh(link, paint(steel), 32),
    o = new T.Object3D();
  for (let i = 0; i < 32; i++) {
    o.position.y = i * 0.37;
    o.scale.y = 1.55;
    o.rotation.y = i % 2 ? 1.13 : 0;
    o.updateMatrix();
    links.setMatrixAt(i, o.matrix);
  }
  chain.add(links);
  const bars = joint(gate);
  for (const d of [-1, 1]) {
    for (const i of [1, 2]) {
      const x = d * (i === 1 ? 0.97 : 1.44);
      mesh(
        bars,
        new T.CylinderGeometry(0.06, 0.075, 3.25, 8),
        i === 1 ? frost : steel,
        x,
        1.65,
        i === 1 ? 0.98 : 0.25,
      );
      for (const y of [0.35, 2.96])
        oval(bars, gold, x, y, i === 1 ? 0.98 : 0.25, 0.22, 0.2, 0.23, false);
    }
  }
  mesh(bars, new T.TorusGeometry(0.17, 0.05, 8, 12), gold, 0, 0.54, 1.44);
  oval(bars, gold, 0, 0.34, 1.45, 0.54, 0.46, 0.2);
  const lady = joint(cage, 0, 0.17, 0),
    body = joint(lady),
    crown = joint(body, 0, 2.54, 0);
  const gown = new T.LatheGeometry(
    [
      [0.01, 0],
      [0.82, 0.03],
      [0.86, 0.14],
      [0.63, 0.55],
      [0.32, 0.97],
      [0.43, 1.3],
      [0.1, 1.45],
    ].map(([x, y]) => new T.Vector2(x, y)),
    24,
  );
  mesh(body, gown, "#e62474", 0, 0, 0);
  mesh(
    body,
    new T.TorusGeometry(0.814, 0.065, 6, 24),
    gold,
    0,
    0.12,
    0,
    false,
  ).rotation.x = PI / 2;
  oval(body, gold, 0, 0.99, 0, 0.81, 0.11, 0.78, false);
  const hair = "#9c3828";
  oval(body, hair, 0, 1.91, -0.19, 1.54, 1.75, 1.11);
  const hairdo = joint(body, 0, 1.98, 0.19);
  face(hairdo, princessFace, 1.32, 1.33, 0.57);
  const arm = joint(body, 0.47, 1.29, 0.19);
  oval(arm, cream, 0.25, 0.16, 0, 0.6, 0.22, 0.28).rotation.z = 0.66;
  const wrist = joint(arm, 0.47, 0.31, 0.02);
  oval(wrist, "#ffbe8e", 0.08, 0.23, 0, 0.26, 0.54, 0.26);
  for (const d of [-1, 1]) {
    oval(body, hair, d * 0.58, 1.73, -0.04, 0.42, 1.26, 0.68);
    oval(body, "#ff6f94", d * 0.42, 1.37, 0.34, 0.47, 0.46, 0.45);
    oval(body, gold, d * 0.58, 1.67, 0.47, 0.15, 0.23, 0.18, false);
  }
  oval(body, cream, -0.49, 1.03, 0.27, 0.23, 0.65, 0.23);
  mesh(crown, new T.CylinderGeometry(0.51, 0.38, 0.23, 8), gold, 0, 0.05, 0);
  for (const d of [-1, 0, 1])
    mesh(
      crown,
      new T.ConeGeometry(0.19, 0.39, 6),
      gold,
      d * 0.34,
      0.29,
      0.18,
      false,
    );
  oval(crown, "#4ff5ff", 0, 0.14, 0.44, 0.17, 0.21, 0.13, false);
  const taxi = car(0, 1, "#f52f39");
  kit.dress(taxi.group);
  scene.add(taxi.group);
  taxi.group.scale.setScalar(0.82);
  taxi.group.rotation.y = -1.45;
  let swing = 0,
    velocity = 0,
    lastX = 13;
  return (s, f, t, dt, cx) => {
    const b = f.boss;
    cage.visible = !!b;
    taxi.group.visible = !!b?.car;
    let x = b?.x,
      y = 0,
      z = 0,
      k = 1.065;
    if (!b) {
      const ambush = s.ambush?.find(
        (a) => Math.abs(a - cx) < 20 && (t + a) % 4 < 2,
      );
      if (ambush === undefined) {
        rat.visible = false;
        return;
      }
      x = ambush + max(0, ((t + ambush) % 4) - 1.3) * 4;
      y = ground(s, ambush) + 3.55;
      z = -1;
      k = 0.69;
    } else {
      const rescue = f.win ? min(1, (4 - f.end) / 2.6) : 0;
      if (f.win) t += 4 - f.end;
      cage.position.set(
        s.princess.x + 0.31 * sin(t * 1.6),
        s.princess.y - rescue * 6.37,
        -1.65,
      );
      cage.rotation.z = 0.035 * sin(t * 1.6);
      gate.position.y = rescue * 11;
      arm.rotation.z = 0.5 + 0.36 * sin(t * 5);
      wrist.rotation.z = 0.55 * sin(t * 10);
      body.rotation.z = 0.057 * sin(t * 3);
      lady.position.y = 0.16 + 0.04 * sin(t * 5);
      if (b.car) {
        taxi.group.position.set(...b.car, 0.45);
        for (const w of taxi.wheels) w.rotation.x = -b.car[0] * 2;
      }
    }
    rat.visible = !f.win;
    const dizzy = b?.stun || b?.hurt,
      wind = b?.warn,
      angry = b?.phase === 3;
    rat.position.set(x, y, z);
    rat.scale.setScalar(k);
    const shift = sin(t * (angry ? 10 : 5));
    torso.scale.set(
      wind ? 1.16 : 1,
      wind ? 0.84 : dizzy ? 0.89 : 1 + shift * 0.024,
      1,
    );
    head.rotation.z = dizzy ? sin(t * 13) * 0.2 : shift * 0.061;
    head.position.y = 2.57 + (wind ? -0.16 : 0.06 * shift);
    coat.color.set(angry ? "#cb1742" : "#59337f");
    tail.rotation.z = 0.15 * shift;
    eyes.forEach((e) => {
      e.visible = !dizzy;
      e.scale.setScalar(angry ? 0.23 : wind ? 0.18 : 0.1);
    });
    ears.forEach((e, i) => {
      e.rotation.z =
        (i ? 1 : -1) * (wind ? -0.5 : dizzy ? -0.9 : 0.18 * sin(t * 5 + i));
    });
    hands.forEach(
      (h, i) => (h.rotation.z = (i ? 1 : -1) * (wind ? 1.64 : 0.24 * shift)),
    );
    // Damped cape lag with travelling folds, pinned at the shoulders.
    velocity += ((lastX - x) * 14 - 52 * swing - 8 * velocity) * dt;
    lastX = x;
    swing += velocity * dt;
    for (let j = 0; j < hem.count; j++) {
      const u = (j % 11) / 5 - 1,
        v = Math.floor(j / 11) / 8;
      hem.setXYZ(
        j,
        u * (1 + v * 0.89) + v * (swing + 0.14 * sin(t * 6 - v * 4)),
        -v * (1.56 + 0.18 * cos(u * 10 + t * 5)),
        v * (0.22 * sin(10 * u - t * 4) - 0.6),
      );
    }
    hem.needsUpdate = true;
    cape.geometry.computeVertexNormals();
  };
}
