import * as T from "three";
import { W, L, pads, goalWidth } from "./rules";
import { solid, teams, canvasMap } from "./model";
export function stadium(scene: T.Scene) {
  scene.background = new T.Color("#0c152c");
  scene.fog = new T.FogExp2("#6881a1", 0.0068);
  scene.add(
    new T.DirectionalLight("#b3dfff", 1.25).translateY(20).translateZ(-15),
  );
  const turf = canvasMap(1024, 1536, (g) => {
    g.fillStyle = "#317a4a";
    g.fillRect(0, 0, 1024, 1536);
    for (let i = 0; i < 16; i += 2) {
      g.fillStyle = "#a4e86926";
      g.fillRect(0, i * 96, 1024, 96);
    }
    for (let i = 0; i < 140000; i++) {
      g.fillStyle = i % 2 ? "#102c203a" : "#dcfa9b3a";
      g.fillRect((i * 337.51) % 1024, (i * i * 0.49) % 1536, 1.6, 4);
    }
    g.strokeStyle = "#f6ffe1";
    g.lineWidth = 5;
    g.strokeRect(28, 28, 968, 1480);
    g.beginPath();
    g.moveTo(28, 768);
    g.lineTo(996, 768);
    g.stroke();
    function circle(x: number, y: number, r: number) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.stroke();
    }
    circle(512, 768, 170);
    circle(512, 768, 6);
    for (const s of [-1, 1]) {
      const z = s === 1 ? 28 : 1508;
      g.strokeRect(210, z, 604, s * 229);
      g.strokeRect(320, z, 384, s * 109);
      circle(512, z + s * 164, 6);
      g.strokeStyle = s === 1 ? "#4ab2fd" : "#fd5949";
      g.lineWidth = 16;
      g.beginPath();
      g.moveTo(365, z);
      g.lineTo(659, z);
      g.stroke();
      g.lineWidth = 5;
      g.strokeStyle = "#f6ffe1";
    }
  });
  turf.anisotropy = 4;
  const field = new T.Mesh(
    new T.PlaneGeometry(2 * W, 2 * L),
    new T.MeshBasicMaterial({ map: turf }),
  );
  field.rotation.x = -Math.PI / 2;
  scene.add(field);
  const grandstand = canvasMap(4096, 1024, (g) => {
    g.fillStyle = "#101a30";
    g.fillRect(0, 0, 4096, 1024);
    for (let tier = 0; tier < 3; tier++) {
      const base = 302 + tier * 238;
      for (let i = 0; i < 4096; i += 256) {
        g.fillStyle = "#263650";
        g.fillRect(i, base, 245, 180);
        for (let j = 0; j < 320; j++) {
          const x = i + ((j * 103.734) % 239),
            y = base + 8 + ((j * j * 1.65) % 163);
          g.fillStyle = [
            "#ba5545",
            "#549dc1",
            "#f3c975",
            "#aab1cc",
            "#4a6cb3",
            "#727894",
            "#cd5956",
          ][j % 7];
          g.fillRect(x, y, 6, 9);
          g.fillStyle = "#efd3a995";
          g.fillRect(x + 1, y - 4, 4, 4);
        }
        g.fillStyle = (i / 256 + tier) % 2 ? "#2059a9" : "#972e44";
        g.fillRect(i, base + 184, 256, 37);
        g.fillStyle = "#c5edff";
        g.fillRect(i, base + 184, 256, 3);
        g.font = "italic 900 21px Arial";
        g.fillText("★   PANDA   ARCADE", i + 20, base + 212);
      }
    }
    for (let i = 0; i < 4096; i += 128) {
      g.fillStyle = "#31415d";
      g.fillRect(i, 0, 6, 286);
      if (i % 512) continue;
      const glow = g.createRadialGradient(i + 110, 204, 12, i + 110, 204, 218);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.4, "#a9deff66");
      glow.addColorStop(1, "#85cbff00");
      g.fillStyle = glow;
      g.fillRect(i - 108, 0, 436, 432);
      for (let j = 0; j < 30; j++) {
        g.fillStyle = "white";
        g.beginPath();
        g.arc(
          i + 14 + (j % 10) * 21,
          177 + Math.floor(j / 10) * 24,
          8,
          0,
          6.29,
        );
        g.fill();
      }
    }
  });
  const seats = new T.Mesh(
    new T.CylinderGeometry(61, 40, 28, 72, 1, true),
    new T.MeshBasicMaterial({ map: grandstand, side: T.BackSide }),
  );
  seats.position.y = 13;
  scene.add(seats);
  const rails = solid(),
    { box } = rails;
  const roof = new T.Mesh(
    new T.RingGeometry(28, 62, 80),
    new T.MeshBasicMaterial({ color: "#1e2a43", side: T.DoubleSide }),
  );
  roof.rotation.x = Math.PI / 2;
  roof.position.y = 26;
  scene.add(roof);
  const glow = canvasMap(128, 128, (g) => {
    const ramp = g.createRadialGradient(64, 64, 1, 64, 64, 64);
    ramp.addColorStop(0, "#fff");
    ramp.addColorStop(0.2, "#bbddff9a");
    ramp.addColorStop(1, "#8ccfff00");
    g.fillStyle = ramp;
    g.fillRect(0, 0, 128, 128);
  });
  for (let j = 0; j < 14; j++) {
    const a = (j * Math.PI) / 7,
      x = 45 * Math.sin(a),
      z = 45 * Math.cos(a);
    box("#192132", x, 16, z, 9.5, 2.9, 0.6, 0, a);
    const shine = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shine.position.set(x * 0.955, 16, z * 0.955);
    shine.scale.set(19, 13, 1);
    scene.add(shine);
    for (let k = 0; k < 24; k++) {
      const dx = ((k % 8) - 3.5) * 1.12;
      box(
        "#fff",
        x * 0.983 + dx * Math.cos(a),
        15.11 + Math.floor(k / 8) * 0.88,
        z * 0.983 - dx * Math.sin(a),
        0.91,
        0.69,
        0.18,
        0,
        a,
      );
    }
  }
  for (const r of [28, 34, 42, 52]) {
    const band = new T.Mesh(
      new T.TorusGeometry(r, 0.38, 5, 80),
      new T.MeshStandardMaterial({ color: "#455975" }),
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 25.45;
    scene.add(band);
  }
  const wire = canvasMap(256, 256, (g) => {
    g.lineWidth = 2;
    g.strokeStyle = "#9fd5ff63";
    for (let j = -1; j <= 3; j++)
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k * Math.PI) / 3;
          g.lineTo(
            i * 64 + 42.67 * Math.cos(a),
            j * 128 + (i % 2) * 64 + 73.9 * Math.sin(a),
          );
        }
        g.stroke();
      }
  });
  wire.wrapS = wire.wrapT = T.RepeatWrapping;
  wire.repeat.set(7, 2);
  const fence = new T.MeshBasicMaterial({
    map: wire,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  for (const s of [-1, 1]) {
    const netSide = new T.Mesh(new T.PlaneGeometry(68, 12), fence);
    netSide.rotation.y = Math.PI / 2;
    netSide.position.set(W * s, 7, 0);
    scene.add(netSide);
  }
  const net = canvasMap(128, 128, (g) => {
    g.strokeStyle = "#e6f4ff99";
    g.lineWidth = 5;
    g.strokeRect(0, 0, 128, 128);
  });
  net.wrapS = net.wrapT = T.RepeatWrapping;
  net.repeat.set(23, 11);
  for (const side of [-1, 1]) {
    const c = teams[side === 1 ? 0 : 1];
    const z = L * side;
    box("#10182b", side * W, 0.64, 0, 0.23, 1.28, L * 2);
    for (const s of [-1, 1]) {
      box(
        "#132442",
        (s * (W + goalWidth)) / 2,
        0.64,
        z,
        W - goalWidth,
        1.28,
        0.29,
      );
      box(c, (s * (W + goalWidth)) / 2, 1.28, z, W - goalWidth, 0.13, 0.36);
      box(c, side * W, 1.28, (s * L) / 2, 0.34, 0.13, L);
      box(c, s * goalWidth, 3.1, z, 0.48, 6.2, 0.54);
      box("#ffffff", s * goalWidth, 3.1, z - side * 0.28, 0.15, 6.2, 0.1);
      box(c, s * goalWidth, 6.2, z + side * 1.55, 0.33, 0.33, 3.1);
      for (let k = 0; k < 7; k++)
        box("#7e9ebd", side * W, 4, s * (k * 5 + 3), 0.1, 8, 0.1);
    }
    box(c, 0, 6.2, z, goalWidth * 2 + 0.4, 0.48, 0.54);
    box("#fff", 0, 6.2, z - side * 0.28, 13, 0.15, 0.12);
    box(c, 0, 6.2, z + side * 3.1, 13, 0.28, 0.28);
    const back = new T.Mesh(
      new T.PlaneGeometry(13, 6.2),
      new T.MeshBasicMaterial({
        map: net,
        transparent: true,
        side: T.DoubleSide,
      }),
    );
    back.position.set(0, 3.1, z + side * 3.1);
    scene.add(back);
    const banner = new T.Mesh(
      new T.PlaneGeometry(13, 2.35),
      new T.MeshBasicMaterial({
        map: canvasMap(768, 128, (g) => {
          g.fillStyle = c;
          g.fillRect(0, 0, 768, 128);
          g.fillStyle = "white";
          g.textAlign = "center";
          g.font = "italic 1000 82px Arial";
          g.fillText(side === 1 ? "RED  GOAL" : "BLUE  GOAL", 384, 95);
        }),
      }),
    );
    banner.position.set(0, 8, z + side * 3);
    if (side > 0) banner.rotation.y = Math.PI;
    scene.add(banner);
  }
  scene.add(rails.build());
  return pads.map((p) => {
    const base = new T.Mesh(
      new T.CylinderGeometry(1.45, 1.6, 0.09, 24),
      new T.MeshStandardMaterial({ color: "#313443" }),
    );
    base.position.set(p.x, 0.04, p.z);
    scene.add(base);
    const ring = new T.Mesh(
      new T.TorusGeometry(1.22, 0.105, 7, 30),
      new T.MeshBasicMaterial({ color: "#ffdf5f" }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, 0.16, p.z);
    scene.add(ring);
    const crystal = new T.Mesh(
      new T.OctahedronGeometry(0.56),
      new T.MeshBasicMaterial({ color: "#ffb61c" }),
    );
    crystal.position.set(p.x, 0.94, p.z);
    scene.add(crystal);
    return { ring, crystal };
  });
}
