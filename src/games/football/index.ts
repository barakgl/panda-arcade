import { coast } from "../../coast";
import * as T from "three";
import { football, pads } from "./rules";
import { palette, type GameModule, type Plugin } from "../../types";
type Match = ReturnType<typeof football>;
type Frame = ReturnType<Match["snapshot"]>;
const colors = ["#ff445c", "#3386ff", ...palette.slice(2)];
function create(): GameModule<Frame> {
  let sim: Match | undefined,
    frame: Frame | undefined,
    draw: ((dt: number, f: Frame) => void) | undefined;
  return {
    id: "football",
    title: "Panda Football",
    minPlayers: 2,
    maxPlayers: 8,
    init(ctx, assets, net, players) {
      if (net.authority) {
        sim = football(
          players.map((p) => p.id),
          players.find((p) => p.bot)?.id,
        );
        return;
      }
      if (!ctx || !assets) throw Error("Missing view");
      const { scene, camera } = ctx;
      camera.position.set(0, 16, 10);
      camera.lookAt(0, 0, 0);
      scene.background = new T.Color("#143453");
      const animateSea = coast(scene, "football");
      const pitch = new T.Group();
      scene.add(pitch);
      pitch.scale.set(1.4, 1, 1.4);
      let building = true;
      const paints = new Map<string, T.MeshLambertMaterial>();
      function mesh(
        geo: T.BufferGeometry,
        color: string,
        x: number,
        y: number,
        z: number,
        parent: T.Object3D = building ? pitch : scene,
      ) {
        if (!paints.has(color))
          paints.set(color, new T.MeshLambertMaterial({ color }));
        const m = new T.Mesh(geo, paints.get(color)!);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
      }
      const block = new T.BoxGeometry(),
        white = "#fffbe7",
        gold = "#ffce36",
        navy = "#162746";
      function box(
        c: string,
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
      ) {
        const m = mesh(block, c, x, y, z);
        m.scale.set(w, h, d);
        return m;
      }
      function ring(c: string, x: number, z: number, r: number, t: number) {
        const m = mesh(new T.RingGeometry(r - t, r, 48), c, x, 0.046, z);
        m.rotation.x = -Math.PI / 2;
        return m;
      }
      box("#087675", 0, -0.42, 0, 11.5, 0.78, 16.5);
      for (let i = 0; i < 12; i++)
        box(
          i % 2 ? "#26b477" : "#2abf80",
          0,
          -0.04,
          ((i - 5.5) * 4) / 3,
          11,
          0.08,
          4 / 3,
        );
      // Paint the turf once. Fine grass, mowing bands and the crest share a single texture.
      const canvas = document.createElement("canvas");
      canvas.width = 768;
      canvas.height = 1120;
      const grass = canvas.getContext("2d")!;
      const glow = grass.createRadialGradient(360, 510, 100, 384, 560, 710);
      glow.addColorStop(0, "#ffffff20");
      glow.addColorStop(1, "#003a567d");
      grass.fillStyle = glow;
      grass.fillRect(0, 0, 768, 1120);
      for (let i = 0; i < 12; i += 2) {
        grass.fillStyle = "#0049360b";
        grass.fillRect(i * 64, 0, 64, 1120);
      }
      for (let i = 0; i < 19000; i++) {
        grass.fillStyle = i % 2 ? "#00502b16" : "#deffbe20";
        grass.fillRect((i * 337.33) % 768, (i * i * 0.373) % 1120, 1.5, 4);
      }
      grass.translate(384, 560);
      grass.fillStyle = "#115f604a";
      grass.beginPath();
      grass.arc(0, 0, 118, 0, 2 * Math.PI);
      grass.fill();
      grass.fillStyle = "#eaffd959";
      grass.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * i) / 5,
          r = i % 2 ? 40 : 92;
        grass.lineTo(r * Math.sin(a), -r * Math.cos(a));
      }
      grass.closePath();
      grass.fill();
      const turfMap = new T.CanvasTexture(canvas);
      turfMap.colorSpace = T.SRGBColorSpace;
      const turf = new T.Mesh(
        new T.PlaneGeometry(11, 16),
        new T.MeshBasicMaterial({
          map: turfMap,
          transparent: true,
          depthWrite: false,
        }),
      );
      turf.rotation.x = -Math.PI / 2;
      turf.position.y = 0.006;
      pitch.add(turf);
      ring(white, 0, 0, 1.86, 0.065);
      box(white, 0, 0.018, 0, 11, 0.02, 0.075);
      for (const side of [-1, 1]) {
        const c = colors[side > 0 ? 0 : 1];
        box(white, side * 5.4, 0.06, 0, 0.12, 0.12, 16);
        box(white, 0, 0.02, side * 5.8, 5.6, 0.02, 0.075);
        for (const s of [-1, 1]) {
          box(white, 2.8 * s, 0.02, 6.9 * side, 0.075, 0.02, 2.2);
          box(c, 3.65 * s, 0.12, 8 * side, 3.7, 0.24, 0.18);
          box(c, 1.8 * s, 0.62, 8 * side, 0.16, 1.24, 0.2);
        }
        box(c, 0, 0.22, 8.7 * side, 3.8, 0.44, 0.18);
        for (let i = -4; i <= 4; i++)
          box(white, i * 0.4, 0.56, 8.6 * side, 0.035, 0.8, 0.04);
        box(c, 0, 1, 8.6 * side, 3.8, 0.11, 0.15);
        for (let k = 0; k < 3; k++)
          box(white, 0, 0.45 + k * 0.2, 8.6 * side, 3.5, 0.033, 0.035);
        for (const end of [-1, 1]) {
          box(c, 1.8 * end, 1.19, 8.31 * side, 0.14, 0.12, 0.74);
          box("#fffaf0", 1.8 * end, 0.36, 8.29 * side, 0.05, 0.05, 0.64);
        }
      }
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
          box("#ffffff", 5.36 * side, 0.02, 7.86 * end, 0.12, 0.95, 0.12);
          box(
            end < 0 ? "#337fff" : "#ff375a",
            5.12 * side,
            0.43,
            7.86 * end,
            0.46,
            0.29,
            0.08,
          );
          box(white, side * 1.55, 0.02, end * 7.4, 0.07, 0.02, 1.2);
        }
        box(white, 0, 0.02, 6.8 * side, 3.1, 0.02, 0.075);
        for (let j = -7; j <= 7; j++)
          box(
            j % 2 ? "#142d65" : "#20519b",
            side * 5.54,
            0.16,
            j * 1.04,
            0.2,
            0.34,
            1.04,
          );
      }
      building = false;
      for (const x of pads) {
        ring(gold, x, 0, 0.75, 0.15);
        ring(navy, x, 0, 0.59, 0.59);
        for (const s of [-1, 1])
          box(gold, x + s * 0.135, 0.075, 0, 0.16, 0.05, 0.49).rotation.y =
            -s * 0.65;
      }
      const rigs = players.map((p, i) => {
        const g = assets.character(p);
        g.scale.setScalar(1.34);
        scene.add(g);
        const shadow = ring("#12644e", 0, 0, 0.61, 0.61);
        const halo = ring(colors[i], 0, 0, 0.69, 0.17);
        halo.position.y = 0.052;
        return { g, shadow, halo };
      });
      const arrow = mesh(new T.ConeGeometry(0.25, 0.46, 4), white, 0, 0, 0);
      arrow.rotation.z = Math.PI;
      const ball = mesh(new T.SphereGeometry(0.65, 24, 18), white, 0, 0.65, 0);
      const patch = new T.CircleGeometry(0.23, 5);
      const vertices = new T.IcosahedronGeometry(0.652).getAttribute(
        "position",
      );
      const seen = new Set<string>();
      for (let i = 0; i < vertices.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(vertices, i);
        if (seen.has(v.toArray().join())) continue;
        seen.add(v.toArray().join());
        const m = mesh(patch, navy, v.x, v.y, v.z, ball);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), v.normalize());
      }
      const shade = ring("#127959", 0, 0, 0.59, 0.59);
      const bits = Array.from({ length: 40 }, (_, i) =>
        box(palette[i % 8], 0, 0, 0, 0.15, 0.22, 0.06),
      );
      const guide = new T.Group();
      scene.add(guide);
      const beam = mesh(block, gold, 0, 0, 1.4, guide);
      beam.scale.set(0.13, 0.08, 2.8);
      const tip = mesh(new T.ConeGeometry(0.32, 0.65, 4), gold, 0, 0, 3, guide);
      tip.rotation.x = Math.PI / 2;
      const trail = Array.from({ length: 9 }, (_, i) =>
        mesh(
          new T.SphereGeometry(0.22 - i * 0.019, 7, 5),
          i % 2 ? gold : white,
          0,
          0,
          0,
        ),
      );
      let first = true,
        hits = 0,
        goal = 0,
        t = 0;
      draw = (dt, f) => {
        animateSea(dt);
        const wide = camera.right > camera.top;
        camera.position.set(wide ? 10 : 0, 16, wide ? 0 : 10);
        camera.lookAt(0, 0, 0);
        const zoom = wide
          ? Math.min(camera.right / 13.2, camera.top / 9.1)
          : Math.min(camera.right / 8.55, camera.top / 12.9);
        if (camera.zoom !== zoom) {
          camera.zoom = zoom;
          camera.updateProjectionMatrix();
        }
        const a = first ? 1 : 1 - Math.exp(-dt * 25);
        if (f.hits !== hits) {
          hits = f.hits;
          assets.impact(2);
        }
        if (f.goal !== goal) {
          goal = f.goal;
          t = 0;
          if (goal) assets.impact(5);
        }
        t += dt;
        camera.position.x += goal
          ? 0.12 * Math.sin(t * 65) * Math.exp(-5 * t)
          : 0;
        bits.forEach((m, i) => {
          m.visible = !!goal;
          if (!goal) return;
          m.position.set(
            Math.sin(i * 2.4) * t * 5,
            1 + t * (4 + (i % 6)) - 6 * t * t,
            goal * (11.2 - t * (i % 5)),
          );
          m.rotation.x = t * 9 + i;
        });
        const b = f.ball;
        const owner = f.players.find((p) => p.id === f.owner);
        guide.visible = !!owner;
        if (owner) {
          guide.position.set(b.x, 0.23, b.z);
          guide.rotation.y = Math.atan2(owner.aimX, owner.aimZ);
          guide.scale.z = 0.6 + Math.min(1, owner.charge) * 1.4;
        }
        trail.forEach((m, i) => {
          m.visible = Math.hypot(b.vx, b.vz) > 9;
          const behind = (i + 1) * 0.017;
          m.position.set(
            b.x - b.vx * behind,
            0.65 + Math.max(0, b.y - b.vy * behind),
            b.z - b.vz * behind,
          );
        });
        ball.rotation.x += ((b.z - ball.position.z) * a) / 0.65;
        ball.rotation.z -= ((b.x - ball.position.x) * a) / 0.65;
        ball.position.x += (b.x - ball.position.x) * a;
        ball.position.z += (b.z - ball.position.z) * a;
        ball.position.y = 0.65 + b.y;
        shade.position.x = ball.position.x;
        shade.position.z = ball.position.z;
        f.players.forEach((p, i) => {
          const { g, shadow, halo } = rigs[i],
            dx = p.x - g.position.x,
            dz = p.z - g.position.z;
          g.position.x += dx * a;
          g.position.z += dz * a;
          g.position.y = 0.09;
          g.userData.animate(
            first ? 0 : Math.hypot(dx, dz),
            dt,
            wide ? Math.PI / 2 : 0,
          );
          g.rotation.y =
            (wide ? Math.PI / 2 : 0) +
            Math.max(-0.45, Math.min(0.45, wide ? -dz : dx));
          g.rotation.z = p.charge ? -0.12 * Math.min(1, p.charge) : 0;
          halo.material =
            paints.get(p.boost ? gold : colors[p.team]) ?? halo.material;
          for (const m of [shadow, halo]) {
            m.position.x = g.position.x;
            m.position.z = g.position.z;
          }
          if (p.id === net.me)
            arrow.position.set(g.position.x, 3.4, g.position.z);
        });
        first = false;
      };
    },
    update(dt) {
      sim?.update(dt);
      if (frame) draw?.(dt, frame);
    },
    onInput(id, v) {
      sim?.onInput(id, v);
    },
    receive(f) {
      frame = f;
    },
    snapshot() {
      return sim!.snapshot();
    },
    getResults() {
      return sim?.getResults() ?? null;
    },
    outcome() {
      return sim!.outcome();
    },
    dispose() {
      sim = frame = draw = undefined;
    },
  };
}
export default {
  create,
  options: [
    {
      id: "football",
      title: "Panda Football",
      description: "2 min · Dribble & shoot",
      color: "#ac96ff",
    },
  ],
} satisfies Plugin;
