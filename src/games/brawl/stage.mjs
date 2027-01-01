import * as T from "three";
import { platformPosition } from "./camera.mjs";
function paint(w, h, fn) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d"), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function poly(ctx, fill, ...coords) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < coords.length; i += 2)
    ctx.lineTo(coords[i], coords[i + 1]);
  ctx.closePath();
  ctx.fill();
}
function gradient(ctx, y1, y2, colors) {
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}
function disk(ctx, x, y, r, c) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = c;
  ctx.fill();
}
function seed(n) {
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
function panel(parent, map, w, h, x, y, z, opacity = 1) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// Paint the edge details once. Canvas textures keep the bulb count, ice
// facets and sign lettering independent of the number of WebGL draws.
function deck(main, showSign = true) {
  return paint(main ? 2048 : 512, main ? 256 : 160, (c, w, h) => {
    const rand = seed(49);
    const height = main ? 119 : 91;
    const dark = "#172b50";
    c.fillStyle = gradient(c, 0, height, [
      "#44263c",
      "#93442e",
      "#623040",
      "#221c3d",
    ]);
    c.fillRect(0, 3, w, height - 4);
    for (let i = 0; i < w; i += 112) {
      c.fillStyle = "#e58440";
      c.fillRect(i + 2, 7, 108, 6);
      c.fillStyle = "#481f31";
      c.fillRect(i, 2, 3, height);
      for (let j = 0; j < 16; j++) {
        c.fillStyle = j % 2 ? "#ffb34135" : "#0a133b40";
        c.fillRect(
          i + rand() * 65,
          rand() * (height - 15),
          25 + rand() * 30,
          2,
        );
      }
    }
    const band = main ? 66 : 48;
    c.fillStyle = dark;
    c.fillRect(0, band - 5, w, height - band + 6);
    c.fillStyle = gradient(c, band, height, ["#446384", "#243854", "#162847"]);
    c.fillRect(0, band, w, height - band - 7);
    for (let x = main ? 10 : 20; x < w; x += main ? 110 : 170) {
      const side = x < w / 2 ? 1 : -1;
      for (let k = 0; k < 2; k++) {
        c.save();
        c.translate(x + k * 31, band);
        c.scale(side, 1);
        const y = height - band - 7;
        poly(
          c,
          k ? "#ef613a" : "#ffce50",
          0,
          0,
          18,
          0,
          32,
          y * 0.5,
          18,
          y,
          0,
          y,
          14,
          y * 0.5,
        );
        c.restore();
      }
    }
    // Angular, transparent icicles clustering around each end.
    for (let x = 0; x < w;) {
      let a = 6 + rand() * 28,
        b = (h - height) * (0.1 + rand() * 0.9);
      if (main && Math.abs(x - w * 0.5) < w * 0.16) b *= 0.25;
      poly(
        c,
        "#4b9dd7",
        x,
        height - 1,
        x + a,
        height - 1,
        x + a * 0.35,
        height + b,
      );
      poly(
        c,
        "#bbf9ff",
        x,
        height - 2,
        x + a * 0.45,
        height - 2,
        x + a * 0.35,
        height + b,
      );
      poly(
        c,
        "#f1fdff",
        x,
        height - 1,
        x + a * 0.18,
        height - 1,
        x + a * 0.35,
        height + b * 0.71,
      );
      x += a + rand() * 28;
    }
    for (let x = 37; x < w; x += 87) {
      const y = main ? 34 : 26;
      const g = c.createRadialGradient(x, y, 0, x, y, 52);
      g.addColorStop(0, "#fffaab");
      g.addColorStop(0.23, "#ffb328be");
      g.addColorStop(1, "#ff771000");
      disk(c, x, y, 52, g);
      disk(c, x, y, 11, "#f88221");
      disk(c, x, y, 8, "#fff6a5");
      disk(c, x, y, 5, "#fff");
    }
    if (main && showSign) {
      c.translate(w / 2, 0);
      for (const [size, color] of [
        [273, "#0d2141"],
        [265, "#ffcf58"],
        [256, "#10335a"],
      ]) {
        const b = size - 256;
        poly(
          c,
          color,
          -size,
          15 - b,
          size,
          15 - b,
          size - 55,
          127 + b,
          0,
          143 + b,
          -size + 55,
          127 + b,
        );
      }
      c.fillStyle = "#fff";
      c.font = "900 68px system-ui, sans-serif";
      c.textAlign = "center";
      c.fillText("SUMMIT RIDGE", 0, 100, 397);
    }
  });
}
// Crevasses are vertex-coloured triangles, with no continuous noise shader.
function glacier(parent) {
  const pos = [],
    cols = [],
    rand = seed(817);
  function tri(a, b, c, shade) {
    for (const p of [a, b, c]) {
      pos.push(...p);
      const v = new T.Color(shade).multiplyScalar(
        0.43 + Math.max(0, 6 + p[1]) * 0.115,
      );
      cols.push(v.r, v.g, v.b);
    }
  }
  let left = [-8.25, -0.63, 1.16],
    bottom = [-8.25, -1.78, 1.3];
  for (let j = 1; j <= 29; j++) {
    const x = -8.25 + (j * 16.5) / 29,
      d = 2.25 + (1 - Math.abs(x) / 8.25) * 4 + rand();
    const right = [x, -0.63, 1.16],
      mid = [
        x - 0.32,
        -1.2 - rand() * Math.min(d * 0.36, 1.5),
        1.37 + rand() * 0.24,
      ],
      tip = [x, -d, 1.26];
    tri(left, bottom, mid, "#296695");
    tri(left, mid, right, j % 3 ? "#77c9ed" : "#329ed3");
    tri(right, mid, tip, j % 2 ? "#245485" : "#2c73af");
    tri(bottom, tip, mid, "#163966");
    tri(left, [left[0] + 0.12, -0.69, 1.24], mid, "#cdfaff");
    left = right;
    bottom = tip;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  parent.add(
    new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
}
function forest() {
  return paint(2048, 512, (c, w, h) => {
    const rand = seed(744);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < w; i += 10 + rand() * 14) {
        const floor =
          h - 130 + j * 67 + 90 * Math.cos((i / w) * 6.28 + Math.PI);
        const height = 55 + rand() * 118;
        for (let k = 0; k < 5; k++) {
          let y = floor - height * (1 - 0.16 * k),
            width = height * (0.082 + k * 0.045);
          poly(
            c,
            ["#92b4d0", "#4f83ad", "#26547a"][j],
            i,
            y,
            i - width,
            y + height * 0.49,
            i,
            y + height * 0.43,
            i + width,
            y + height * 0.49,
          );
          poly(
            c,
            ["#e0f4ff", "#bee5ff", "#92c4f1"][j],
            i,
            y,
            i - width * 0.82,
            y + height * 0.35,
            i + width * 0.06,
            y + height * 0.26,
            i + width * 0.72,
            y + height * 0.32,
          );
        }
        c.fillStyle = ["#b7dbed", "#75afdc", "#326fa0"][j];
        c.fillRect(i - 20, floor, 40, h);
      }
    }
  });
}
// Jagged boughs with a warm snow lip on the sunset-facing edge. Each
// stand gets one transparent quad, with no floating tree bases in frame.
function firs() {
  return paint(960, 896, (c, w, h) => {
    const rand = seed(111);
    for (let i = 0; i < 12; i++) {
      const x = (i % 6) * 172 + 51 + rand() * 52;
      const base = 777 + rand() * 105,
        top = 30 + rand() * 155 + (i > 5 ? 225 : 0);
      const size = (base - top) * 0.19;
      const trunk = i < 6 ? "#31527a" : "#112c4a";
      c.fillStyle = trunk;
      c.fillRect(x - 10, top + 44, 20, h - top);
      for (let k = 11; k >= 0; k--) {
        const width = size * (0.21 + k * 0.076);
        const y = top + (k * (base - top)) / 14;
        for (const side of [-1, 1]) {
          c.save();
          c.translate(x, y);
          c.scale(width * side, width * 0.72);
          const cold = i < 6 ? "#31668a" : "#165270";
          const edge = i < 6 ? "#91bfdf" : "#5996bb";
          poly(
            c,
            trunk,
            -0.1,
            -0.05,
            0.37,
            0.74,
            1,
            1.32,
            0.68,
            1.31,
            0.75,
            1.47,
            0.24,
            1.24,
            0.23,
            1.42,
            -0.1,
            1.11,
          );
          poly(
            c,
            cold,
            -0.1,
            0,
            0.24,
            0.49,
            0.91,
            1.3,
            0.37,
            1.08,
            0.4,
            1.28,
            -0.05,
            0.95,
          );
          poly(
            c,
            edge,
            0,
            -0.25,
            0.31,
            0.59,
            0.69,
            0.83,
            0.59,
            0.85,
            1.02,
            1.22,
            0.49,
            1.03,
            0.56,
            1.17,
            0,
            0.9,
          );
          poly(
            c,
            side < 0 ? "#eaf6ff" : "#b8dcf7",
            -0.02,
            -0.15,
            0.23,
            0.42,
            0.54,
            0.64,
            0.42,
            0.68,
            0.98,
            1.12,
            0.45,
            0.94,
            0.48,
            1.01,
            -0.02,
            0.76,
          );
          if (side < 0)
            poly(
              c,
              "#fff1d5",
              0,
              -0.17,
              0.24,
              0.43,
              0.54,
              0.64,
              0.42,
              0.68,
              0.92,
              1.08,
              0.32,
              0.73,
              0,
              0.4,
            );
          c.restore();
        }
      }
      poly(
        c,
        "#e9f8ff",
        x,
        top - 19,
        x - 28,
        top + 108,
        x,
        top + 81,
        x + 21,
        top + 93,
      );
    }
  });
}
function cabin() {
  return paint(384, 300, (c, w, h) => {
    const box = (x, y, a, b, r, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x, y, a, b, r);
      c.fill();
    };
    box(0, 14, w, 284, 42, "#16365a");
    box(
      6,
      19,
      w - 12,
      265,
      37,
      gradient(c, 37, 284, ["#fa7561", "#d93745", "#f95135", "#ad2442"]),
    );
    box(1, 4, 382, 37, 17, "#98cbee");
    box(3, 0, 378, 28, 14, "#fff6eb");
    for (let i = 15; i < 376; i += 180) {
      box(i, 51, 173, 152, 22, "#16304a");
      box(
        i + 7,
        58,
        159,
        134,
        19,
        gradient(c, 58, 192, ["#234378", "#65bada", "#ffd69b", "#485983"]),
      );
      poly(
        c,
        "#fff8db61",
        i + 50,
        58,
        i + 93,
        58,
        i + 33,
        190,
        i + 9,
        186,
        i + 9,
        151,
      );
      poly(c, "#fffeea91", i + 115, 58, i + 123, 58, i + 63, 190, i + 55, 190);
    }
    box(21, 228, 340, 14, 6, "#ffecd9");
    disk(c, 192, 235, 36, "#103456");
    disk(c, 192, 235, 30, "#fff");
    poly(c, "#294d79", 167, 246, 190, 212, 201, 231, 208, 223, 218, 246);
    for (const x of [34, 350]) disk(c, x, 256, 9, "#ffdb54");
  });
}
export function buildStage(
  scene,
  r,
  platforms,
  own,
  shadowParent = scene,
  count = 4,
) {
  const main = own(deck(true)),
    side = deck(false),
    plain = own(deck(true, false));
  let front;
  glacier(scene);
  platforms.slice(0, 5).forEach((p, i) => {
    const [x, y, w] = p;
    if (i === 0) front = panel(scene, main, 16.62, 2.08, 0, -1.31, 1.72);
    else {
      const [, cy, cz] = platformPosition(p, -1.8);
      panel(r.extra, side, w * 2, 1.29, x, cy - 0.89, cz + 0.93);
    }
  });
  const trees = panel(r.extra, forest(), 53, 13.25, 0, -5.7, -9, 0.86);
  const forestArt = firs();
  for (const side of [-1, 1]) {
    const p = panel(r.extra, forestArt, 13.4, 12.5, side * 14.86, -4.76, -5.1);
    p.renderOrder = -1;
  }
  trees.renderOrder = -2;
  const carArt = cabin();
  for (let i = 0; i < 3; i++)
    panel(r["car" + i], carArt, 2.44, 2, 0, 0.04, 0.89);
  const halo = paint(128, 128, (c) => {
    const light = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, "#30437fca");
    light.addColorStop(0.44, "#3a4e9589");
    light.addColorStop(1, "#28368400");
    disk(c, 64, 64, 64, light);
  });
  const shadow = Array.from({ length: count }, () =>
    panel(shadowParent, halo, 3.15, 0.41, 0, 0, 1.1),
  );
  return (g, cx, cy) => {
    front.material.map = g.mode === "menu" ? plain : main;
    trees.position.x = cx * 0.49;
    trees.position.y = -5.7 + (cy - 2) * 0.51;
    for (const a of g.f) {
      const obj = shadow[a.i];
      let top = -100;
      for (const [x, y, w] of g.platforms)
        if (y <= a.y + 0.03 && Math.abs(a.x - x) < w + 0.12 && y > top) top = y;
      const gap = a.y - top;
      obj.visible = !!a.stocks && !a.out && gap < 4.6;
      if (!obj.visible) continue;
      obj.position.set(a.x + 0.1, top + 0.13, 1.13);
      obj.material.opacity = 0.86 - gap * 0.16;
      obj.scale.x = 1 + gap * 0.08;
    }
  };
}
