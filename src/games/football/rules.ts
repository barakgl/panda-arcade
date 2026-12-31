import type { Input } from "../../types";
export const pads = [-5.45, 5.45];
export function football(ids: string[], bot?: string) {
  const teams = ids.length === 2 || ids.length === 4;
  const points = Array(teams ? 2 : ids.length).fill(0) as number[];
  const players = ids.map((id, i) => ({
    id,
    team: teams ? i % 2 : i,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    cool: 0,
    boost: 0,
    dash: 0,
    charge: 0,
    aimX: 0,
    aimZ: -1,
  }));
  const ball = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, spin: 0 };
  const inputs = new Map<string, Input>();
  let owner = "",
    lock = 0;
  let time = 120,
    pause = 0,
    last = -1,
    goal = 0,
    hits = 0;
  function reset() {
    Object.assign(ball, { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, spin: 0 });
    players.forEach((p, i) => {
      const a = (i * 2 * Math.PI) / ids.length;
      p.x = teams ? (ids.length === 2 ? 0 : i < 2 ? -2 : 2) : 4 * Math.sin(a);
      p.z = teams ? (i % 2 ? -5 : 5) : 5 * Math.cos(a);
      p.charge = 0;
      p.aimX = 0;
      p.aimZ = p.z > 0 ? -1 : 1;
      p.vx = p.vz = p.dash = p.cool = p.boost = 0;
    });
    owner = "";
    lock = 0;
    last = -1;
  }
  reset();
  function update(dt: number) {
    if (!time) return;
    time = time <= dt + 1e-9 ? 0 : time - dt;
    if (pause > 0) {
      pause = Math.max(0, pause - dt);
      if (!pause) reset();
      return;
    }
    const b = ball;
    lock = Math.max(0, lock - dt);
    for (const p of players) {
      let [x, z, d, hold] = inputs.get(p.id) ?? [0, 0, 0];
      if (p.id === bot) {
        x = b.x - p.x;
        z = b.z - p.z - (Math.abs(x) > 0.65 ? 1 : 0);
        d = Number(Math.hypot(x, z) < 1.9 && z > 0);
      }
      const mag = Math.max(1, Math.hypot(x, z));
      x /= mag;
      z /= mag;
      if (Math.hypot(x, z) > 0.15) {
        const m = Math.hypot(x, z);
        p.aimX = x / m;
        p.aimZ = z / m;
      }
      p.cool = Math.max(0, p.cool - dt);
      p.boost = Math.max(0, p.boost - dt);
      p.dash = Math.max(0, p.dash - dt);
      if (pads.some((cx) => Math.hypot(cx - p.x, p.z) < 0.72)) p.boost = 1.1;
      if (d && !p.cool) {
        p.dash = 0.16;
        p.cool = 1.45;
        if (!x && !z) {
          x = b.x - p.x;
          z = b.z - p.z;
          const len = Math.hypot(x, z) || 1;
          x /= len;
          z /= len;
        }
        p.vx = x * 13;
        p.vz = z * 13;
      }
      if (d) inputs.set(p.id, [x, z, 0, hold]);
      if (!p.dash) {
        const speed =
          owner === p.id ? 4.4 : p.boost ? 10 : p.id === bot ? 5.2 : 6.5;
        p.vx += (x * speed - p.vx) * dt * 12;
        p.vz += (z * speed - p.vz) * dt * 12;
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
    }
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      for (const q of players.slice(i + 1)) {
        const dx = q.x - p.x,
          dz = q.z - p.z,
          r = Math.hypot(dx, dz);
        if (r >= 1) continue;
        const x = r ? dx / r : 1,
          z = r ? dz / r : 0,
          h = (1 - r) / 2;
        p.x -= x * h;
        p.z -= z * h;
        q.x += x * h;
        q.z += z * h;
        const push = Math.max(0, (p.vx - q.vx) * x + (p.vz - q.vz) * z) * 0.72;
        p.vx -= push * x;
        p.vz -= push * z;
        q.vx += push * x;
        q.vz += push * z;
      }
      p.x = Math.max(-7.2, Math.min(7.2, p.x));
      p.z = Math.max(-10.7, Math.min(10.7, p.z));
    }
    const carrier = players.find((p) => p.id === owner);
    if (carrier) {
      const thief = players.find(
        (p) =>
          p !== carrier &&
          p.dash &&
          (!teams || carrier.team !== p.team) &&
          Math.hypot(p.x - carrier.x, p.z - carrier.z) < 1.7,
      );
      if (thief) {
        carrier.charge = 0;
        owner = "";
        last = thief.team;
        hits++;
        lock = 0.18;
        b.vx = thief.aimX * 14;
        b.vz = thief.aimZ * 14;
        b.vy = 3;
      } else {
        const p = carrier;
        b.x = Math.max(-7, Math.min(7, p.x + p.aimX * 1.12));
        b.z = Math.max(-10.45, Math.min(10.45, p.z + p.aimZ * 1.12));
        if (inputs.get(p.id)?.[3] && !p.dash && p.charge < 1.65) {
          p.charge += dt;
          return;
        }
        const power = Math.min(1, p.charge / 0.95);
        let force = p.dash ? 26 : 11 + power * 14;
        // A quick release aimed toward a partner leads their run.
        const partner =
          teams && players.find((q) => q !== p && q.team === p.team);
        if (partner && p.charge < 0.35 && !p.dash) {
          const dx = partner.x - b.x,
            dz = partner.z - b.z;
          const distance = Math.hypot(dx, dz);
          if (distance > 1.5 && (dx * p.aimX + dz * p.aimZ) / distance > 0.65) {
            const lead = Math.min(0.45, distance / 15);
            const ax = dx + partner.vx * lead,
              az = dz + partner.vz * lead;
            const len = Math.hypot(ax, az) || 1;
            p.aimX = ax / len;
            p.aimZ = az / len;
            force = Math.min(22, 7 + distance * 0.85);
          }
        }
        b.vx = p.aimX * force;
        b.vz = p.aimZ * force;
        b.vy = power * 7;
        owner = "";
        lock = 0.12;
        p.charge = 0;
        hits++;
      }
    }
    for (const p of players) {
      if (lock) break;
      const dx = b.x - p.x,
        dz = b.z - p.z,
        r = Math.hypot(dx, dz);
      if (
        inputs.get(p.id)?.[3] &&
        !p.dash &&
        r < 1.55 &&
        b.y < 0.9 &&
        Math.hypot(b.vx, b.vz) < 16
      ) {
        owner = p.id;
        last = p.team;
        p.charge = dt;
        b.vx = b.vz = b.vy = b.y = b.spin = 0;
        return;
      }
      if (r > 1.15 || b.y > 1.3) continue;
      const x = r ? dx / r : 0,
        z = r ? dz / r : 1;
      b.x = p.x + 1.155 * x;
      b.z = p.z + 1.155 * z;
      const rel = (p.vx - b.vx) * x + (p.vz - b.vz) * z;
      if (rel < 0) continue;
      last = p.team;
      hits++;
      const force = p.dash ? 23 : p.boost ? 19 : Math.min(16, 8 + 0.85 * rel);
      b.vx = x * force;
      b.vz = z * force;
      b.spin = (p.vx * z - p.vz * x) * 0.14;
      b.vy = p.dash ? 6 : 3;
    }
    const vx = b.vx;
    b.vx += (b.spin * b.vz - b.vx * 0.63) * dt;
    b.vz += (-b.spin * vx - b.vz * 0.63) * dt;
    b.spin *= 1 - dt * 2;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.vy -= 18 * dt;
    b.y += b.vy * dt;
    if (b.y < 0) {
      b.y = 0;
      b.vy = b.vy < -1 ? -b.vy * 0.54 : 0;
    }
    if (Math.abs(b.x) > 7.05) {
      b.x = Math.sign(b.x) * 7.05;
      b.vx = -Math.sign(b.x) * Math.abs(b.vx) * 0.86;
    }
    if (Math.abs(b.z) > 10.55) {
      if (Math.abs(b.x) < 2.45 && last >= 0) {
        if (Math.abs(b.z) >= 11.2) {
          points[teams ? (b.z < 0 ? 0 : 1) : last]++;
          pause = 1.45;
          goal = Math.sign(b.z);
        }
      } else {
        b.z = Math.sign(b.z) * 10.55;
        b.vz = -Math.sign(b.z) * Math.abs(b.vz) * 0.86;
      }
    }
  }
  function outcome() {
    const best = Math.max(...points),
      winner =
        points.indexOf(best) === points.lastIndexOf(best)
          ? points.indexOf(best)
          : -1;
    return {
      winners: players.filter((p) => p.team === winner).map((p) => p.id),
      summary: teams
        ? (winner < 0 ? "Draw" : winner ? "Blue wins" : "Red wins") +
          " · " +
          points.join("–")
        : winner < 0
          ? "Draw · " + best
          : "",
      goals: Object.fromEntries(players.map((p) => [p.id, points[p.team]])),
    };
  }
  return {
    update,
    outcome,
    onInput(id: string, v: Input) {
      inputs.set(id, v);
    },
    getResults: () =>
      time > 0
        ? null
        : [...players]
            .sort((a, b) => points[b.team] - points[a.team])
            .map((p) => p.id),
    snapshot: () => ({
      players: players.map(
        ({ id, x, z, cool, team, boost, aimX, aimZ, charge }) => ({
          aimX,
          aimZ,
          charge,
          id,
          x,
          z,
          cool,
          team,
          boost,
        }),
      ),
      ball: { ...ball },
      owner,
      seconds: Math.ceil(time),
      points: [...points],
      teams,
      hits,
      goal: pause ? goal : 0,
    }),
  };
}
