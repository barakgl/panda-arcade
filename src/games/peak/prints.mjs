// Small hand-painted textures generated once on entry. No network fetches or per-frame uploads.
import { canvasMap } from "../motors/model";
const ink = "#25152e",
  gold = "#ffbf39",
  cream = "#fff2c7";
export function print(draw, w = 512, h = w) {
  return canvasMap(w, h, (g) => {
    g.lineCap = g.lineJoin = "round";
    const fill = (shape, c, stroke, width = 6) => {
      if (c) {
        g.fillStyle = c;
        g.fill(shape);
      }
      if (stroke) {
        g.lineWidth = width;
        g.strokeStyle = stroke;
        g.stroke(shape);
      }
    };
    const path = (d, ...args) => fill(new Path2D(d), ...args);
    const oval = (x, y, a, b, ...args) => {
      const p = new Path2D();
      p.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
      fill(p, ...args);
    };
    const grad = (a, b, ...colors) => {
      const s = g.createLinearGradient(0, a, 0, b);
      colors.forEach((c, i) => s.addColorStop(i / (colors.length - 1), c));
      return s;
    };
    const mirror = (fn) => {
      for (const d of [1, -1]) {
        g.save();
        if (d < 0) {
          g.translate(w, 0);
          g.scale(-1, 1);
        }
        fn();
        g.restore();
      }
    };
    const rect = (x, y, a, b, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, a, b);
    };
    draw({ g, path, oval, mirror, grad, rect });
  });
}
export function ratFace({ g, oval, mirror, path, grad, rect }) {
  rect(0, 0, 512, 512, grad(0, 510, "#beb3d9", "#80799f", "#423353"));
  path(
    "M38 272 Q48 67 253 22 L224 65 L304 33 L279 64 Q402 69 472 252 Q393 202 337 310 L171 310 Q103 215 38 272",
    "#a199bf",
  );
  path(
    "M42 285 Q142 342 186 280 L326 280 Q402 345 470 285 Q437 474 256 484 Q85 466 42 285",
    grad(245, 474, "#fff9e2", "#edba8b"),
    ink,
    5,
  );
  path("M153 369Q261 410 371 345Q271 492 153 369", ink, ink);
  path("M216 418Q271 388 308 413Q275 440 216 418", "#ff5362");
  mirror(() => {
    path("M59 147Q187 117 229 243 Q238 300 136 279 Q76 263 59 147", ink);
    path("M90 163Q177 168 213 245 Q111 293 90 163", "#fff2ba");
    oval(173, 228, 27, 33, "#ce163b", ink);
    oval(182, 232, 11, 23, ink);
    oval(165, 214, 7, 9, "white");
    path("M49 102Q129 80 224 189L231 224Q117 133 49 139L75 124Z", ink);
    path("M95 117Q136 111 187 158", null, "#775375", 6);
    path("M255 371L255 419L227 413L216 370Z", "white", ink, 4);
    oval(199, 337, 62, 39, cream);
    path("M256 344 Q214 402 140 350", null, ink, 7);
    for (let i = 0; i < 3; i++) {
      oval(173 + (i % 2) * 16, 310 + i * 15, 4, 4, "#885760");
      path("M143 " + (311 + i * 15) + "L34 " + (277 + i * 49), null, ink, 5);
    }
  });
  path(
    "M198 299C180 243 332 243 314 299Q256 381 198 299",
    grad(257, 344, "#ff9c8d", "#df1f55", "#690d32"),
    ink,
    8,
  );
  oval(234, 277, 14, 7, "white");
}
export function princessFace({ rect, path, oval, mirror, grad }) {
  rect(0, 0, 512, 512, grad(20, 490, "#a24929", "#ffaf77", "#ffdab2"));
  mirror(() => {
    oval(151, 278, 46, 61, ink);
    oval(151, 294, 35, 42, "#54237d");
    oval(151, 277, 25, 35, "#21162a");
    oval(133, 251, 16, 19, "white");
    oval(168, 289, 9, 9, "white");
    oval(104, 345, 41, 15, "#ff8b76");
    path(
      "M72 219 Q91 255 114 246Q151 199 191 259Q144 230 108 280Q78 267 72 219",
      ink,
    );
    path("M112 202Q145 173 188 198", null, "#86341d", 11);
  });
  path("M200 362Q258 380 313 362Q256 453 200 362", "#cf3248", ink, 6);
  path("M218 384Q257 367 293 384Q256 418 218 384", "#ff8770");
  path(
    "M0 0H512V298Q380 186 344 91Q172 217 34 151L0 309Z",
    grad(0, 229, "#ffb235", "#b54420", "#68182e"),
    "#591c32",
  );
  path("M55 127Q211 164 323 53Q201 203 55 127", "#ffcb6c");
}
export function lodge({ g, path, rect, grad, oval, mirror }) {
  // Cutout silhouette, cedar siding, hand-laid slate, carved doors and leaded windows.
  const roof = (x, y, w, h) => {
    const r = new Path2D(
      "M" +
        (x - w) +
        " " +
        (y + h) +
        "Q" +
        x +
        " " +
        (y + h * 0.52) +
        " " +
        x +
        " " +
        y +
        "Q" +
        x +
        " " +
        (y + h * 0.52) +
        " " +
        (x + w) +
        " " +
        (y + h) +
        "Z",
    );
    g.fillStyle = grad(y, y + h, "#7b2750", "#de5851", "#411c3b");
    g.fill(r);
    g.save();
    g.clip(r);
    for (let j = y; j < y + h; j += 14)
      for (let i = x - w; i < x + w; i += 25) {
        oval(i + (j % 2) * 9, j, 14, 9, "#88304a", "#441833", 3);
        rect(i - 10, j, 15, 2, "#f89b77");
      }
    g.restore();
    g.strokeStyle = ink;
    g.lineWidth = 9;
    g.stroke(r);
    for (const d of [-1, 1])
      path(
        "M" +
          (x + d * w) +
          " " +
          (y + h - 5) +
          " Q" +
          x +
          " " +
          (y + h * 0.5) +
          " " +
          x +
          " " +
          y,
        null,
        "#ffe9d8",
        14,
      );
    oval(x, y, 10, 14, gold, ink, 3);
  };
  const window = (x, y, k) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.shadowColor = "#ff881f";
    g.shadowBlur = 24;
    path(
      "M-23 36V-23Q0 -66 23 -23V36Z",
      grad(-42, 36, "#fffabd", "#ffab32", "#fa5424"),
      "#421b33",
      7,
    );
    g.shadowBlur = 0;
    rect(-2, -35, 4, 70, "#8b3825");
    rect(-23, -8, 46, 4, "#8b3825");
    rect(-23, 14, 46, 4, "#8b3825");
    rect(-29, 34, 58, 7, "#461939");
    rect(-29, 31, 58, 5, "#ffe9cc");
    g.restore();
  };
  function timber(x, y, w, h) {
    rect(x, y, w, h, grad(y, y + h, "#46213e", "#b15d40", "#452035"));
    for (let j = y; j < y + h; j += 14) {
      rect(x, j, w, 2, "#461e2b");
      rect(x, j + 2, w, 1, "#d58446");
      for (let i = 0; i < 4; i++)
        rect(x + ((j * 13 + i * 43) % (w - 28)), j + 6, 23, 1, "#562133");
    }
    for (const a of [x, x + w - 13]) rect(a, y, 13, h, ink);
  }
  timber(129, 330, 766, 240);
  timber(290, 239, 444, 145);
  mirror(() => {
    timber(60, 215, 155, 360);
    for (const y of [287, 430]) window(139, y, 1.18);
    for (const y of [214, 360, 490]) {
      rect(41, y, 192, 19, ink);
      rect(41, y - 6, 192, 11, "#ffede5");
    }
    roof(137, 38, 130, 172);
    roof(137, 13, 71, 128);
    for (const x of [272, 365]) window(x, 432, 0.96);
  });
  roof(512, 92, 295, 165);
  roof(512, 60, 208, 122);
  for (const x of [366, 441, 512, 583, 658]) window(x, 295, 0.78);
  path("M226 372L512 282L798 372", null, ink, 21);
  path("M226 366L512 276L798 366", null, "#fff3de", 13);
  path("M435 554V419Q512 325 589 419V554Z", "#371732", gold, 9);
  window(512, 464, 1.66);
  for (let i = 0; i < 40; i++)
    oval(
      24 + i * 25,
      340 + Math.sin(i * 0.48) * 14,
      4,
      5,
      i % 3 ? gold : "#fffadc",
    );
}
export function pineArt({ g, path, grad, rect }) {
  rect(246, 289, 19, 223, "#3c2847");
  for (let i = 4; i >= 0; i--) {
    const y = i * 66 + 9,
      w = 65 + i * 36;
    g.save();
    g.translate(256, y);
    g.scale(w / 176, 0.95);
    path(
      "M0 0Q-55 91 -176 148L-108 151L-166 190L-70 166L-101 201L0 166L116 201L86 171L167 182L116 147L187 151Q57 93 0 0",
      grad(0, 189, "#206176", "#115365", "#102944"),
    );
    path(
      "M0 0Q-59 82 -166 145Q-115 162 -44 123L-68 151L18 116Q97 156 160 134Q66 94 0 0",
      grad(35, 135, "#fff5dc", "#cbe5f8", "#779ccf"),
    );
    path("M0 0Q-17 69 -140 131Q-66 120 0 85L40 92Z", "#fff7ef");
    g.restore();
  }
}

