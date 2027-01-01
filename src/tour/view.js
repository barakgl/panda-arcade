import * as T from "three";
import { Game } from "original/game.js";
import { makePanda } from "original/pandas.js";
import { trackById } from "original/data.js";
import { buildTrack, wrapA, locate } from "original/track.js";
import { buildWorld } from "original/world.js";
import { useMountain } from "original/stages/mountain.js";
import { faces, sheet } from "../selfie";
import { cutout } from "original/stages/friend-view.js";
import { baseOf, ORDER } from "original/stages/index.js";
import { view as distance } from "../driving";
import { portrait } from "../assets";
import * as sound from "../audio.js";
import { disposeGameScene } from "../GameHost";

const el = (id) => document.getElementById(id);
const pad = (n) => String(Math.floor(n)).padStart(2, "0");
const smooth = (a, b, k) => a + (b - a) * k;

export class TourView {
  constructor(ctx, net, players) {
    this.ctx = ctx;
    this.net = net;
    this.players = players;
    this.cam = ctx.perspective(60);
    this.renderer = ctx.renderer;
    this.before = [
      ctx.renderer.toneMapping,
      ctx.renderer.toneMappingExposure,
      ctx.renderer.shadowMap.type,
    ];
    ctx.renderer.toneMapping = T.ACESFilmicToneMapping;
    ctx.renderer.toneMappingExposure = 0.95;
    ctx.renderer.shadowMap.type = T.PCFShadowMap;
    ctx.renderer.shadowMap.enabled = true;
    this.parts = new T.Object3D();
    this.actors = new Map();
    this.snow = [];
    this.packing = document.createElement("div");
    this.packing.id = "trunk";
    el("hud").prepend(this.packing);
    let finger = null;
    for (const k of ["down", "move", "up", "cancel", "lostpointercapture"]) {
      this.packing.addEventListener(
        k === "lostpointercapture" ? k : "pointer" + k,
        (e) => {
          if (k === "down" && finger === null) {
            finger = e.pointerId;
            this.packing.setPointerCapture(finger);
          }
          if (e.pointerId !== finger) return;
          if (k !== "move" && k !== "down") finger = null;
          this.v?.touch?.(
            k === "lostpointercapture" ? "cancel" : k,
            (e.clientX / innerWidth) * 2 - 1,
            1 - (2 * e.clientY) / innerHeight,
            e.pointerType !== "mouse",
            (o) => net.action(o),
          );
        },
        { signal: ctx.signal },
      );
    }
    this.packing.hidden = true;
    this.notice = document.createElement("div");
    this.notice.id = "tourNotice";
    this.throttle = document.createElement("button");
    this.throttle.id = "throttle";
    this.throttle.onclick = () => net.action("throttle");
    el("hud").append(this.notice, this.throttle);
    this.tags = new Map();
    this.project = new T.Vector3();
    this.turbo = document.createElement("button");
    this.turbo.id = "turboCount";
    this.turbo.title = "Use espresso";
    this.turbo.onpointerdown = (e) => {
      e.preventDefault();
      net.action("boost");
    };
    el("hud").append(this.turbo);
    const p = players.find((p) => p.id === net.me);
    el("driver").replaceChildren(
      portrait(p.who, p.id),
      document.createTextNode(p.name),
    );
    el("hud").classList.add("tour");
  }
  receive(frame) {
    this.frame = frame;
    this.me = frame.players.find((p) => p.id === this.net.me);
    if (!this.game) {
      useMountain(frame.route);
      this.track = buildTrack(trackById(frame.route));
      // Use the original drawing methods. GameHost owns the only canvas,
      // WebGL context, resize observer and frame clock.
      this.game = Object.assign(Object.create(Game.prototype), {
        T: this.track,
        r: this.renderer,
        cam: this.cam,
        views: [],
        scene: new T.Scene(),
        race: { seed: frame.seed },
      });
      this.game.ui = {
        toast: (message) => {
          this.notice.textContent = message;
          this.until = performance.now() + 1500;
        },
        buzz: (ms) => {
          if (!sound.isMuted()) navigator.vibrate?.(ms);
        },
        flash: () => {
          this.snap = true;
        },
      };
      this.game.puffs();
    }
    if (this.stage !== this.me.st[8]) this.switchStage(this.me.st[8]);
    const r = this.actors.get(this.me.id);
    for (const p of frame.players) {
      const actor = this.actors.get(p.id);
      if (actor && actor.gear !== p.gear) {
        this.v?.leave(actor);
        this.actors.delete(p.id);
      }
    }
    this.game.race.gear = this.me.gear;
    for (const e of this.me.events)
      if (e.seq > (this.lastEvent || 0)) {
        this.lastEvent = e.seq;
        this.v?.event?.(e, r?.pos);
        this.game.sound(e);
        if (e.k === "bump") this.shake = Math.min(0.16, (e.f || 2) * 0.019);
      }
  }
  clearStage() {
    if (!this.scene) return;
    this.game.puff.removeFromParent();
    for (const r of this.actors.values()) this.v?.leave(r);
    for (const tag of this.tags.values()) tag.remove();
    this.tags.clear();
    this.actors.clear();
    this.snow = [];
    if (this.v) this.v.dispose?.();
    else this.scene.userData.dispose?.();
    disposeGameScene(this.scene, new Set(), new Set());
    this.v = null;
    this.scene = undefined;
  }
  switchStage(stage) {
    const g = this.game;
    this.clearStage();
    this.stage = stage;
    this.snap = true;
    this.cam.up.set(0, 1, 0);
    this.cam.near = 0.3;
    this.cam.far = 1400;
    this.cam.fov = 60;
    this.cam.updateProjectionMatrix();
    if (stage === 0) {
      this.scene = g.scene = buildWorld(this.track, this.renderer);
    } else {
      this.v = g.view(stage);
      this.v.reset?.();
      this.scene = this.v.scene;
      sound.engine(0, false, 0, 0);
    }
    this.scene.add(g.puff);
    for (const p of g.pf) p.life = 0;
    g.puff.count = 0;
    sound.tone(680, 0.17, "triangle", 0.16, 960);
  }
  spawn(p) {
    const who = this.players.find((q) => q.id === p.id);
    const r = {
      ...who,
      me: p.id === this.me.id,
      col: who.scarf,
      bag: 0,
      slot: p.slot,
      gear: p.gear,
      car: p.car,
      roll: 0,
      pitch: 0,
      spin: 0,
      look: {
        who: who.who,
        suit: [8, 0, 3, 2, 7][who.suit],
        hat: [10, 1, 2, 6, 9][who.hat],
        col: who.scarf,
      },
    };
    if (this.v) r.obj = this.v.enter({ ...r, gear: p.gear || "ski" });
    else {
      r.g = makePanda(p.car, r.col, 0);
      this.scene.add(r.g);
    }
    const photo = faces.get(r.id);
    if (photo && r.obj) {
      const paper = cutout(r.who).material;
      r.obj.traverse((node) => {
        if (node.material !== paper) return;
        const map = this.ctx.own(new T.CanvasTexture(sheet(photo)));
        map.colorSpace = T.SRGBColorSpace;
        node.material = this.ctx.own(
          new T.MeshBasicMaterial({
            map,
            vertexColors: true,
            side: T.DoubleSide,
            alphaTest: 0.5,
          }),
        );
      });
    }
    if (!r.me && !this.tags.has(r.id)) {
      const tag = document.createElement("span");
      tag.className = "tourName";
      tag.textContent = r.name;
      this.tags.set(r.id, tag);
      el("hud").append(tag);
    }
    this.actors.set(r.id, r);
    return r;
  }
  draw(dt) {
    if (!this.scene) return;
    const { frame, stage, game: g, cam, v } = this;
    const port = cam.aspect < 1;
    const k = 1 - Math.exp(-dt * 22);
    if (v) g.kit.cabs = frame.cabs;
    let focus;
    for (const p of frame.players) {
      let r = this.actors.get(p.id);
      if (p.st[8] !== stage) {
        if (r) {
          v?.leave(r);
          if (r.g) r.g.visible = false;
          this.actors.delete(p.id);
        }
        continue;
      }
      if (!r) r = this.spawn(p);
      const [x, z, h, vx, vz, total, flags, steer, , y] = p.st;
      const a = r.pos,
        jump = !a || Math.hypot(a.x - x, a.z - z) > 12;
      const s = (r.pos = {
        id: p.id,
        x: jump ? x : smooth(a.x, x, k),
        y: jump ? y : smooth(a.y, y, k),
        z: jump ? z : smooth(a.z, z, k),
        h: jump ? h : a.h + wrapA(h - a.h) * k,
        v: Math.hypot(vx, vz),
        vx,
        vz,
        flags,
        steer,
        gear: p.gear,
        p: stage ? (total - baseOf(this.track, stage)) / ORDER[stage].span : 0,
        time: frame.time,
      });
      if (v) {
        if (r.me) r.body = Object.assign(r.body || {}, p.body);
        v.place(r, s, dt, r.body);
      } else {
        r.c = p;
        g.place(r, s.x, s.z, s.h, p.i, dt, 0, steer, flags);
      }
      if (r.me) focus = s;
    }
    if (v) {
      if (stage === 3 && this.dropCount !== frame.drops.at(-1)?.n) {
        this.dropCount = frame.drops.at(-1)?.n;
        v.drops?.(frame.drops);
      }
      v.camera(cam, focus, dt, port, this.snap);
      v.tick(frame.time, dt, focus, frame.time, cam);
      const shots = frame.balls.filter((q) => q.stage === stage);
      while (this.snow.length < shots.length) {
        const ball = new T.Mesh(
          new T.SphereGeometry(0.21, 10, 8),
          new T.MeshBasicMaterial({ color: 0xf3ffff }),
        );
        this.scene.add(ball);
        this.snow.push(ball);
      }
      this.snow.forEach((ball, i) => {
        const q = shots[i];
        ball.visible = !!q;
        if (q) ball.position.set(q.x, q.y, q.z);
      });
    } else this.chase(dt, focus);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    for (const [id, tag] of this.tags) {
      const r = this.actors.get(id);
      tag.hidden = true;
      if (!r || !this.packing.hidden || !this.me.gear) continue;
      const q = this.project.set(
        r.pos.x,
        (r.g?.position.y ?? r.pos.y) + 2.55,
        r.pos.z,
      );
      const d = q.distanceTo(cam.position);
      q.project(cam);
      if (
        d > 72 ||
        q.z < 0 ||
        q.z >= 1 ||
        Math.abs(q.x) > 0.9 ||
        q.y > 0.55 ||
        q.y < -0.55
      )
        continue;
      tag.hidden = false;
      tag.style.left = (q.x + 1) * 50 + "%";
      tag.style.top = (1 - q.y) * 50 + "%";
    }
    this.particles(dt);
    this.snap = false;
  }
  chase(dt, s) {
    const { cam, frame, scene } = this;
    const { x, z, h, v, flags } = s;
    const r = this.actors.get(this.me.id),
      y = r.g.position.y;
    const k = 1 - Math.exp(-dt * 7);
    this.yaw = this.snap ? h : this.yaw + wrapA(h - this.yaw) * k;
    const sn = Math.sin(this.yaw),
      cs = Math.cos(this.yaw);
    const target =
      [10.8, 13, 6.8][distance] +
      (cam.aspect < 1 ? 3 : 0) +
      Math.min(1.6, v * 0.035);
    this.d = this.snap ? target : smooth(this.d, target, k);
    const cx = x - sn * this.d,
      cz = z - cs * this.d;
    const floor = locate(this.track, cx, cz, r.i);
    const cy = Math.max(y + [4.2, 7, 2.7][distance], floor.y + 1.6);
    cam.position.set(cx, this.snap ? cy : smooth(cam.position.y, cy, k), cz);
    if (this.shake > 0.003) {
      cam.position.y += Math.sin(frame.time * 51) * this.shake;
      this.shake *= Math.exp(-dt * 8);
    }
    cam.lookAt(x + sn * 5, y + 1.15, z + cs * 5);
    cam.fov = smooth(
      cam.fov,
      58 + Math.min(8, v * 0.21) + (flags & 2 ? 6 : 0),
      k,
    );
    const u = scene.userData;
    u.dome.position.copy(cam.position);
    u.cups.forEach((c, i) => {
      c.visible = !frame.hidden.includes(i);
      c.rotation.y = frame.time * 2 + i;
      c.position.y = c.userData.y + Math.sin(frame.time * 3 + i) * 0.12;
    });
    u.tick(frame.time);
    u.follow(x, y, z);
    sound.engine(v, true, flags & 1 ? 0.8 : 0, 0, false);
  }
  particles(dt) {
    const { game: g, parts: o } = this;
    let n = 0;
    g.pf.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt * 1.9;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += dt * 0.9;
      o.position.set(p.x, p.y, p.z);
      o.quaternion.copy(this.cam.quaternion);
      o.scale.setScalar(
        Math.max(0, p.s * (1.5 - p.life) * Math.min(1, p.life * 2.5)),
      );
      o.updateMatrix();
      g.puff.setMatrixAt(i, o.matrix);
      n = i + 1;
    });
    g.puff.count = n;
    g.puff.instanceMatrix.needsUpdate = true;
  }
  hud(phase, seconds) {
    const { me: p, frame: f, stage } = this;
    if (!p) return;
    const driving = stage === 0,
      packing = p.body?.mode === "pack",
      choosing = !p.gear;
    const time = p.fin || f.time;
    const text = (id, s) => {
      if (el(id).textContent !== s) el(id).textContent = s;
    };
    if (this.until && performance.now() > this.until)
      this.notice.textContent = "";
    text("throttle", p.auto ? "Auto gas ✓" : "Manual gas");
    this.throttle.setAttribute("aria-pressed", String(!!p.auto));
    const title = [
      "Airport",
      this.track.def.name,
      "Gondola",
      p.gear === "board" ? "Snowboard" : "Ski run",
      "Hotel",
    ][stage + 1];
    el("hud").dataset.leg = choosing
      ? "gear"
      : packing
        ? "pack"
        : driving
          ? "road"
          : "foot";
    this.packing.hidden = !packing;
    text("info", title + "  ·  " + pad(time / 60) + ":" + pad(time % 60));
    text(
      "tip",
      choosing
        ? "Choose your gear · " + Math.ceil(9 - f.time)
        : p.hud.warn || p.hud.line,
    );
    text(
      "riverRoom",
      "#" +
        p.rank +
        " / " +
        f.players.length +
        "   ·   " +
        (p.hud.kmh == null ? stage + 2 + " / 5" : p.hud.kmh + " km/h"),
    );
    text(
      "call",
      phase === "LOADING"
        ? "Get ready"
        : phase === "COUNTDOWN"
          ? String(seconds)
          : p.fin
            ? "Finished!"
            : "",
    );
    text(
      "dash",
      choosing
        ? "SKIS"
        : driving
          ? "×" + p.cups + " BOOST"
          : (p.hud.tap ?? "Jump").toUpperCase(),
    );
    el("dash").disabled = driving ? !p.cups : !el("dash").textContent;
    text(
      "skill",
      choosing
        ? "BOARD"
        : packing
          ? "HELP"
          : stage === 2
            ? p.gear === "board"
              ? "CARVE"
              : "TUCK"
            : "",
    );
    text(
      "drift",
      driving
        ? p.charge > 0.75
          ? "RELEASE"
          : "DRIFT"
        : p.hand
          ? (p.hand.k === "bag" ? "BAG " : "THROW ") + p.hand.n
          : "",
    );
    text("turboCount", "BOOST ×" + p.cups);
    this.turbo.disabled = !p.cups;
  }
  dispose() {
    this.clearStage();
    if (this.game) {
      this.game.puff.dispose();
      this.game.puff.geometry.dispose();
      this.game.puff.material.map.dispose();
      this.game.puff.material.dispose();
    }
    sound.engine(0, false, 0, 0);
    [
      this.renderer.toneMapping,
      this.renderer.toneMappingExposure,
      this.renderer.shadowMap.type,
    ] = this.before;
    this.throttle.remove();
    this.notice.remove();
    this.packing.remove();
    this.turbo.remove();
    el("hud").classList.remove("tour");
    delete el("hud").dataset.leg;
    el("dash").disabled = false;
  }
}
