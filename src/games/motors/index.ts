import { view } from "../../driving";
import * as T from "three";
import type { GameModule, Plugin } from "../../types";
import { motors, ballRadius, type MotorFrame } from "./rules";
import { stadium } from "./stadium";
import { car, teams, canvasMap } from "./model";

function create(): GameModule<MotorFrame> {
  let sim: ReturnType<typeof motors> | undefined,
    frame: MotorFrame | undefined,
    draw: ((dt: number, f: MotorFrame) => void) | undefined;
  return {
    id: "motors",
    title: "Hatchback Football",
    minPlayers: 2,
    maxPlayers: 8,
    init(ctx, assets, net, players) {
      if (net.authority) {
        sim = motors(
          players.map((p) => p.id),
          players.find((p) => p.bot)?.id,
        );
        return;
      }
      if (!ctx || !assets) throw Error("Missing view");
      const { scene } = ctx,
        camera = ctx.perspective(62);
      const pads = stadium(scene);
      const shade = canvasMap(128, 128, (g) => {
        const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, "#051018df");
        gradient.addColorStop(0.58, "#0718238f");
        gradient.addColorStop(1, "#07182300");
        g.fillStyle = gradient;
        g.fillRect(0, 0, 128, 128);
      });
      function shadow(w: number, h: number) {
        const m = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({
            map: shade,
            transparent: true,
            depthWrite: false,
          }),
        );
        m.rotation.order = "YXZ";
        m.rotation.x = -Math.PI / 2;
        scene.add(m);
        return m;
      }
      const rigs = players.map((p, i) => {
        const rig = car(i % 2, 30 + p.who);
        scene.add(rig.group);
        const name = new T.Sprite(
          new T.SpriteMaterial({
            map: canvasMap(384, 96, (g) => {
              g.fillStyle = "#0b172ade";
              g.beginPath();
              g.roundRect(4, 3, 376, 78, 23);
              g.fill();
              g.fillStyle = i % 2 ? "#76cfff" : "#ff8981";
              g.font = "900 55px Arial";
              g.textAlign = "center";
              g.fillText(p.name.toUpperCase(), 192, 62, 352);
              g.beginPath();
              g.moveTo(175, 81);
              g.lineTo(209, 81);
              g.lineTo(192, 96);
              g.fill();
            }),
            transparent: true,
            depthWrite: false,
          }),
        );
        name.visible = p.id !== net.me;
        scene.add(name);
        return { ...rig, name, shade: shadow(3.85, 6) };
      });
      const ball = new T.Mesh(
        new T.SphereGeometry(ballRadius, 32, 24),
        new T.MeshStandardMaterial({ color: "#fffffa" }),
      );
      scene.add(ball);
      const verts = new T.IcosahedronGeometry(ballRadius + 0.008);
      const attr = verts.getAttribute("position"),
        seen = new Set<string>();
      const patch = new T.CircleGeometry(0.555, 5),
        black = new T.MeshStandardMaterial({ color: "#101721" });
      for (let i = 0; i < attr.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(attr, i),
          key = v.toArray().join();
        if (seen.has(key)) continue;
        seen.add(key);
        const m = new T.Mesh(patch, black);
        m.position.copy(v);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), v.normalize());
        ball.add(m);
      }
      verts.dispose();
      const ballShade = shadow(4.3, 4.3);
      const marker = new T.Mesh(
        new T.RingGeometry(1.74, 1.84, 48),
        new T.MeshBasicMaterial({
          color: "white",
          transparent: true,
          opacity: 0.68,
        }),
      );
      marker.rotation.x = -Math.PI / 2;
      scene.add(marker);
      const sparks = Array.from({ length: 32 }, (_, i) => {
        const m = new T.Mesh(
          new T.BoxGeometry(0.13, 0.43, 0.12),
          new T.MeshBasicMaterial({
            color: ["#ffcd43", "#ffffff", ...teams][i % 4],
          }),
        );
        scene.add(m);
        return m;
      });
      const smoke = new T.InstancedMesh(
        new T.SphereGeometry(1, 6, 5),
        new T.MeshBasicMaterial({
          color: "#dfedff",
          transparent: true,
          opacity: 0.21,
          depthWrite: false,
        }),
        32,
      );
      scene.add(smoke);
      const dust = Array.from({ length: 32 }, () => ({
        pos: new T.Vector3(),
        age: 1,
      }));
      const puff = new T.Object3D();
      let emit = 0;
      const me = players.findIndex((p) => p.id === net.me);
      let zoom = 1,
        chaseOffset = 0.18,
        time = 0,
        first = true,
        yaw = 0,
        hit = 0,
        burst = 1,
        score = 0;
      const origin = new T.Vector3();
      draw = (dt, f) => {
        time += dt;
        const a = first ? 1 : 1 - Math.exp(-26 * dt);
        const b = f.ball;
        if (!first) {
          ball.rotateOnWorldAxis(
            new T.Vector3(1, 0, 0),
            (b.vz * dt) / ballRadius,
          );
          ball.rotateOnWorldAxis(
            new T.Vector3(0, 0, 1),
            (-b.vx * dt) / ballRadius,
          );
        }
        ball.position.lerp(new T.Vector3(b.x, b.y, b.z), a);
        marker.position.set(ball.position.x, 0.025, ball.position.z);
        ballShade.position.copy(marker.position);
        if (hit !== f.hits || score !== f.goal) {
          hit = f.hits;
          score = f.goal;
          if (score || !first) {
            origin.copy(ball.position);
            burst = 0;
            assets.impact(score ? 5 : 2);
          }
        }
        burst += dt;
        sparks.forEach((m, i) => {
          m.visible = burst < (score ? 1.4 : 0.42);
          if (!m.visible) return;
          m.position.copy(origin);
          m.position.x += Math.cos(i * 2.4) * burst * ((i % 8) + 4);
          m.position.z += Math.sin(i * 2.4) * burst * 6;
          m.position.y +=
            burst * ((i % 6) + (score ? 8 : 1)) - 9 * burst * burst;
          m.rotation.set(time * 8, i, burst * 12);
        });
        pads.forEach(({ ring, crystal }, i) => {
          ring.visible = crystal.visible = !f.cool[i];
          crystal.rotation.y = time * 3;
          crystal.position.y = 0.82 + 0.15 * Math.sin(time * 4);
        });
        f.players.forEach((p, i) => {
          const { group, wheels, fires, shade, name } = rigs[i],
            o = group.position;
          const speed = Math.hypot(p.x - o.x, p.z - o.z);
          o.lerp(new T.Vector3(p.x, p.y, p.z), a);
          group.rotation.order = "YXZ";
          group.rotation.y += angle(p.yaw - group.rotation.y) * a;
          group.rotation.x = 0.08 * p.y;
          group.rotation.z = p.steer * (p.drift ? 0.09 : 0.035);
          shade.position.set(o.x, 0.017, o.z);
          shade.rotation.y = group.rotation.y;
          wheels.forEach((m) => {
            m.rotation.x -= (speed * a) / 0.44;
            if (m.position.z < 0) m.rotation.y = -p.steer * 0.47;
          });
          fires.forEach((m) => {
            m.visible = p.boost;
            m.scale.z = 0.75 + 0.24 * Math.sin(time * 70);
          });
          name.position.set(o.x, o.y + 3.5, o.z);
          const h = Math.max(0.7, camera.position.distanceTo(o) * 0.043);
          name.scale.set(4 * h, h, 1);
        });
        const focus = rigs[me].group.position,
          p = f.players[me];
        if (p.drift && Math.hypot(p.x - focus.x, p.z - focus.z) > 0.15) {
          const d = dust[emit++ % dust.length];
          d.age = 0;
          const side = emit % 2 ? 0.87 : -0.87;
          d.pos.set(
            focus.x + 1.3 * Math.sin(p.yaw) + side * Math.cos(p.yaw),
            0.27,
            focus.z + 1.3 * Math.cos(p.yaw) - side * Math.sin(p.yaw),
          );
        }
        dust.forEach((d, i) => {
          d.age += dt;
          d.pos.y += dt * 0.5;
          puff.position.copy(d.pos);
          puff.scale.setScalar(d.age < 0.48 ? 0.15 + d.age : 0);
          puff.updateMatrix();
          smoke.setMatrixAt(i, puff.matrix);
        });
        smoke.frustumCulled = false;
        smoke.instanceMatrix.needsUpdate = true;
        const portrait = camera.aspect < 1;
        zoom += ([1.4, 1.83, 1][view] - zoom) * (first ? 1 : dt * 7);
        const fov = (portrait ? 83 : 58) + (p.boost ? 4 : 0);
        camera.fov += (fov - camera.fov) * (first ? 1 : dt * 7);
        camera.updateProjectionMatrix();
        yaw += angle(p.yaw - yaw) * (first ? 1 : 1 - Math.exp(-dt * 9));
        const velocity = Math.hypot(focus.x - p.x, focus.z - p.z);
        const offset = portrait
          ? 0
          : p.drift
            ? p.steer * 0.44
            : 0.18 * Math.max(0, 1 - velocity * 2.8);
        chaseOffset += (offset - chaseOffset) * (first ? 1 : dt * 3.9);
        const dx = Math.sin(yaw + chaseOffset),
          dz = Math.cos(yaw + chaseOffset),
          dist = (portrait ? 8.7 : 7.45) * zoom;
        camera.position.set(
          focus.x + dx * dist,
          3.85 + (zoom - 1) * 6.4 + focus.y * 0.5,
          focus.z + dz * dist,
        );
        const ballAlong = (focus.x - b.x) * dx + (focus.z - b.z) * dz;
        const lift =
          ballAlong > 0
            ? Math.max(0, b.y - 3) * Math.min(0.74, 7 / Math.max(1, ballAlong))
            : 0;
        camera.lookAt(
          focus.x - Math.sin(yaw) * (5 * zoom),
          1.15 + focus.y * 0.5 + lift,
          focus.z - Math.cos(yaw) * (5 * zoom),
        );
        first = false;
      };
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
    onInput(id, v) {
      sim?.onInput(id, v);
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
function angle(v: number) {
  return Math.atan2(Math.sin(v), Math.cos(v));
}
export default {
  create,
  options: [
    {
      id: "motors",
      title: "Hatchback Football",
      description: "Drive · Boost · Jump",
      color: "#ff936c",
    },
  ],
} satisfies Plugin;
