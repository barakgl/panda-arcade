import * as T from "three";
import { race, road, length, type RaceFrame } from "./rules";
import { valley } from "./valley";
import { car, canvasMap } from "../motors/model";
import { view } from "../../driving";
import { palette, type GameModule, type Plugin } from "../../types";
function create(): GameModule<RaceFrame> {
  let sim: ReturnType<typeof race> | undefined,
    frame: RaceFrame | undefined,
    draw: ((dt: number, f: RaceFrame) => void) | undefined;
  return {
    id: "race",
    title: "Panda Race",
    minPlayers: 2,
    maxPlayers: 8,
    init(ctx, assets, net, players) {
      if (net.authority) {
        sim = race(
          players.map((p) => p.id),
          players.filter((p) => p.bot).map((p) => p.id),
        );
        return;
      }
      if (!ctx || !assets) throw Error("Missing view");
      const { scene } = ctx,
        camera = ctx.perspective(60),
        me = players.findIndex((p) => p.id === net.me);
      const crates = valley(scene);
      const rigs = players.map((p, i) => {
        const rig = car(0, 30 + p.who, palette[i]);
        const shade = new T.Mesh(
          new T.CircleGeometry(1, 18),
          new T.MeshBasicMaterial({
            color: "#532112",
            transparent: true,
            opacity: 0.31,
          }),
        );
        shade.rotation.order = "YXZ";
        shade.rotation.x = -Math.PI / 2;
        shade.scale.set(1.45, 2.58, 1);
        const tag = new T.Sprite(
          new T.SpriteMaterial({
            map: canvasMap(320, 82, (g) => {
              g.fillStyle = "#182134df";
              g.beginPath();
              g.roundRect(0, 0, 320, 70, 22);
              g.fill();
              g.font = "900 47px Arial";
              g.fillStyle = "#fff";
              g.textAlign = "center";
              g.fillText(p.name.toUpperCase(), 160, 52, 302);
              g.beginPath();
              g.moveTo(144, 68);
              g.lineTo(176, 68);
              g.lineTo(160, 82);
              g.fill();
            }),
            transparent: true,
            depthWrite: false,
          }),
        );
        scene.add(shade, tag, rig.group);
        return { ...rig, shade, tag, dist: 0, lane: 0 };
      });
      const skin = canvasMap(128, 128, (g) => {
        g.fillStyle = "#91ce42";
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = "#146a3a";
        for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 7, 128);
      });
      const fruit = players.map(() => {
        const m = new T.Mesh(
          new T.SphereGeometry(0.9, 16, 14),
          new T.MeshStandardMaterial({ map: skin }),
        );
        scene.add(m);
        return m;
      });
      const dust = new T.InstancedMesh(
        new T.IcosahedronGeometry(1, 0),
        new T.MeshBasicMaterial({
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        }),
        32,
      );
      dust.frustumCulled = false;
      scene.add(dust);
      const motes = Array.from({ length: 32 }, () => ({ age: 2, x: 0, z: 0 })),
        temp = new T.Object3D();
      let index = 0,
        first = true,
        t = 0,
        zoom = 1,
        lastHit = 0;
      draw = (dt, f) => {
        const a = first ? 1 : 1 - Math.exp(-26 * dt);
        t += dt;
        crates.forEach((m, i) => {
          m.visible = f.waits[i] <= 0;
          m.rotation.y = t * 1.7;
          m.position.y = 1.4 + 0.19 * Math.sin(4 * t);
        });
        fruit.forEach((m, i) => {
          const b = f.melons[i];
          m.visible = !!b;
          if (b) {
            const pos = road(b.s, b.lane);
            m.position.set(pos.x, 0.99, pos.z);
            m.rotation.x -= dt * 11;
          }
        });
        f.players.forEach((p, i) => {
          const r = rigs[i];
          r.dist += (p.s - r.dist) * a;
          r.lane += (p.lane - r.lane) * a;
          const c = road(r.dist, r.lane);
          r.group.visible = r.shade.visible = !p.finished || i === me;
          r.group.position.set(c.x, 0.03, c.z);
          r.group.rotation.y =
            c.yaw - p.steer * (p.drift ? 0.48 : 0.16) + p.spin * 9;
          r.group.rotation.z = p.steer * (p.drift ? 0.064 : 0.018);
          r.shade.position.set(c.x, 0.084, c.z);
          r.shade.rotation.y = c.yaw;
          r.fires.forEach((m) => {
            m.visible = p.boost > 0;
            m.scale.z = 0.65 + 0.26 * Math.sin(t * 70);
          });
          r.wheels.forEach((m) => {
            m.rotation.x -= (p.speed * dt) / 0.44;
            if (m.position.z < 0) m.rotation.y = -p.steer * 0.38;
          });
          r.tag.position.set(c.x, 3.8, c.z);
          r.tag.visible =
            me !== i &&
            !p.finished &&
            camera.position.distanceTo(r.tag.position) < 51;
          const h = Math.max(
            0.85,
            0.048 * camera.position.distanceTo(r.tag.position),
          );
          r.tag.scale.set(3.9 * h, h, 1);
        });
        const p = f.players[me],
          rig = rigs[me];
        if ((p.hit || p.spin) && !lastHit) assets.impact(3);
        lastHit = p.hit || p.spin;
        if (Math.abs(p.speed) > 6) {
          const d = motes[index % 32];
          const pos = road(
            rig.dist - 1.6,
            rig.lane + (index % 2 ? 0.92 : -0.92),
          );
          d.age = 0;
          d.x = pos.x;
          d.z = pos.z;
          dust.setColorAt(
            index % 32,
            new T.Color(
              p.charge > 0.7 ? "#4ceaff" : p.drift ? "#ffbd2a" : "#f4d09d",
            ),
          );
          dust.instanceColor!.needsUpdate = true;
          index++;
        }
        motes.forEach((d, i) => {
          d.age += dt;
          temp.position.set(d.x, 0.27 + d.age, d.z);
          temp.scale.setScalar(d.age < 0.45 ? 0.105 + d.age * 0.68 : 0);
          temp.updateMatrix();
          dust.setMatrixAt(i, temp.matrix);
        });
        dust.instanceMatrix.needsUpdate = true;
        const tall = camera.aspect < 1;
        zoom += ([1.32, 1.65, 1][view] - zoom) * (first ? 1 : dt * 8);
        const dist = (tall ? 9 : 7.25) * zoom;
        const eye = road(rig.dist - dist, rig.lane * 0.72),
          aim = road(rig.dist + 8, rig.lane * 0.76);
        camera.position.set(eye.x, 3.65 + 5.6 * (zoom - 1), eye.z);
        camera.lookAt(aim.x, 1.34, aim.z);
        camera.fov +=
          ((tall ? 82 : 60) + (p.boost ? 6 : 0) - camera.fov) *
          (first ? 1 : dt * 6);
        camera.updateProjectionMatrix();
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
    receive(f) {
      frame = f;
    },
    snapshot() {
      return sim!.snapshot();
    },
    getResults() {
      return sim?.getResults() ?? null;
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
      id: "race",
      title: "Panda Race",
      description: "3 laps · Bamboo Valley",
      color: "#ffac56",
    },
  ],
} satisfies Plugin;
