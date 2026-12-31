import * as T from "three";
import { createGame } from "./rules";
import type { GameModule, Option, Plugin } from "../../types";
const options: Option[] = [
  {
    id: "lagoon",
    title: "Palm Lagoon",
    description: "Bamboo Bump · Classic",
    color: "#62e8ae",
  },
  {
    id: "rush",
    title: "Mango Rush",
    description: "Bamboo Bump · Rapid dash",
    color: "#ffbb49",
  },
  {
    id: "ice",
    title: "Frost Float",
    description: "Bamboo Bump · Slippery",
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
      camera.position.set(0, 13, 9);
      camera.lookAt(0, 0, 0);
      scene.background = new T.Color(
        config.id === "rush" ? 0x147894 : 0x10aac4,
      );
      const raft = new T.Group();
      scene.add(raft);
      const material = (color: string) => new T.MeshStandardMaterial({ color });
      const log = new T.CylinderGeometry(1, 1, 1, 10),
        paint = [material("#f3c276"), material("#ffda8d")];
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
      const water = new T.MeshBasicMaterial({ color: "#71e5e9" });
      const stripe = new T.Mesh(
        new T.RingGeometry(0.86, 0.88, 64),
        new T.MeshBasicMaterial({ color: "#fff2be" }),
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.y = 0.056;
      raft.add(stripe);
      const leaf = new T.SphereGeometry(1, 9, 6);
      const green = [material("#30d38f"), material("#ade746")];
      const rock = material("#407e93");
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + 0.35;
        const island = new T.Group();
        island.position.set(Math.sin(a) * 8.25, -0.67, Math.cos(a) * 8.25);
        scene.add(island);
        const stone = new T.Mesh(leaf, rock);
        stone.scale.set(1.16, 0.77, 1);
        island.add(stone);
        for (let j = 0; j < 4; j++) {
          const frond = new T.Mesh(leaf, green[j % 2]);
          frond.scale.set(0.28, 0.12, 1.08);
          frond.rotation.order = "YXZ";
          frond.rotation.y = j * 1.57 + i;
          frond.rotation.x = 0.36;
          frond.position.y = 0.85;
          frond.translateZ(-0.77);
          island.add(frond);
        }
      }
      const arrow = new T.Mesh(
        new T.ConeGeometry(0.23, 0.39, 4),
        new T.MeshBasicMaterial({ color: "#fff" }),
      );
      arrow.rotation.z = Math.PI;
      scene.add(arrow);
      const wave = new T.TorusGeometry(1, 0.018, 5, 32);
      for (let i = 0; i < 19; i++) {
        const w = new T.Mesh(wave, water);
        w.rotation.x = Math.PI / 2;
        w.position.set(
          Math.sin(i * 2.4) * (6 + (i % 4)),
          -0.6,
          Math.cos(i * 2.4) * (6 + (i % 5)),
        );
        scene.add(w);
      }
      const shadow = new T.MeshBasicMaterial({
        color: "#41212c",
        opacity: 0.23,
        transparent: true,
      });
      const circle = new T.CircleGeometry(0.5, 24);
      const rigs = players.map((p) => {
        const g = assets.character(p);
        g.scale.set(1.23, 1.13, 1.16);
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
        return { g, dark, halo };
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
        camera.zoom = 1 + Math.min(0.55, (5 - f.radius) * 0.17);
        camera.updateProjectionMatrix();
        if (hit !== f.hits) {
          hit = f.hits;
          pulse = 0.42;
          assets.impact(3);
          const closest = f.players
            .filter((p) => p.alive)
            .sort((a, b) => Number(b.burst) - Number(a.burst))[0];
          ox = closest?.x ?? 0;
          oz = closest?.z ?? 0;
        }
        pulse = Math.max(0, pulse - dt);
        camera.position.x = pulse * 0.34 * Math.sin(clock * 95);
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
          const { g, dark, halo } = rigs[i];
          g.visible = dark.visible = halo.visible = p.alive;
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
          g.rotation.x = p.burst ? 0.14 : 0;
          if (p.id === net.me) {
            arrow.visible = p.alive;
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
