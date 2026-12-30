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
  const start = mode === "rush" ? 4.1 : 5;
  const duration = mode === "rush" ? 22 : 35;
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
    };
  });
  let radius = start;
  const distance = (p: (typeof players)[number]) => Math.hypot(p.x, p.z);
  return {
    onInput(id: string, input: Input) {
      if (ids.includes(id)) inputs.set(id, input);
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
      const alive = players.filter((p) => p.alive);
      for (const p of alive) {
        let [x, z, dash] = inputs.get(p.id) ?? [0, 0, 0];
        if (bots.includes(p.id)) {
          const q = alive.find((q) => q !== p);
          x = (q?.x ?? 0) - p.x * 1.4;
          z = (q?.z ?? 0) - p.z * 1.4;
          dash = Number(Math.hypot(x, z) < 2.3 && Math.sin(time * 3) > 0.1);
        }
        const norm = Math.max(1, Math.hypot(x, z));
        x /= norm;
        z /= norm;
        p.cool = Math.max(0, p.cool - dt);
        p.burst = Math.max(0, p.burst - dt);
        if (dash && !p.cool && x * x + z * z > 0.01) {
          p.vx += x * 10;
          p.vz += z * 10;
          p.burst = 0.2;
          p.cool = mode === "rush" ? 0.82 : 1.55;
        }
        if (dash) inputs.set(p.id, [x, z, 0]);
        const friction = mode === "ice" ? 2.1 : 4.1;
        const drag = Math.exp(-friction * dt);
        p.vx = p.vx * drag + x * 4.6 * (1 - drag);
        p.vz = p.vz * drag + z * 4.6 * (1 - drag);
        p.x += p.vx * dt;
        p.z += p.vz * dt;
      }
      for (let i = 0; i < alive.length; i++)
        for (const q of alive.slice(i + 1)) {
          const p = alive[i],
            dx = q.x - p.x,
            dz = q.z - p.z,
            d = Math.hypot(dx, dz);
          if (d >= 1.08) continue;
          const x = d ? dx / d : 1,
            z = d ? dz / d : 0,
            k = (1.08 - d) / 2;
          p.x -= x * k;
          p.z -= z * k;
          q.x += x * k;
          q.z += z * k;
          const approach = (p.vx - q.vx) * x + (p.vz - q.vz) * z;
          if (approach <= 0) continue;
          const force = approach * 0.85 + 1.3;
          const push = (a: typeof p, n: number) => {
            a.vx += x * n;
            a.vz += z * n;
          };
          push(p, -force * (q.burst ? 1.6 : 1));
          push(q, force * (p.burst ? 1.6 : 1));
          if (approach > 5) {
            hits++;
            freeze = 0.055;
          }
        }
      for (const p of alive.sort((a, b) => distance(b) - distance(a)))
        if (distance(p) > radius + 0.12) {
          p.alive = false;
          out.unshift(p.id);
        }
      const left = players.filter((p) => p.alive);
      if (left.length <= 1 || time >= duration)
        results = [
          ...left.sort((a, b) => distance(a) - distance(b)).map((p) => p.id),
          ...out,
        ];
    },
    snapshot: () => ({
      radius,
      players: players.map(({ id, x, z, cool, alive, burst }) => ({
        id,
        x: +x.toFixed(3),
        z: +z.toFixed(3),
        cool: +cool.toFixed(2),
        alive,
        burst: burst > 0,
      })),
      hits,
      seconds: Math.ceil(duration - time),
    }),
    getResults: () => results,
  };
}
