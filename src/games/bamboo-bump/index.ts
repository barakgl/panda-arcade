import { river, lettering } from "./river";
import { coast } from "../../coast";
import * as T from "three";
import { createGame } from "./rules";
import type { GameModule, Option, Plugin } from "../../types";
const options: Option[] = [
  {
    id: "lagoon",
    title: "Bamboo Rapids",
    description: "Bump · 3 lives · Breakaway raft",
    color: "#62e8ae",
  },
  {
    id: "rush",
    title: "Mango Rush",
    description: "Bump · Triple bumpers",
    color: "#ffbb49",
  },
  {
    id: "ice",
    title: "Frost Float",
    description: "Bump · Slippery ice",
    color: "#8aceff",
  },
];
type Simulation = ReturnType<typeof createGame>;
type Frame = ReturnType<Simulation["snapshot"]>;
function create(): GameModule<Frame> {
  let sim: Simulation | undefined,
    draw: ((dt: number, f: Frame) => void) | undefined,
    frame: Frame | undefined;
  return {
    id: "bamboo-bump",
    title: "Bamboo Bump",
    minPlayers: 2,
    maxPlayers: 8,
    init(ctx, assets, net, players, config) {
      if (net.authority) {
        sim = createGame(
          players.map((p) => p.id),
          config.id,
          players.filter((p) => p.bot).map((p) => p.id),
        );
        return;
      }
      if (!ctx || !assets) throw Error("Missing view");
      const { scene, camera } = ctx;
      const rapids = config.id === "lagoon";
      camera.position.set(0, 13, rapids ? 13 : 9);
      camera.lookAt(0, 0, 0);
      scene.background = new T.Color(
        config.id === "rush" ? 0x147894 : 0x10aac4,
      );
      const raft = new T.Group();
      scene.add(raft);
      const material = (color: string) => new T.MeshStandardMaterial({ color });
      const log = new T.CylinderGeometry(1, 1, 1, 10),
        paint = (
          config.id === "ice"
            ? ["#70c7ed", "#a1e9ff"]
            : config.id === "rush"
              ? ["#df8745", "#ffb64c"]
              : ["#e8a258", "#ffc779"]
        ).map(material);
      for (let i = -10; i <= 10; i++) {
        const deck = new T.Mesh(log, paint[Math.abs(i) % 2]);
        deck.rotation.z = Math.PI / 2;
        const z = i / 10.6;
        deck.scale.set(0.055, 2 * Math.sqrt(1 - z * z), 0.052);
        deck.position.z = z;
        raft.add(deck);
      }
      const rim = new T.Mesh(
        new T.TorusGeometry(1, 0.039, 8, 64),
        material(config.color),
      );
      rim.rotation.x = Math.PI / 2;
      raft.add(rim);
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        const knot = new T.Mesh(
          new T.BoxGeometry(0.082, 0.096, 0.066),
          material(i % 2 ? "#673437" : "#fff4bc"),
        );
        knot.position.set(Math.sin(a) * 0.97, 0.03, Math.cos(a) * 0.97);
        knot.rotation.y = a;
        raft.add(knot);
      }
      const crest = new T.Mesh(
        new T.RingGeometry(0.23, 0.25, 32),
        material("#fff8d6"),
      );
      crest.rotation.x = -Math.PI / 2;
      crest.position.y = 0.057;
      raft.add(crest);
      const water = new T.MeshBasicMaterial({ color: "#71e5e9" });
      const stripe = new T.Mesh(
        new T.RingGeometry(0.86, 0.88, 64),
        new T.MeshBasicMaterial({ color: "#fff2be" }),
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.y = 0.056;
      raft.add(stripe);
      raft.visible = !rapids;
      const backdrop = rapids ? river(ctx) : undefined;
      const animateSea = rapids ? undefined : coast(scene, config.id);
      const callout = lettering("BUMP!", "#ffeb91", 1.24);
      scene.add(callout);
      const bumpers = Array.from(
        { length: config.id === "rush" ? 3 : 2 },
        () => {
          const group = new T.Group();
          scene.add(group);
          const drum = new T.Mesh(
            new T.CylinderGeometry(0.69, 0.72, 0.85, 18),
            material("#ff3359"),
          );
          group.add(drum);
          for (const y of [-0.32, 0.32]) {
            const belt = new T.Mesh(
              new T.TorusGeometry(0.68, 0.09, 6, 20),
              material("#fff3a1"),
            );
            belt.rotation.x = Math.PI / 2;
            belt.position.y = y;
            group.add(belt);
          }
          const cap = new T.Mesh(
            new T.CylinderGeometry(0.49, 0.49, 0.12, 16),
            material("#612759"),
          );
          cap.position.y = 0.46;
          group.add(cap);
          const star = new T.Mesh(
            new T.OctahedronGeometry(0.3),
            material("#fff176"),
          );
          star.position.y = 0.63;
          group.add(star);
          return group;
        },
      );
      const fruit = [1, 2].map(() => {
        const m = new T.Mesh(
          new T.SphereGeometry(0.43, 12, 9),
          material("#ffa000"),
        );
        scene.add(m);
        m.scale.y = 1.24;
        const leaf = new T.Mesh(
          new T.OctahedronGeometry(0.25),
          material("#37ba34"),
        );
        leaf.position.set(0.14, 0.42, 0);
        leaf.scale.set(1.5, 0.5, 0.8);
        leaf.rotation.z = 0.4;
        m.add(leaf);
        const glow = new T.Mesh(
          new T.TorusGeometry(0.64, 0.045, 5, 24),
          new T.MeshBasicMaterial({ color: "#fff558" }),
        );
        glow.rotation.x = Math.PI / 2;
        m.add(glow);
        return m;
      });
      const arrow = new T.Mesh(
        new T.ConeGeometry(0.23, 0.39, 4),
        new T.MeshBasicMaterial({ color: "#fff" }),
      );
      arrow.rotation.z = Math.PI;
      scene.add(arrow);
      const wave = new T.TorusGeometry(1, 0.018, 5, 32);
      for (let i = 0; !rapids && i < 19; i++) {
        const w = new T.Mesh(wave, water);
        w.rotation.x = Math.PI / 2;
        w.position.set(
          Math.sin(i * 2.4) * (9 + (i % 4)),
          -0.6,
          Math.cos(i * 2.4) * (9 + (i % 5)),
        );
        scene.add(w);
      }
      const shadow = new T.MeshBasicMaterial({
        color: "#41212c",
        opacity: 0.23,
        transparent: true,
      });
      const circle = new T.CircleGeometry(0.5, 24);
      const rigs = players.map((p, i) => {
        const tag = lettering(
          p.id === net.me ? "YOU" : p.name.toUpperCase(),
          p.id === net.me
            ? "#7cddff"
            : ["#ff9183", "#ffdf78", "#8dffab", "#f6a6f5"][i % 4],
          0.84,
        );
        scene.add(tag);
        const splash = new T.Mesh(
          new T.TorusGeometry(1, 0.044, 6, 38),
          new T.MeshBasicMaterial({ color: "#c9ffff", transparent: true }),
        );
        splash.rotation.x = Math.PI / 2;
        scene.add(splash);
        const g = assets.character(p);
        g.scale.setScalar(rapids ? 1.5 : 1.22);
        scene.add(g);
        const dark = new T.Mesh(circle, shadow);
        dark.rotation.x = -Math.PI / 2;
        dark.position.y = 0.29;
        scene.add(dark);
        const halo = new T.Mesh(
          new T.TorusGeometry(0.65, 0.066, 6, 32),
          new T.MeshBasicMaterial({
            color: p.id === net.me ? "#fff" : "#28214e",
          }),
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.3;
        scene.add(halo);
        const shield = new T.Mesh(
          new T.IcosahedronGeometry(1.34, 1),
          new T.MeshPhongMaterial({
            color: "#83faff",
            transparent: true,
            opacity: 0.46,
            depthWrite: false,
            flatShading: true,
          }),
        );
        scene.add(shield);
        return { g, dark, halo, shield, tag, splash };
      });
      const confetti = new T.BoxGeometry(0.12, 0.16, 0.08);
      const bits = Array.from({ length: 24 }, (_, i) => {
        const b = new T.Mesh(confetti, i % 2 ? water : rim.material);
        scene.add(b);
        b.visible = false;
        return b;
      });
      let hit = 0,
        pulse = 0,
        first = true,
        clock = 0,
        ox = 0,
        oz = 0;
      draw = (dt, f) => {
        clock += dt;
        raft.scale.set(f.radius, 4, f.radius);
        animateSea?.(dt);
        backdrop?.(dt, f.radius, f.warning);
        bumpers.forEach((m, i) => {
          const b = f.bumpers[i];
          m.visible = !!b;
          if (b) {
            m.position.set(b.x, 0.71, b.z);
            m.rotation.y = clock * 3;
          }
        });
        fruit.forEach((m, i) => {
          const b = f.fruit[i];
          m.visible = !!b && !b.wait;
          if (b) {
            m.position.set(b.x, 1 + 0.13 * Math.sin(clock * 4), b.z);
            m.rotation.y = clock * 2;
          }
        });
        const size = Math.max(4.45, f.radius + 1);
        camera.zoom = Math.min(
          camera.right / size,
          camera.top / (rapids ? size * 0.705 + 1.8 : size * 0.86 + 1.7),
        );
        if (rapids) {
          const offset = camera.right > camera.top ? size * 0.084 : 0;
          camera.position.y = 13 + offset;
          camera.position.z = 13 - offset;
          camera.updateMatrixWorld();
        }
        camera.updateProjectionMatrix();
        if (hit !== f.hits) {
          hit = f.hits;
          pulse = 0.42;
          assets.impact(3);
          ox = f.impactX;
          oz = f.impactZ;
        }
        pulse = Math.max(0, pulse - dt);
        camera.position.x = pulse * 0.34 * Math.sin(clock * 95);
        callout.visible = pulse > 0 && rapids;
        callout.position.set(ox, 2.5 + (1 - pulse) * 1.5, oz);
        callout.material.rotation = 0.17;
        bits.forEach((b, i) => {
          b.visible = pulse > 0;
          if (!b.visible) return;
          const d = (0.42 - pulse) * 5;
          b.position.set(
            ox + Math.cos(i * 2.4) * d,
            1 + Math.sin(d * 1.5) * (i % 4) * 0.42,
            oz + Math.sin(i * 2.4) * d,
          );
          b.rotation.x = clock * 8;
        });
        f.players.forEach((p, i) => {
          const { g, dark, halo, shield, tag, splash } = rigs[i];
          const falling = rapids && p.respawn > 0;
          const fall = 1.35 - p.respawn;
          splash.visible = falling && fall > 0.24;
          if (splash.visible) {
            splash.position.set(p.x * 1.14, -0.02, p.z * 1.14);
            splash.scale.setScalar(0.35 + fall * 1.22);
            splash.material.opacity = 1 - fall / 1.35;
          }
          const returning = !g.visible && p.alive && !falling;
          g.visible = (p.alive && !falling) || (falling && fall < 0.42);
          dark.visible = halo.visible = p.alive && !falling;
          tag.visible = rapids && dark.visible;
          if (returning) {
            g.position.x = p.x;
            g.position.z = p.z;
          }
          const a = first ? 1 : 1 - Math.exp(-dt * 22);
          const dx = p.x - g.position.x,
            dz = p.z - g.position.z;
          const speed = first ? 0 : Math.hypot(dx, dz);
          g.rotation.y +=
            ((speed > 0.04 ? Math.atan2(dx, Math.abs(dz) + 0.05) * 0.48 : 0) -
              g.rotation.y) *
            a;
          g.userData.animate(speed, dt);
          g.position.x += dx * a;
          g.position.z += dz * a;
          g.position.y = 0.24 + Math.abs(Math.sin(clock * 8 + i)) * 0.075;
          g.rotation.x = p.burst ? 0.28 : 0;
          if (rapids) {
            g.position.y += 0.09;
            dark.position.y = 0.32;
            halo.position.y = 0.34;
            tag.position.set(g.position.x, 4.2, g.position.z);
            const labelTop =
              ((4.2 - g.position.z - camera.position.y + camera.position.z) *
                0.707 *
                camera.zoom) /
              camera.top;
            if (
              labelTop > 0.61 &&
              (Math.abs(g.position.x) * camera.zoom) / camera.right < 0.25
            ) {
              tag.position.set(
                g.position.x +
                  ((g.position.x > 0 ? -1 : 1) * 3.28) / camera.zoom,
                2.6,
                g.position.z,
              );
            }
            tag.scale
              .set(4.57 * 0.85, 0.85, 1)
              .multiplyScalar(Math.min(1, 1.25 / camera.zoom));
            if (falling) {
              g.position.x = p.x * (1 + 0.42 * fall);
              g.position.z = p.z * (1 + 0.42 * fall);
              g.position.y = 0.3 + fall * 5 - 19 * fall * fall;
              g.rotation.x = fall * 6;
            } else if (p.grace > 0.77) g.position.y += (p.grace - 0.77) * 9;
          }
          shield.visible = p.alive && (p.guard > 0 || p.grace > 0);
          shield.position.set(g.position.x, 1.34, g.position.z);
          halo.material.color.set(
            p.power
              ? "#ffcf09"
              : p.stun
                ? "#ff3055"
                : p.id === net.me
                  ? "#ffffff"
                  : "#28214e",
          );
          halo.scale.setScalar(
            p.power ? 1.25 + 0.15 * Math.sin(clock * 12) : 1,
          );
          if (p.id === net.me) {
            arrow.visible = p.alive && !rapids;
            arrow.position.set(
              g.position.x,
              3.23 + Math.sin(clock * 5) * 0.12,
              g.position.z,
            );
          }
          for (const obj of [dark, halo]) {
            obj.position.x = g.position.x;
            obj.position.z = g.position.z;
          }
        });
        first = false;
      };
    },
    onInput(id, v) {
      sim?.onInput(id, v);
    },
    update(dt) {
      sim?.update(dt);
      if (frame) draw?.(dt, frame);
    },
    snapshot() {
      return sim!.snapshot();
    },
    receive(f) {
      frame = f;
    },
    getResults() {
      return sim?.getResults() ?? null;
    },
    dispose() {
      draw = undefined;
      sim = undefined;
      frame = undefined;
    },
  };
}
export default { options, create } satisfies Plugin;