export function cliff({ g, rect, path, oval, grad }) {
  // Three overlapping strata ending in fractured glacier teeth.
  rect(0, 0, 512, 335, grad(0, 333, "#aacfef", "#486fae", "#212456"));
  for (let i = -1; i < 10; i++) {
    g.save();
    g.translate(i * 58, 0);
    const base = 298 + Math.floor(57 * Math.cos(i * 2.9));
    path(
      "M0 86 L58 60 V" +
        (base - 23) +
        " L42 " +
        (base + 90) +
        " L0 " +
        base +
        "Z",
      i % 2 ? "#34578e" : "#456faa",
      "#2b3665",
      3,
    );
    path(
      "M0 121 L27 95 L42 " + (base + 90) + " L0 " + base + "Z",
      grad(100, base, "#72aff0", "#192657"),
    );
    path("M34 94L58 126L42 " + (base + 90) + "Z", "#25305f");
    path("M7 201L22 212L7 285Z", "#5292cd");
    g.restore();
  }
  for (let i = 0; i < 13; i++) {
    g.save();
    g.translate(i * 42, 0);
    const tip = 105 + Math.floor(56 * (1 + Math.sin(i * 7.9)));
    path(
      "M0 0 H45 L42 60 L16 " + tip + " L1 74Z",
      grad(22, tip, "#467abc", "#85e7fb", "#456cce"),
      "#31428a",
      3,
    );
    path("M3 27L14 47L16 " + tip + " L6 74Z", "#c1faff");
    path("M32 32L43 54L16 " + tip + "Z", "#6a86d5");
    oval(20, 24, 37, 20 + 7 * Math.sin(i), "#ebfbff");
    g.restore();
  }
  rect(0, 0, 512, 28, "#ebfbff");
  for (let i = 0; i < 54; i++)
    oval((i * 53) % 512, (i * 37) % 30, 2 + (i % 6), 2, "#bdd5ee");
}
export function cableCar({ g, path, rect, oval, grad }) {
  path("M219 13H299V47H273V98H239V47H219Z", "#192541");
  path(
    "M69 119Q250 74 440 119Q503 181 480 392Q477 468 382 476H124Q42 461 34 392Q10 162 69 119",
    grad(118, 462, "#fa8977", "#ee3142", "#95142f"),
    "#151630",
    14,
  );
  path(
    "M44 169L467 169Q489 279 471 341H38Q22 242 44 169",
    grad(175, 326, "#72c8ee", "#226b9d", "#203357"),
    "#1e2043",
    12,
  );
  for (const x of [88, 238, 379]) {
    path("M" + x + " 175l54 0 -70 130h-20Z", "#cefff95c");
    rect(x, 166, 11, 181, "#242341");
  }
  rect(35, 335, 439, 14, "#f7dd81");
  rect(190, 374, 130, 64, "#ffca35");
  for (const x of [87, 430]) oval(x, 392, 21, 18, "#fff6ad", "#701937");
  path("M52 128Q46 85 250 88Q466 85 451 126Z", "#fff7ef", "#283044", 8);
}
