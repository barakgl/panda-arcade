import * as T from "three";
import { portrait } from "../../assets";
import { tone } from "../../audio.js";
import { emblem } from "./heroes.mjs";
import { View } from "./view.mjs";
import { mountStick } from "./stick.mjs";
import { minimap } from "./mini.mjs";
import { padMarkup, padCSS } from "./pad.mjs";
import { style } from "./style.mjs";
import {
  LEFT,
  RIGHT,
  JUMP,
  SP,
  HIT,
  SKILL,
  ALT,
  SHIELD,
  DOWN,
  TOUCH,
} from "./rules.mjs";

const keys = {
  ArrowLeft: LEFT,
  KeyA: LEFT,
  ArrowRight: RIGHT,
  KeyD: RIGHT,
  ArrowUp: JUMP,
  KeyW: JUMP,
  ArrowDown: DOWN,
  KeyS: DOWN,
  KeyF: HIT,
  Space: HIT,
  KeyG: SP,
  KeyH: SHIELD,
  KeyR: SKILL,
  KeyE: ALT,
};
const sounds = {
  skill: [370, 0.2, "triangle", 0.2, 990],
  hit: [149, 0.12, "triangle", 0.3, 40],
  heavy: [124, 0.2, "sawtooth", 0.16, 27],
  block: [720, 0.11, "sine", 0.2, 220],
  jump: [260, 0.12, "sine", 0.1, 490],
  throw: [490, 0.14, "triangle", 0.08, 89],
  lift: [524, 0.22, "triangle", 0.2, 1047],
  ko: [395, 0.45, "square", 0.07, 55],
};
const label = (node, value) => {
  if (node.textContent !== value) node.textContent = value;
};
export class BrawlScreen {
  constructor(ctx, net, players, g, lineup) {
    this.g = g;
    this.net = net;
    this.me = players.findIndex((p) => p.id === net.me);
    this.phase = "LOADING";
    this.root = document.createElement("div");
    this.root.id = "brawl";
    document.body.append(this.root);
    const shadow = this.root.attachShadow({ mode: "open" });
    shadow.innerHTML =
      "<style>" +
      style +
      padCSS +
      '</style><canvas id="mini" width="360" height="140"></canvas><div id="time"></div><button id="help" aria-label="Move guide">?</button><div id="banner"></div><div id="hint"></div><div id="scores"></div>' +
      padMarkup +
      '<section id="guide" hidden><button id="close">×</button><h2></h2><div id="moves"></div><button id="side"></button><button id="size"></button><button id="stickMode"></button><p>Live match · play continues</p></section>';
    const el = (this.el = (id) => shadow.getElementById(id));
    const hero = g.f[this.me].hero;
    this.root.dataset.rider = hero.id;
    this.map = minimap(el("mini"), this.me);
    this.backdrop = document.createElement("div");
    this.backdrop.style.cssText =
      "position:absolute;inset:-5%;background:#75bcea url(brawl-" +
      g.arena.art +
      ".png) center/cover;pointer-events:none";
    ctx.renderer.domElement.before(this.backdrop);
    const faces = [];
    this.labels = players.map((p, i) => {
      const a = g.f[i],
        img = portrait(p.who, p.id);
      const texture = new T.Texture(img);
      texture.colorSpace = T.SRGBColorSpace;
      if (img.complete) texture.needsUpdate = true;
      else
        img.addEventListener("load", () => (texture.needsUpdate = true), {
          signal: ctx.signal,
        });
      faces.push(texture);
      const tag = document.createElement("div"),
        bar = document.createElement("div");
      const mine = i === this.me;
      tag.className = mine ? "tag mine" : "tag";
      tag.textContent = mine ? "YOU" : (p.bot ? "CPU · " : "") + p.name;
      shadow.append(tag);
      bar.className = mine ? "player mine" : "player";
      bar.innerHTML =
        "<div><small></small><strong></strong><span></span><i></i></div>";
      bar.prepend(img);
      bar.querySelector("span").textContent = mine ? "YOU" : p.name;
      for (const item of [tag, bar])
        item.style.setProperty("--tint", a.hero.color);
      el("scores").append(bar);
      return {
        tag,
        bar,
        lives: bar.querySelector("small"),
        damage: bar.querySelector("strong"),
        guard: bar.querySelector("i"),
      };
    });
    this.root.classList.toggle("crowd", players.length > 4);
    this.view = new View(ctx, { faces, backdrop: this.backdrop }, g, lineup);
    for (const [id, move] of [
      ["skill", hero],
      ["alt", hero.alt],
    ]) {
      el(id).querySelector("i").innerHTML = emblem(move);
      el(id).setAttribute("aria-label", move.title);
    }
    this.mobile = matchMedia("(pointer:coarse)").matches;
    this.pad = mountStick(shadow);
    const pressed = new Map(),
      touches = new Map(),
      events = { signal: ctx.signal };
    this.read = () => {
      let mask = this.pad.read();
      for (const bit of pressed.values()) mask |= bit;
      for (const b of touches.values()) mask |= +b.dataset.k;
      return mask | (this.mobile ? TOUCH : 0);
    };
    this.flush = () => {
      pressed.clear();
      touches.clear();
      this.pad.reset();
      for (const b of shadow.querySelectorAll(".held"))
        b.classList.remove("held");
      if (this.phase === "PLAYING") net.send([0, 0, 0, 0, 0, 0]);
      this.sent = 0;
      this.prev = 0;
      this.pulse = 0;
    };
    this.flush();
    window.addEventListener(
      "keydown",
      (e) => {
        const bit = keys[e.code];
        if (
          !bit ||
          e.metaKey ||
          e.ctrlKey ||
          e.altKey ||
          e.repeat ||
          !el("guide").hidden ||
          this.phase !== "PLAYING"
        )
          return;
        e.preventDefault();
        pressed.set(e.code, bit);
        this.pulse |= bit;
      },
      events,
    );
    window.addEventListener("keyup", (e) => pressed.delete(e.code), events);
    window.addEventListener("blur", this.flush, events);
    document.addEventListener("visibilitychange", this.flush, events);
    ctx.renderer.domElement.addEventListener(
      "webglcontextlost",
      this.flush,
      events,
    );
    for (const b of shadow.querySelectorAll("button[data-k]")) {
      b.onpointerdown = (e) => {
        if (this.phase !== "PLAYING" || !el("guide").hidden) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        touches.set(e.pointerId, b);
        b.classList.add("held");
        this.pulse |= +b.dataset.k;
      };
      b.onpointerup =
        b.onlostpointercapture =
        b.onpointercancel =
          (e) => {
            touches.delete(e.pointerId);
            if (![...touches.values()].includes(b)) b.classList.remove("held");
          };
    }
    el("help").onclick = el("close").onclick = () => {
      this.flush();
      el("guide").hidden = !el("guide").hidden;
    };
    shadow.querySelector("h2").textContent =
      players[this.me].name + " · " + (hero.skis ? "Skis" : "Snowboard");
    for (const [key, desc] of [
      [
        this.mobile ? "Stick" : "A / D",
        "Move sideways. Hold down to fall faster.",
      ],
      [
        this.mobile ? "Jump" : "W / G",
        this.mobile
          ? "Jump twice, then tap once more to recover."
          : "Jump twice with W. Use G to recover.",
      ],
      [
        this.mobile ? "Hit" : "F",
        hero.basic.title + " · " + hero.basic.desc + " Hold to smash.",
      ],
      [this.mobile ? "Guard" : "H", "Hold to block. Move and tap to dodge."],
      [this.mobile ? hero.key : "R", hero.title + " · " + hero.desc],
      [
        this.mobile ? hero.alt.key : "E",
        hero.alt.title + " · " + hero.alt.desc,
      ],
      [
        this.mobile ? "Down" : "S",
        "Add Hit for a snowball or Jump to drop through.",
      ],
    ]) {
      const row = document.createElement("div"),
        b = document.createElement("b");
      b.textContent = key;
      row.append(b, desc);
      el("moves").append(row);
    }
    for (const [name, values, captions] of [
      ["side", ["left", "right"], ["Stick left", "Stick right"]],
      ["size", ["normal", "large"], ["Standard", "Large"]],
      ["stick", ["floating", "fixed"], ["Floating", "Fixed"]],
    ]) {
      const button = el(name === "stick" ? "stickMode" : name);
      let ix = 0;
      try {
        ix = +(localStorage.getItem("ridge-" + name) === values[1]);
      } catch {}
      const set = () => {
        this.root.dataset[name] = values[ix];
        button.textContent = captions[ix];
      };
      set();
      button.onclick = () => {
        ix = 1 - ix;
        set();
        try {
          localStorage.setItem("ridge-" + name, values[ix]);
        } catch {}
      };
    }
    this.last = performance.now();
  }
  status(phase, seconds) {
    this.phase = phase;
    this.root.dataset.phase = phase;
    this.g.mode = phase === "PLAYING" ? "fight" : "count";
    this.g.count = seconds * 60;
    this.intro =
      phase === "LOADING"
        ? "Loading…"
        : phase === "COUNTDOWN"
          ? String(seconds)
          : "";
  }
  effect(kind, obj, power) {
    this.view.burst(kind, obj, power);
    if (sounds[kind]) tone(...sounds[kind]);
  }
  draw() {
    const { el, g, me } = this,
      a = g.f[me],
      now = performance.now(),
      dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const held = this.read();
    if (this.phase === "PLAYING" && !document.hidden && now - this.sent >= 24) {
      const mask = held | this.pulse;
      if (mask !== this.prev || now - this.sent > 125) {
        this.net.send([0, 0, 0, 0, 0, mask]);
        this.sent = now;
        this.prev = mask;
        this.pulse = 0;
      }
    }
    for (const rider of g.f) {
      if (rider.tx == null) continue;
      const blend = 1 - Math.exp(-dt * 37);
      rider.x += (rider.tx - rider.x) * blend;
      rider.y += (rider.ty - rider.y) * blend;
    }
    this.view.frame(dt);
    this.map(g);
    const seconds = Math.ceil(g.clock / 60);
    label(
      el("time"),
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"),
    );
    label(el("banner"), this.intro || (g.mapTick < 40 ? "GO!" : ""));
    const h = a.hero;
    label(
      el("hint"),
      this.intro
        ? g.arena.title + " · " + g.arena.hint
        : !a.stocks
          ? "Spectating"
          : g.mapTick < 260
            ? h.basic.title + "   ·   " + h.title + "   ·   " + h.alt.title
            : "",
    );
    el("pad").hidden = !a.stocks;
    for (const [id, m, cd] of [
      ["skill", h, a.skillCD],
      ["alt", h.alt, a.altCD],
    ]) {
      const btn = el(id);
      label(
        btn.querySelector("span"),
        cd ? Math.ceil(cd / 6) / 10 + "s" : m.key,
      );
      btn.classList.toggle("charging", !!cd);
      if (cd) btn.style.setProperty("--wait", (360 * cd) / m.cd + "deg");
    }
    const recover = !a.jumps && a.ground < 0 && a.special;
    label(
      el("jump").querySelector("span"),
      held & DOWN && a.ground > 0 ? "Drop" : recover ? "Rise" : "Jump",
    );
    el("jump").classList.toggle("recover", recover);
    label(
      el("attack").querySelector("span"),
      held & DOWN && !a.reload ? "Snow" : a.move === "load" ? "Charge" : "Hit",
    );
    label(
      el("guard").querySelector("span"),
      held & (LEFT | RIGHT) && !a.cool ? "Dodge" : "Guard",
    );
    const positions = [];
    let overlap = false;
    for (const r of g.f) {
      const { tag, bar, lives, damage, guard } = this.labels[r.i];
      const pt = this.view.screen(r.x, r.y + 3.12);
      const x = (pt.x + 1) * 50;
      let y = Math.max(4, (1 - pt.y) * 50);
      if (r.stocks && !r.out && Math.abs(pt.x) > 0.45 && pt.y < 0.42)
        overlap = true;
      tag.hidden = !!r.out || !r.stocks;
      if (!tag.hidden) {
        while (
          y > 8 &&
          positions.some((p) => Math.abs(p.x - x) < 9 && Math.abs(p.y - y) < 5)
        )
          y -= 5;
        if (Math.abs(x - 50) < 9) y = Math.max(y, 14);
        positions.push({ x, y });
        tag.style.left = x + "%";
        tag.style.top = y + "%";
      }
      label(lives, "●".repeat(r.stocks));
      label(damage, Math.floor(r.damage) + "%");
      damage.style.color =
        r.damage > 95 ? "#ff6654" : r.damage > 50 ? "#ffde45" : "white";
      guard.style.width = r.guard + "%";
      bar.style.opacity = r.stocks ? "1" : ".42";
    }
    el("pad").classList.toggle("dim", overlap);
  }
  dispose() {
    this.view.dispose();
    this.backdrop.remove();
    this.root.remove();
  }
}
