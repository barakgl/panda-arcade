import type { Input } from "../../types";
export function createGame(
  ids: string[],
  mode = "lagoon",
  bots: string[] = [],
) {
  let time = 0,
    hits = 0,
    freeze = 0,
    results: string[] | null = null;
  const rapids = mode === "lagoon";
  const start = mode === "rush" ? 7.6 : 8.5;
  const duration = mode === "rush" ? 38 : 55;
  const guardPress = new Set<string>();
  const inputs = new Map<string, Input>(),
    out: string[] = [];
  const players = ids.map((id, i) => {
    const a = (2 * Math.PI * i) / ids.length;
    return {
      id,
      x: Math.sin(a) * start * 0.57,
      z: Math.cos(a) * start * 0.57,
      vx: 0,
      vz: 0,
      cool: 0,
      burst: 0,
      alive: true,
      lives: rapids ? 3 : 1,
      respawn: 0,
      grace: 0,
      spawn: a,
      guard: 0,
      guardCool: 0,
      guardHeld: false,
      power: 0,
      stun: 0,
    };
  });
  let radius = start,
    angle = 0,
    impactX = 0,
    impactZ = 0;
  function impact(x: number, z: number) {
    hits++;
    impactX = x;
    impactZ = z;
  }
  const bumpers = Array.from({ length: mode === "rush" ? 3 : 2 }, () => ({
    x: 0,
    z: 0,
  }));
  const fruit = [-1, 1].map((side) => ({
    x: side * start * 0.69,
    z: 0,
    side,
    wait: 0,
  }));
  function layout() {
    bumpers.forEach((b, i) => {
      const a = angle + (i * 2 * Math.PI) / bumpers.length;
      b.x = radius * 0.36 * Math.cos(a);
      b.z = radius * 0.36 * Math.sin(a);
    });
    for (const f of fruit) {
      f.x = f.side * radius * 0.72 * Math.cos(angle * 0.37);
      f.z = -f.side * radius * 0.72 * Math.sin(angle * 0.37);
    }
  }
  layout();
  const distance = (p: (typeof players)[number]) => Math.hypot(p.x, p.z);
  return {
    onInput(id: string, input: Input) {
      if (!ids.includes(id)) return;
      if (input[3] && !inputs.get(id)?.[3]) guardPress.add(id);
      inputs.set(id, input);
    },
    update(dt: number) {
      if (results) return;
      if (freeze > 0) {
        freeze -= dt;
        return;
      }
      time += dt;
      radius =
        start - (start - 1.05) * Math.pow(Math.min(1, time / duration), 1.45);
      angle +=
        dt *
        (mode === "rush" ? 1.15 : mode === "ice" ? -0.56 : 0.74) *
        (1 + (time / duration) * 0.6);
      layout();
      for (const f of fruit) f.wait = Math.max(0, f.wait - dt);
      if (rapids) {
        radius =
          start - 0.012 * time - Math.min(4, Math.floor(time / 11)) * 1.3;
        for (const p of players) {
          p.grace = Math.max(0, p.grace - dt);
          if (!p.respawn) continue;
          p.respawn = Math.max(0, p.respawn - dt);
          if (!p.respawn && p.alive) {
            p.x = Math.sin(p.spawn) * radius * 0.42;
            p.z = Math.cos(p.spawn) * radius * 0.42;
            p.grace = 1;
            p.guardCool = p.cool = 0;
            guardPress.delete(p.id);
          }
        }
      }
      const alive = players.filter((p) => p.alive && !p.respawn);
      for (const p of alive) {
        let [x, z, dash, guard] = inputs.get(p.id) ?? [0, 0, 0];
        if (bots.includes(p.id)) {
          const q = alive.find((q) => q !== p);
          guard = Number(!!q?.burst && Math.hypot(q.x - p.x, q.z - p.z) < 2.8);
          x = (q?.x ?? 0) - p.x * 1.4;
          z = (q?.z ?? 0) - p.z * 1.4;
          dash = Number(Math.hypot(x, z) < 2.3 && Math.sin(time * 3) > 0.1);
        }
        const norm = Math.max(1, Math.hypot(x, z));
        x /= norm;
        z /= norm;
        p.cool = Math.max(0, p.cool - dt);
        p.burst = Math.max(0, p.burst - dt);
        p.stun = Math.max(0, p.stun - dt);
        p.guard = Math.max(0, p.guard - dt);
        p.guardCool = Math.max(0, p.guardCool - dt);
        p.power = Math.max(0, p.power - dt);
        const pressed = guardPress.delete(p.id);
        if (
          (pressed || guard) &&
          !p.guardHeld &&
          !p.guardCool &&
          !p.burst &&
          !p.stun
        ) {
          p.guard = 0.58;
          p.guardCool = 2.6;
          p.vx *= 0.1;
          p.vz *= 0.1;
        }
        p.guardHeld = !!guard;
        if (p.stun || p.guard) {
          if (dash) inputs.set(p.id, [x, z, 0, guard]);
          x = z = dash = 0;
        }
        if (dash && !p.cool && x * x + z * z > 0.01) {
          p.vx += x * (p.power ? 16 : 12);
          p.vz += z * (p.power ? 16 : 12);
          p.burst = 0.2;
          p.cool = p.power ? 0.48 : mode === "rush" ? 0.82 : 1.55;
        }
        if (dash) inputs.set(p.id, [x, z, 0, guard]);
        const friction = mode === "ice" ? 2.1 : 4.1;
        const drag = Math.exp(-friction * dt);
        p.vx = p.vx * drag + x * 5.8 * (1 - drag);
        p.vz = p.vz * drag + z * 5.8 * (1 - drag);
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        if (!rapids && radius > 3.4) {
          for (const f of fruit)
            if (!f.wait && Math.hypot(f.x - p.x, f.z - p.z) < 0.96) {
              f.wait = mode === "rush" ? 4 : 7;
              p.power = 4;
              p.cool = 0;
            }
          for (const b of bumpers) {
            const dx = p.x - b.x,
              dz = p.z - b.z,
              r = Math.hypot(dx, dz);
            if (r >= 1.22) continue;
            const nx = r ? dx / r : 1,
              nz = r ? dz / r : 0;
            p.x = b.x + nx * 1.24;
            p.z = b.z + nz * 1.24;
            if (!p.guard) {
              const speed = p.burst ? 16 : 10;
              p.vx = nx * speed;
              p.vz = nz * speed;
              impact(p.x, p.z);
            }
          }
        }
      }
      for (let i = 0; i < alive.length; i++)
        for (const q of alive.slice(i + 1)) {
          const p = alive[i],
            dx = q.x - p.x,
            dz = q.z - p.z,
            d = Math.hypot(dx, dz);
          if (p.grace || q.grace || d >= 1.08) continue;
          const x = d ? dx / d : 1,
            z = d ? dz / d : 0,
            k = (1.08 - d) / 2;
          p.x -= x * k;
          p.z -= z * k;
          q.x += x * k;
          q.z += z * k;
          const approach = (p.vx - q.vx) * x + (p.vz - q.vz) * z;
          if (approach <= 0) continue;
          if (p.guard || q.guard) {
            if (!p.guard || !q.guard) {
              const target = p.guard ? q : p,
                sign = p.guard ? 1 : -1;
              const force = Math.max(11, approach * 1.35);
              target.vx = x * sign * force;
              target.vz = z * sign * force;
              target.stun = 0.28;
              target.burst = 0;
              impact(p.x, p.z);
              freeze = 0.06;
            }
            continue;
          }
          const force = approach * 0.85 + 1.3;
          const push = (a: typeof p, n: number) => {
            a.vx += x * n;
            a.vz += z * n;
          };
          push(p, -force * (q.burst ? 1.6 : 1));
          push(q, force * (p.burst ? 1.6 : 1));
          if (approach > 5) {
            impact(p.x, p.z);
            freeze = 0.055;
          }
        }
      for (const p of alive.sort((a, b) => distance(b) - distance(a)))
        if (distance(p) > radius + 0.12) {
          p.lives--;
          p.respawn = 1.35;
          p.vx = p.vz = p.guard = p.burst = p.stun = 0;
          if (p.lives > 0) continue;
          p.alive = false;
          out.unshift(p.id);
        }
      const left = players.filter((p) => p.alive);
      if (left.length <= 1 || time >= duration)
        results = [
          ...left
            .sort((a, b) => b.lives - a.lives || distance(a) - distance(b))
            .map((p) => p.id),
          ...out,
        ];
    },
    snapshot: () => ({
      radius,
      warning: rapids && time < 44 && time % 11 >= 9,
      bumpers: !rapids && radius > 3.4 ? bumpers.map((b) => ({ ...b })) : [],
      fruit: !rapids && radius > 3.4 ? fruit.map((b) => ({ ...b })) : [],
      players: players.map(
        ({
          id,
          x,
          z,
          cool,
          alive,
          burst,
          guard,
          guardCool,
          power,
          stun,
          lives,
          respawn,
          grace,
        }) => ({
          lives,
          respawn,
          grace,
          guard,
          guardCool,
          power,
          stun,
          id,
          x: +x.toFixed(3),
          z: +z.toFixed(3),
          cool: +cool.toFixed(2),
          alive,
          burst: burst > 0,
        }),
      ),
      hits,
      impactX,
      impactZ,
      seconds: Math.ceil(duration - time),
    }),
    getResults: () => results,
  };
}
