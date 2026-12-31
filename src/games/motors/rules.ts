import type { Input } from "../../types";
export const W = 23,
  L = 34,
  goalWidth = 6.5,
  ballRadius = 1.55;
export const pads = [-1, 1].flatMap((s) =>
  [-22, -10, 0, 10, 22].map((z) => ({
    x: s * (z === 0 ? 18 : Math.abs(z) === 10 ? 8 : 16),
    z,
  })),
);
const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));
export function motors(ids: string[], bot?: string) {
  const players = ids.map((id, i) => ({
    id,
    team: i % 2,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    fuel: 100,
    boost: false,
    drift: false,
    steer: 0,
  }));
  const b = { x: 0, y: ballRadius, z: 0, vx: 0, vy: 0, vz: 0 };
  const points = [0, 0],
    cool = pads.map(() => 0),
    inputs = new Map<string, Input>(),
    jumps = new Set<string>();
  let ticks = 7200,
    hits = 0,
    goal = 0,
    pause = 0;
  function kickoff() {
    const n = points[0] + points[1];
    Object.assign(b, {
      x: [0, -4, 5, -6, 3][n % 5],
      y: ballRadius,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
    });
    players.forEach((p, i) => {
      const s = p.team ? -1 : 1;
      const lane = Math.floor(i / 2);
      p.x = [0, -9, 9, 0][lane] * s;
      p.z = (lane === 3 ? 26 : lane === 0 ? 14 : 19) * s;
      p.yaw = Math.atan2(p.x, p.z);
      p.vx = p.vy = p.vz = p.y = p.steer = 0;
      p.boost = p.drift = false;
      p.fuel = 100;
    });
    cool.fill(0);
    jumps.clear();
    goal = 0;
  }
  kickoff();
  function onInput(id: string, v: Input) {
    if (v[3] && !inputs.get(id)?.[3]) jumps.add(id);
    inputs.set(id, v);
  }
  function update(dt: number) {
    if (ticks <= 0) return;
    ticks--;
    if (pause > 0) {
      if (--pause === 0) kickoff();
      return;
    }
    for (let i = 0; i < cool.length; i++) cool[i] = Math.max(0, cool[i] - dt);
    for (const p of players) {
      let [steer, axis, boost, , drift] = inputs.get(p.id) ?? [0, 0, 0];
      if (p.id === bot) {
        const side = p.team ? 1 : -1;
        const near = Math.hypot(b.x - p.x, b.z - p.z);
        const offset = near > 5 ? 3.5 : 0;
        const target = Math.atan2(
          p.x - b.x - b.vx * 0.18,
          p.z - b.z + side * offset - b.vz * 0.18,
        );
        const difference = p.yaw - target;
        const err = Math.atan2(Math.sin(difference), Math.cos(difference));
        steer = clamp(err * 2.4, 1);
        axis = Math.abs(err) > 1.1 ? -0.3 : -0.87;
        drift = Number(Math.abs(err) > 1.3);
        boost = Number(Math.abs(err) < 0.22 && near < 7 && Math.abs(b.z) > 2);
        if (near < 4 && b.y > 2.6) jumps.add(p.id);
      }
      p.steer = steer;
      const jump = jumps.delete(p.id);
      if (jump && p.y === 0) p.vy = 10;
      p.vy -= 24 * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
      if (!p.y) p.vy = 0;
      p.boost = !!boost && p.fuel > 0;
      p.drift = !!drift && !p.y;
      if (p.boost) p.fuel = Math.max(0, p.fuel - dt * 27);
      const speed = Math.hypot(p.vx, p.vz);
      const reverse = -Math.sin(p.yaw) * p.vx - Math.cos(p.yaw) * p.vz < -1;
      p.yaw -=
        steer *
        (reverse ? -1 : 1) *
        (p.y ? 1.3 : p.drift ? 3.65 : 2.35) *
        dt *
        Math.min(1, 0.52 + speed * 0.13);
      const x = -Math.sin(p.yaw),
        z = -Math.cos(p.yaw);
      let forward = p.vx * x + p.vz * z,
        slide = p.vx * z - p.vz * x;
      forward += ((p.boost ? 38 : 0) - axis * (p.y ? 3 : 24)) * dt;
      forward = clamp(
        forward * Math.exp(-dt * (axis || p.boost ? 0.73 : 2.35)),
        p.boost ? 32 : Math.max(20, speed - 17 * dt),
      );
      forward = Math.max(-10, forward);
      slide *= Math.exp(-dt * (p.y ? 0.4 : p.drift ? 1.65 : 13));
      p.vx = x * forward + z * slide;
      p.vz = z * forward - x * slide;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      pads.forEach((pad, i) => {
        if (
          !cool[i] &&
          p.y < 0.8 &&
          p.fuel < 99 &&
          Math.hypot(p.x - pad.x, p.z - pad.z) < 2
        ) {
          p.fuel = Math.min(100, p.fuel + 45);
          cool[i] = 5;
        }
      });
    }
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      for (const q of players.slice(i + 1)) {
        const dx = q.x - p.x,
          dz = q.z - p.z,
          d = Math.hypot(dx, dz);
        if (d >= 2.85 || Math.abs(p.y - q.y) > 1.45) continue;
        const x = d ? dx / d : 1,
          z = d ? dz / d : 0,
          h = (2.85 - d) / 2;
        const impulse =
          Math.max(0, (p.vx - q.vx) * x + (p.vz - q.vz) * z) * 0.73;
        p.x -= x * h;
        p.z -= z * h;
        q.x += x * h;
        q.z += z * h;
        p.vx -= x * impulse;
        p.vz -= z * impulse;
        q.vx += x * impulse;
        q.vz += z * impulse;
      }
      if (Math.abs(p.x) > W - 1.6) {
        p.x = clamp(p.x, W - 1.6);
        p.vx *= -0.38;
      }
      if (Math.abs(p.z) > L - 1.6) {
        p.z = clamp(p.z, L - 1.6);
        p.vz *= -0.38;
      }
      // Two overlapping spheres give the hatchback a longer nose and tail.
      for (const end of [-0.89, 0.89]) {
        const dx = b.x - p.x + end * Math.sin(p.yaw),
          dz = b.z - p.z + end * Math.cos(p.yaw),
          dy = b.y - p.y - 0.94;
        const d = Math.hypot(dx, dy, dz) || 0.001;
        if (d >= ballRadius + 1.07) continue;
        const x = dx / d,
          z = dz / d,
          y = dy / d,
          h = ballRadius + 1.07 - d;
        b.x += x * h;
        b.y += y * h;
        b.z += z * h;
        const rel = x * (p.vx - b.vx) + z * (p.vz - b.vz) + y * (p.vy - b.vy);
        if (rel <= 0) continue;
        const force = Math.min(50, rel * 1.29 + 3);
        b.vx += x * force;
        b.vz += z * force;
        b.vy += y * force;
        p.vx -= x * force * 0.21;
        p.vz -= z * force * 0.21;
        hits++;
      }
    }
    b.vy -= 21 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const drag = Math.exp(-dt * (b.y <= ballRadius ? 0.64 : 0.22));
    b.vx *= drag;
    b.vz *= drag;
    if (b.y < ballRadius) {
      b.y = ballRadius;
      b.vy = b.vy < -1 ? -b.vy * 0.69 : 0;
    }
    if (b.y > 14) {
      b.y = 14;
      b.vy = -Math.abs(b.vy) * 0.75;
    }
    if (Math.abs(b.x) > W - ballRadius) {
      b.x = clamp(b.x, W - ballRadius);
      b.vx = -Math.sign(b.x) * Math.abs(b.vx) * 0.83;
    }
    if (Math.abs(b.z) > L - ballRadius) {
      if (
        Math.abs(b.x) < goalWidth - ballRadius * 0.65 &&
        b.y < 6.2 - ballRadius * 0.6
      ) {
        if (Math.abs(b.z) >= L) {
          goal = Math.sign(b.z);
          points[goal < 0 ? 0 : 1]++;
          pause = 114;
        }
      } else {
        b.z = clamp(b.z, L - ballRadius);
        b.vz = -Math.sign(b.z) * Math.abs(b.vz) * 0.82;
      }
    }
  }
  function outcome() {
    const winner = points[0] === points[1] ? -1 : Number(points[1] > points[0]);
    return {
      winners: players.filter((p) => p.team === winner).map((p) => p.id),
      summary:
        (winner < 0 ? "Draw" : winner ? "Blue wins" : "Red wins") +
        " · " +
        points.join("–"),
      goals: Object.fromEntries(players.map((p) => [p.id, points[p.team]])),
    };
  }
  return {
    onInput,
    update,
    outcome,
    getResults: () =>
      ticks
        ? null
        : [...players]
            .sort((a, b) => points[b.team] - points[a.team])
            .map((p) => p.id),
    snapshot: () => ({
      players: players.map(
        ({ id, x, y, z, yaw, boost, drift, fuel, team, steer }) => ({
          id,
          x,
          y,
          z,
          yaw,
          boost,
          drift,
          fuel,
          team,
          steer,
        }),
      ),
      points: [...points],
      teams: true,
      seconds: Math.ceil(ticks / 60),
      goal,
      hits,
      ball: { ...b },
      cool: [...cool],
    }),
  };
}
export type MotorFrame = ReturnType<ReturnType<typeof motors>["snapshot"]>;
