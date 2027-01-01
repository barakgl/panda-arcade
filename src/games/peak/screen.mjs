import * as T from "three";
import { paintKit } from "./toon.mjs";
import { cast } from "./cast.mjs";
import { scoreboard, telegraph } from "./hud.mjs";
import { car, solid } from "../motors/model";
import { palette } from "../../types";
import * as audio from "../../audio.js";
import { controls } from "./controls.mjs";
import { scenery } from "./scenery.mjs";
import { style } from "./style.mjs";
import { stages, ground, clamp } from "./rules.mjs";
const { abs, min, max, sin, cos, PI } = Math;
const ink = "#111839",
  yellow = "#ffda5b";
function actor(ctx, assets, p, i, kit) {
  const man = assets.character(p),
    j = man.userData.joints,
    outfit = solid();
  const color = palette[p.scarf],
    ski = new T.Group();
  for (const side of [-1, 1]) {
    outfit.box(ink, 0.09 * side, 0.04, 0, 0.125, 0.087, 2.19);
    outfit.box(color, 0.09 * side, 0.087, 0, 0.13, 0.035, 2.2);
    outfit.box(color, 0.09 * side, 0.14, 1.13, 0.126, 0.08, 0.25, -0.54);
  }
  ski.add(outfit.build(), man);
  man.position.y = 0.12;
  const scarf = solid();
  scarf.box(color, 0, 0, -0.36, 0.15, 0.15, 0.94, -0.2);
  j.chest.add(scarf.build());
  j.chest.children.at(-1).position.y = 0.4;
  const panda = car(0, i + 1, color),
    rack = solid();
  for (const a of [-0.32, 1.36]) rack.box(ink, 0, 2.24, a, 2.13, 0.12, 0.14);
  for (const a of [-0.57, 0.57])
    rack.box(yellow, a, 2.37, 0.45, 0.18, 0.11, 3.9);
  panda.group.add(rack.build());
  panda.group.scale.setScalar(0.86);
  kit.dress(ski);
  kit.dress(panda.group);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: kit.glow,
      transparent: true,
      depthWrite: false,
      color: "#150f2e",
      opacity: 0.89,
    }),
  );
  shadow.rotation.x = -PI / 2;
  let lastV = 0,
    bounce = 0;
  ctx.scene.add(ski, panda.group, shadow);
  return (v, s, t, dt, f) => {
    const [x, y, dir, speed, vy] = v,
      driving = !!v[13] || s.id === "highway",
      floor = ground(s, x);
    const blink =
      !v[17] && v[12] > 0.05 && v[12] < 1.06 && t > 1.2 && sin(t * 29) > 0.7;
    ski.visible = !driving && !blink;
    panda.group.visible = driving && !blink;
    if (!v[21]) {
      ski.visible = panda.group.visible = shadow.visible = false;
      return;
    }
    const hole =
      f.boss?.tile >= 0 && f.boss.fracture <= 2.45
        ? s.boss.tiles[f.boss.tile]
        : null;
    const platforms = (s.decks || []).filter(
      ([a, b, w]) => abs(x - a) < w / 2 && y >= b - 0.08,
    );
    const under = max(floor, ...platforms.map((d) => d[1]));
    shadow.visible =
      platforms.length > 0 ||
      ![...s.gaps, ...(hole ? [hole] : [])].some(([a, b]) => x > a && x < b);
    shadow.scale.set(driving ? 5 : 2.8, 2, 1);
    shadow.position.set(x, under + 0.046, 0);
    if (lastV < -3 && vy === 0) bounce = -0.2;
    if (vy > 7 && lastV <= 0) bounce = 0.19;
    lastV = vy;
    bounce *= Math.exp(-dt * 10);
    for (const root of [ski, panda.group]) {
      const k = root === ski ? 1.13 : 0.86;
      root.scale.set(k * (1 - bounce * 0.55), k * (1 + bounce), k);
    }
    const tilt =
      abs(y - floor) < 0.17
        ? Math.atan(ground(s, x + 0.5) - ground(s, x - 0.5))
        : clamp(vy * 0.026, -0.37, 0.4) * dir;
    if (driving) {
      panda.group.position.set(x, y, 0);
      panda.group.rotation.set(0, -dir * 1.42, tilt, "ZXY");
      for (const w of panda.wheels) w.rotation.x = -x * dir * 2.35;
      for (const flame of panda.fires) flame.visible = !!v[10];
    } else {
      ski.position.set(x, y + 0.04, 0);
      ski.rotation.set(0, dir * 1.18, tilt, "ZXY");
      const tuck = vy !== 0 ? 0.72 : v[10] ? 0.9 : 0.4 + 0.05 * sin(t * 11);
      j.hips.position.y = 0.94 - 0.23 * tuck;
      j.chest.rotation.x = tuck * 0.83;
      j.head.rotation.set(-0.42 * tuck, -dir * 0.92, 0, "YXZ");
      j.head.children[0].scale.setScalar(1.58);
      for (const key of ["L", "R"]) {
        j["thigh" + key].rotation.x = -tuck * 1.03;
        j["shin" + key].rotation.x = tuck * 1.39;
        j["arm" + key].rotation.x = vy ? -0.6 : tuck + 0.32;
        j["arm" + key].rotation.z = (key === "L" ? 1 : -1) * (vy ? 0.98 : 0.3);
        j["fore" + key].rotation.x = -0.9;
      }
    }
  };
}
export class PeakScreen {
  constructor(ctx, assets, room, players, choice) {
    ctx.scene.fog = new T.Fog(0xb0c9e6, 39, 51);
    this.ctx = ctx;
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.players = players;
    this.me = players.findIndex((p) => p.id === room.me);
    this.campaign = choice === "peak-story";
    this.phase = "LOADING";
    this.root = document.createElement("div");
    this.root.id = "peak";
    this.root.innerHTML =
      "<style>" +
      style +
      '</style><canvas></canvas><div class="peakMove" aria-label="Move left or right"><i>◀</i><i>▶</i></div><button class="peakBoost">Dash</button><button class="peakJump">Jump</button>';
    document.body.append(this.root);
    this.boost = this.root.querySelector(".peakBoost");
    if (players.length === 1) {
      const exit = document.createElement("button");
      exit.className = "peakExit";
      exit.textContent = "Exit";
      exit.onclick = () => document.getElementById("leave").click();
      this.root.append(exit);
    }
    this.g = this.root.querySelector("canvas").getContext("2d");
    this.bg = document.createElement("div");
    this.bg.style.cssText =
      "position:absolute;inset:-12%;background:#8bcbef center / cover;pointer-events:none";
    ctx.renderer.domElement.before(this.bg);
    this.send = controls(
      this.root,
      ctx,
      room,
      () => this.phase === "PLAYING" && !this.state?.end,
    );
    const kit = paintKit(ctx, assets);
    this.score = scoreboard(this.root, this.campaign);
    this.cast = cast(ctx, kit);
    this.scenery = scenery(ctx, kit);
    this.pause = this.punch = 0;
    this.actors = players.map((p, i) => actor(ctx, assets, p, i, kit));
    this.sparkles = [];
    this.size = "";
  }
  hud(phase, seconds) {
    const changed = this.phase !== phase;
    this.phase = phase;
    this.seconds = seconds;
    if (changed) {
      this.root.dataset.phase = phase;
      this.send();
    }
  }
  burst(x, y, c, n = 12) {
    for (let j = 0; j < n; j++)
      this.sparkles.push({
        x,
        y,
        c,
        vx: cos(j * 2.4) * (3 + (j % 6)),
        vy: sin(j * 2.4) * 7 + 4,
        age: 0.68,
      });
  }
  receive(f) {
    const prev = this.state,
      stage = stages[f.stage],
      me = this.me,
      p = f.riders[me];
    this.state = f;
    this.root.dataset.meters = String(Math.floor(p[0]));
    this.root.dataset.hits = String(p[16]);
    if (prev?.stage !== f.stage) {
      this.ctx.scene.fog.color.set(
        f.stage === 1 ? 0x6894cb : f.stage === 3 ? 0xad8daf : 0xb9d6ee,
      );
      this.s = stage;
      this.bg.style.backgroundImage = "url(/brawl-" + stage.art + ".png)";
      this.cx = null;
      this.riders = f.riders.map((v) => v.slice());
      this.sparkles = [];
      this.root.dataset.stage = stage.id;
      return;
    }
    const old = prev.riders[me];
    if (f.ice !== prev.ice) this.burst(p[0] + 1, p[1] + 1, "#8cffff", 25);
    if (p[5] > old[5]) {
      this.burst(p[0], p[1] + 1, yellow);
      audio.tone(860, 0.12, "sine", 0.13, 1390);
    }
    if (p[12] > old[12]) {
      this.burst(p[0], p[1] + 1, "white");
      audio.bump(0.7);
    }
    if (p[4] > 6 && old[4] <= 0) audio.tone(320, 0.16, "triangle", 0.09, 710);
    if (p[10] > old[10]) {
      if (f.stage === 2 || p[13]) audio.horn(0.4);
      else audio.rush(0.14);
    }
    for (const [i, q] of f.riders.entries()) {
      const old = prev.riders[i];
      if (q[17] > old[17] || q[18] > old[18])
        this.burst(q[0], q[1] + 1, "#6effff", 18);
      if ((q[4] === 0 && old[4] < -3) || (q[4] > 9 && old[4] <= 0))
        this.burst(q[0], q[1], "white", 7);
    }
    if (f.boss?.warn && !prev.boss?.warn)
      audio.tone(190, 0.28, "triangle", 0.12, 115);
    if (f.boss?.open && !prev.boss?.open)
      audio.tone(640, 0.21, "sine", 0.16, 1220);
    if (f.boss && f.boss.impact !== prev.boss.impact) {
      this.punch = 0.39;
      this.pause = 4 / 60;
      this.burst(f.boss.x, 2.9, "#ff992a", 29);
      this.burst(f.boss.x, 2.6, "#fff3a1", 22);
      if (f.boss.kind === "ram") audio.horn(0.5);
      else audio.thud(0.92);
    } else if (
      f.broken !== prev.broken ||
      p[19] !== old[19] ||
      p[7] !== old[7]
    ) {
      this.punch = 0.17;
      this.burst(p[0] + 1, p[1] + 0.72, yellow, 20);
    }
    if (f.end && !prev.end && f.win) audio.cup();
  }
  draw(dt) {
    const f = this.state;
    if (!f) return;
    if (this.pause > 1e-8) {
      this.pause -= dt;
      return;
    }
    this.punch = max(0, this.punch - dt);
    const s = this.s,
      t = f.time,
      g = this.g,
      w = innerWidth,
      h = innerHeight,
      compact = w < 600,
      cam = this.ctx.camera;
    if (this.size !== w + "x" + h) {
      this.size = w + "x" + h;
      const r = min(1.75, devicePixelRatio);
      g.canvas.width = w * r;
      g.canvas.height = h * r;
      g.setTransform(r, 0, 0, r, 0, 0);
    }
    g.clearRect(0, 0, w, h);
    this.riders.forEach((v, i) => {
      const next = f.riders[i],
        a =
          abs(next[0] - v[0]) > 4 || abs(next[1] - v[1]) > 4
            ? 1
            : 1 - Math.exp(-dt * 27);
      for (let j = 0; j < v.length; j++)
        v[j] = j < 2 ? v[j] + (next[j] - v[j]) * a : next[j];
    });
    const p = this.riders[this.me],
      car = f.stage === 2 || !!p[13],
      boss = f.boss;
    const hit = this.reducedMotion ? 0 : this.punch / 0.39;
    const halfH =
        (1 - hit * 0.052) *
        max(
          boss ? 9.55 : car ? 8.3 : 6.9,
          ((boss ? 10.8 : car ? 10 : 8.5) * h) / w,
        ),
      halfW = (halfH * w) / h;
    const floor = ground(s, p[0]),
      target = boss
        ? clamp(p[0], min(13, halfW - 1), max(13, 27 - halfW))
        : clamp(p[0] + halfW * 0.29, halfW * 0.58, s.finish - halfW * 0.5);
    const top = boss ? 4.7 : floor + 2.05 + max(0, p[1] - floor - 2) * 0.58;
    const blend = this.cx === null ? 1 : 1 - Math.exp(-dt * 9);
    this.cx = (this.cx ?? 0) * (1 - blend) + target * blend;
    this.cy = (this.cy ?? 0) * (1 - blend) + top * blend;
    const cx = this.cx + hit * 0.23 * cos(153 * hit),
      cy = this.cy + hit * 0.17 * sin(124 * hit);
    cam.left = -halfW;
    cam.right = halfW;
    cam.top = halfH;
    cam.bottom = -halfH;
    cam.position.set(cx, cy + 4.5, 38);
    cam.lookAt(cx, cy, 0);
    cam.updateProjectionMatrix();
    this.bg.style.transform =
      "translate(" + cos(cx * 0.013) * 7 + "%," + cy * 0.14 + "%)";
    this.cast(s, f, t, dt, cx);
    this.scenery(s, f, p, cx, cy, min(halfW, 29), t);
    this.riders.forEach((v, i) => this.actors[i](v, s, t, dt, f));
    const u = w / (2 * halfW),
      X = (x) => w * 0.5 + (x - cx) * u,
      Y = (y) => h * 0.5 + (cy - y) * u * 0.993;
    const stamp = (
      str,
      x,
      y,
      fs = 14,
      col = "white",
      panel = ink + "e6",
      limit = w - 14,
    ) => {
      g.font = "900 " + fs + "px system-ui,sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      const width = min(limit, Math.ceil(g.measureText(str).width) + 18);
      if (panel) {
        g.beginPath();
        g.roundRect(
          x - width / 2,
          y - fs * 0.5 - 6,
          width,
          fs + 12,
          Math.min(9, fs * 0.6),
        );
        g.fillStyle = panel;
        g.fill();
      }
      g.fillStyle = col;
      g.fillText(str, x, y + 0.5, width - 12);
    };
    const now = performance.now() / 1000;
    g.fillStyle = "#ffffffb0";
    for (let j = 0; j < 65; j++) {
      const a = (j * 79 + sin(now + j) * 20 - cx * 5) % w,
        b = (j * 251 + now * (13 + (j % 19))) % h;
      g.fillRect(a < 0 ? a + w : a, b, 1 + (j % 3), 1 + (j % 3));
    }
    s.crates?.forEach((x, i) => {
      if (abs(x - cx) < halfW && !(p[7] & (1 << i)))
        stamp("?", X(x), Y(ground(s, x) + 0.72), u * 1.03, ink, null);
    });
    if (boss) {
      telegraph(s, boss, t, g, u, X, Y, stamp);
    } else {
      for (const [i, [a]] of (s.switches || []).entries()) {
        const d = s.decks.find((d) => d[0] === a);
        stamp(
          f.links[i] > t ? "OPEN" : "LINK",
          X(a),
          Y(d[1] - 0.45),
          10,
          ink,
          yellow,
        );
      }
      for (const [a, b] of s.gaps)
        if (abs(a - cx) < halfW && a > p[0] - 2) {
          const idx = s.bridges?.findIndex(([x]) => x === a) ?? -1;
          const age = t - f.crumble[idx];
          if (idx >= 0 && (!f.crumble[idx] || age > 4.6)) continue;
          stamp(
            idx >= 0 && age < 0.98 ? "!" : "▼",
            X((a + b) / 2),
            Y(ground(s, a) - 1.2),
            13,
            yellow,
          );
        }
    }
    this.riders.forEach(([a, b], i) => {
      if (!this.riders[i][21]) return;
      const x = X(a),
        y = Y(b + 2.87),
        local = i === this.me;
      if (local && this.riders.length === 1 && (boss || t > 5)) return;
      const label = local ? "YOU" : this.players[i].name.slice(0, 9);
      if (x < 0 || x > w) {
        const str = label + " " + Math.round(abs(a - p[0])) + "m";
        stamp(
          x < 0 ? "◀ " + str : str + " ▶",
          x < 0 ? 55 : w - 55,
          95 + i * 23,
          11,
          "white",
          ink + "d9",
          108,
        );
      } else
        stamp(
          label,
          x,
          Math.max(79, y),
          11,
          local ? ink : "white",
          local ? yellow : ink,
        );
    });
    if (f.end && f.win && this.sparkles.length < 100)
      this.burst(
        cx + sin(now * 11) * 6,
        cy + 3,
        [yellow, "#fb5073", "#52fff0", "white"][Math.floor(now * 10) % 4],
        16,
      );
    for (const a of this.sparkles) {
      a.age -= dt;
      if (a.age <= 0) continue;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vy -= dt * 21;
      g.fillStyle = a.c;
      g.save();
      g.translate(X(a.x), Y(a.y));
      g.rotate(a.age * 14 + a.vx);
      if (a.c === "white") {
        g.beginPath();
        g.arc(0, 0, a.age * 7, 0, 2 * PI);
        g.fill();
      } else g.fillRect(0, 0, a.age * 8, a.age * 17);
      g.restore();
    }
    this.sparkles = this.sparkles.filter((a) => a.age > 0);
    this.score(s, f, p);
    const waiting = this.phase !== "PLAYING" || f.wait;
    if (waiting || f.end) {
      const str = f.end
        ? f.win
          ? boss
            ? "Nurit is free!"
            : "Stage clear!"
          : "Time’s up"
        : f.wait || this.seconds || "Ready";
      const info = f.end
        ? f.win && this.campaign && !boss
          ? "Next · " + stages[f.stage + 1].name
          : p[5] + " points"
        : s.tip;
      stamp(String(str), w / 2, h * 0.34, clamp(h * 0.075, 24, 38), yellow);
      stamp(info, w / 2, h * 0.34 + 48, 16);
    } else if (p[14])
      stamp("Finished · Waiting for your friends", w / 2, h * 0.32, 17, yellow);
    const action = p[9] ? p[9].toFixed(1) + "s" : car ? "Horn" : "Dash";
    if (this.boost.textContent !== action) this.boost.textContent = action;
    this.boost.classList.toggle("cool", !!p[9]);
  }
  dispose() {
    this.bg.remove();
    this.root.remove();
  }
}
