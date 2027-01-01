import { kits } from "./moves.mjs";
// Roster order matches scene.json and the original cardboard portraits.
// Duration and cooldown are simulation ticks. Icons share a 40 by 40 viewBox.
export const heroes = [
  {
    id: "comet",
    title: "Comet Dash",
    key: "Dash",
    desc: "Burst through rivals in front of you.",
    color: "#fa3438",
    accent: "#ffb322",
    trim: "#381e3b",
    cd: 225,
    duration: 23,
    range: 5.7,
    icon: "M3 7 23 20 3 33 11 20ZM17 4 38 20 17 36 26 20Z",
  },
  {
    id: "frost",
    title: "Ice Volley",
    key: "Volley",
    desc: "Fire three ice shards in a fan.",
    color: "#1681eb",
    accent: "#6ffaff",
    trim: "#10285e",
    cd: 275,
    duration: 24,
    range: 9,
    icon: "M20 1 27 15 20 34 13 15ZM1 10 11 16 15 36 5 24ZM39 10 29 16 25 36 35 24Z",
  },
  {
    id: "quake",
    title: "Fault Line",
    key: "Quake",
    desc: "Slam down and launch riders on both sides.",
    color: "#ff9416",
    accent: "#fff4b5",
    trim: "#393249",
    cd: 305,
    duration: 36,
    range: 4.6,
    icon: "M12 2H28V13H36L20 28 4 13H12ZM2 29H11L15 37H2ZM26 37 30 29H38V37Z",
  },
  {
    id: "vortex",
    title: "Pine Cyclone",
    key: "Spin",
    desc: "Spin upward and scoop nearby rivals into the air.",
    color: "#06b988",
    accent: "#bcff67",
    trim: "#08434c",
    cd: 260,
    duration: 32,
    range: 3.6,
    icon: "M2 7Q20 -1 38 7L34 13H5ZM7 16H32L29 22H10ZM13 25H27L18 39Z",
  },
  {
    id: "blink",
    title: "Shadow Step",
    key: "Blink",
    desc: "Blink behind a nearby rival and slash back.",
    color: "#9346f6",
    accent: "#fa8aff",
    trim: "#231745",
    cd: 310,
    duration: 21,
    range: 6.5,
    icon: "M3 19 18 3 12 19 18 35ZM37 19 22 3 28 19 22 35ZM20 12 24 19 20 26 16 19Z",
  },
  {
    id: "medic",
    title: "Rescue Pulse",
    key: "Heal",
    desc: "Heal 20% damage and push nearby rivals away.",
    color: "#fb476e",
    accent: "#f1ffff",
    trim: "#932849",
    cd: 535,
    duration: 26,
    range: 3.8,
    icon: "M14 3H26V14H37V26H26V37H14V26H3V14H14Z",
  },
  {
    id: "mine",
    title: "Snow Trap",
    key: "Trap",
    desc: "Plant a mine that bursts when a rival gets close.",
    color: "#b0df12",
    accent: "#eeff75",
    trim: "#233a38",
    cd: 320,
    duration: 18,
    range: 6,
    icon: "M19 10 12 3H20L23 10 32 4 29 13 38 14 30 20 31 31 22 38 10 35 4 24 9 14Z",
  },
  {
    id: "hook",
    title: "Tow Line",
    key: "Hook",
    desc: "Pull the nearest rival in front of you into reach.",
    color: "#0fadaf",
    accent: "#ffb945",
    trim: "#183660",
    cd: 240,
    duration: 25,
    range: 8.8,
    icon: "M22 2H29V24C29 43 3 42 3 23V15L16 24H10C10 33 22 33 22 24Z",
  },
  {
    id: "bolt",
    title: "Storm Call",
    key: "Bolt",
    desc: "Mark the closest rival for a delayed lightning strike.",
    color: "#5941c7",
    accent: "#ffe133",
    trim: "#161437",
    cd: 360,
    duration: 23,
    range: 13,
    icon: "M22 0 4 24H17L13 40 37 13H24L30 0Z",
  },
].map((h) => ({ ...h, ...kits[h.id] }));
export const emblem = (h) =>
  '<svg aria-hidden="true" viewBox="0 0 40 40"><path fill="currentColor" d="' +
  h.icon +
  '"/></svg>';
const valid = (b) => b.stocks > 0 && !b.out;
export function nearest(g, a, range, front = false) {
  let target = null;
  for (const b of g.f) {
    if (
      a === b ||
      !valid(b) ||
      b.inv > 9 ||
      (front && (b.x - a.x) * a.face < -0.3)
    )
      continue;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d <= range) {
      target = b;
      range = d;
    }
  }
  return target;
}
export function botsUse(a, best, y, width = 8.3) {
  if (a.skillCD || a.stun || a.move || a.dodge || a.shield) return false;
  if (a.hero.id === "medic") return a.damage >= 24;
  if (a.hero.id === "quake")
    return Math.abs(a.x) < width - 0.3 && best < 4.7 && y <= 1.1;
  if (a.hero.id === "mine") return a.ground >= 0 && best < 5;
  if (a.hero.id === "comet" && Math.abs(a.x) > width - 4.3 && a.face * a.x > 0)
    return false;
  return best < a.hero.range && Math.abs(y) < (a.hero.id === "bolt" ? 9 : 2.3);
}
function pulse(g, a, x, y, range, power, lift, flat = false) {
  for (const b of g.f) {
    if (b === a || !valid(b)) continue;
    if (
      flat
        ? Math.abs(b.y - y) > 1.35 || Math.abs(b.x - x) > range
        : Math.hypot(b.x - x, b.y - y) > range
    )
      continue;
    g.strike(a, b, power, Math.sign(b.x - x) || a.face, lift);
  }
}
function zone(g, a, type, x, y, time, radius, extra = {}) {
  g.zones.push({
    type,
    x,
    y,
    time,
    max: time,
    radius,
    o: a.i,
    color: a.hero.accent,
    ...extra,
  });
}
export function activate(g, a) {
  const who = a.hero.id;
  a.skillCD = g.practice ? 90 : a.hero.cd;
  a.target = -1;
  g.fx("skill", a);
  if (who === "comet") {
    a.vx = 21 * a.face;
    a.vy = 0;
    a.inv = 7;
  }
  if (who === "vortex") {
    a.vx = a.face * 3;
    a.vy = Math.min(
      14,
      Math.sqrt(60 * Math.max(0, g.arena.ceiling - 0.7 - a.y)),
    );
    a.ground = -1;
  }
  if (who === "quake") {
    a.vy = a.ground >= 0 ? 7 : -5;
    a.ground = -1;
  }
  if (who === "blink" || who === "bolt" || who === "hook") {
    const b = nearest(g, a, a.hero.range, who === "hook");
    a.target = b?.i ?? -1;
    if (who === "blink") a.inv = 9;
    if (who === "bolt")
      zone(g, a, "storm", b?.x ?? a.x + 3 * a.face, b?.y ?? a.y, 34, 1.95);
  }
}
export function driveSkill(a) {
  if (a.hero.id === "comet") {
    if (a.age < 13) {
      a.vx = a.face * 21;
      a.vy = 0.5;
    } else if (a.age === 13) a.vx = a.face * 3;
  }
  if (a.hero.id === "quake" && a.age >= 7 && !a.used) a.vy = -26;
}
export function skillAttack(g, a) {
  const t = a.age,
    id = a.hero.id;
  const target = g.f[a.target],
    b = target && valid(target) ? target : null;
  if (id === "comet" || id === "vortex") {
    const spin = id === "vortex";
    if (t > (spin ? 23 : 13)) return;
    for (const rival of g.f) {
      if (rival === a || !valid(rival) || rival.inv || a.used & (1 << rival.i))
        continue;
      if (Math.hypot(a.x - rival.x, a.y - rival.y) > (spin ? 2.8 : 1.65))
        continue;
      a.used |= 1 << rival.i;
      g.strike(
        a,
        rival,
        spin ? 13 : 15,
        spin ? (Math.sign(rival.x - a.x) || 1) * 0.39 : a.face,
        spin ? 1 : 0.42,
      );
    }
  }
  if (id === "frost" && t === 5) {
    for (const vy of [-2.5, 2, 7])
      g.shots.push({
        o: a.i,
        x: a.x + a.face * 0.85,
        y: a.y + 1.37,
        vx: 20 * a.face,
        vy,
        life: 54,
        bounce: false,
        ice: true,
      });
    g.fx("throw", a);
  }
  if (id === "quake" && a.ground >= 0 && !a.used) {
    a.used = 1;
    zone(g, a, "quake", a.x, a.y, 22, 4.7);
    pulse(g, a, a.x, a.y, 4.7, 19, 1.55, true);
    g.fx("heavy", a, 16);
  }
  if (id === "medic" && t === 6) {
    a.damage = Math.max(0, a.damage - 20);
    a.guard = 100;
    pulse(g, a, a.x, a.y, 3.8, 7, 0.52);
    zone(g, a, "heal", a.x, a.y, 37, 3.8);
  }
  if (id === "blink" && t === 5) {
    const old = a.x;
    if (
      b &&
      Math.abs(b.x) <= g.arena.edge - 0.8 &&
      b.y >= 0 &&
      Math.hypot(b.x - a.x, b.y - a.y) < 8
    ) {
      const dir = Math.sign(b.x - a.x) || a.face;
      a.x = b.x + dir * 1.1;
      a.y = b.y;
      a.face = -dir;
      a.ground = -1;
    } else
      a.x = Math.max(
        1.8 - g.arena.edge,
        Math.min(g.arena.edge - 1.8, a.x + 4 * a.face),
      );
    a.vx = 0;
    a.vy = 0;
    zone(g, a, "step", old, a.y, 12, 1, { end: a.x });
  }
  if (id === "blink" && t === 8) {
    for (const other of g.f)
      if (
        valid(other) &&
        other !== a &&
        (other.x - a.x) * a.face >= -0.25 &&
        Math.hypot(other.x - a.x, other.y - a.y) < 2.85
      )
        g.strike(a, other, 14, a.face, 0.78);
  }
  if (id === "mine" && t === 5) {
    const x = a.x + a.face * 0.68;
    const ground = g.platforms
      .filter(([px, py, w]) => Math.abs(x - px) <= w && py <= a.y + 0.2)
      .sort((p, q) => q[1] - p[1])[0];
    zone(g, a, "mine", x, ground?.[1] ?? a.y, 290, 1.76, {
      deck: g.platforms.indexOf(ground),
    });
  }
  if (id === "hook" && t === 4) {
    const catchable = b && Math.hypot(b.x - a.x, b.y - a.y) < 9.5;
    zone(g, a, "rope", a.x, a.y, 14, 0, {
      end: catchable ? b.x : a.x + a.face * 7,
      ey: catchable ? b.y : a.y,
    });
    if (catchable && !b.inv) {
      const guard = b.shield || b.ward;
      g.strike(a, b, 10, guard ? a.face : -a.face, 0.3);
      if (!guard) {
        b.vx = (a.x + a.face * 1.25 - b.x) * 3;
        b.vy = (a.y - b.y) * 3 + 5.2;
        b.stun = 29;
      }
    }
  }
}
export function activateAlt(g, a) {
  const id = a.hero.id,
    d = a.face,
    x = a.x,
    y = a.y;
  a.altCD = g.practice ? 90 : a.hero.alt.cd;
  g.fx("skill", a);
  const floor = g.platforms
    .filter(([cx, cy, w]) => Math.abs(cx - x) <= w + 0.2 && cy <= y + 0.2)
    .sort((p, q) => q[1] - p[1])[0];
  const deck = g.platforms.indexOf(floor),
    base = floor?.[1] ?? y;
  switch (id) {
    case "comet":
      pulse(g, a, x, y, 2.9, 11, 2.1);
      a.ground = -1;
      a.vy = Math.min(
        18,
        Math.sqrt(60 * Math.max(0, g.arena.ceiling - 0.7 - y)),
      );
      zone(g, a, "flare", x, y, 18, 2.9);
      break;
    case "frost":
      zone(
        g,
        a,
        "patch",
        floor
          ? Math.max(
              floor[0] - floor[2],
              Math.min(floor[0] + floor[2], x + d * 2.4),
            )
          : x,
        base,
        175,
        3.8,
        { deck },
      );
      break;
    case "quake":
      zone(g, a, "plow", x, base, 45, 1.25, { deck, d, used: 0 });
      break;
    case "vortex":
      zone(g, a, "gust", x, y, 20, 7);
      for (const b of g.f) {
        if (b === a || !valid(b) || Math.hypot(b.x - x, b.y - y) > 7) continue;
        if (g.strike(a, b, 6, Math.sign(x - b.x) || d, 0.5)) {
          b.vx = (x - b.x) * 2.1;
          b.vy = (y - b.y) * 2.1 + 5;
          b.stun = 24;
        }
      }
      break;
    case "blink":
      zone(g, a, "echo", x, y, 35, 3.45);
      a.inv = 9;
      a.vx = d * 15;
      break;
    case "medic":
      a.ward = 180;
      break;
    case "mine":
      zone(g, a, "bomb", x + d * 0.6, y + 1.6, 99, 3.2, { vx: d * 8.4, vy: 7 });
      break;
    case "hook": {
      const b = nearest(g, a, 9, true);
      const tx = b ? b.x - d * 1.15 : x + d * 3,
        ty = b ? b.y : y;
      zone(g, a, "rope", x, y, 16, 0, { end: tx, ey: ty });
      a.vx = (tx - x) * 5;
      a.vy = (ty - y) * 5 + 3.25;
      a.ground = -1;
      break;
    }
    case "bolt":
      zone(g, a, "beam", x, y, 22, 11, { d });
      break;
  }
}
export function advanceZones(g) {
  for (const b of g.f)
    if (valid(b) && b.fuse && !--b.fuse) {
      const a = g.f[b.fuseOwner];
      zone(g, a, "quake", b.x, b.y, 15, 1.6);
      g.strike(a, b, 6, Math.sign(b.x - a.x) || a.face, 1.05);
    }
  for (let i = g.zones.length - 1; i >= 0; i--) {
    const z = g.zones[i],
      a = g.f[z.o];
    z.time--;
    if (z.deck >= 0 && z.time < z.max - 1) {
      z.x += g.platforms[z.deck].dx || 0;
      z.y += g.platforms[z.deck].dy || 0;
    }
    if (z.type === "patch") {
      for (const b of g.f)
        if (
          b !== a &&
          valid(b) &&
          !b.inv &&
          !b.shield &&
          !b.ward &&
          Math.abs(b.x - z.x) < z.radius &&
          Math.abs(b.y - z.y) < 0.8
        )
          b.chill = 45;
    } else if (z.type === "plow") {
      z.x += z.d * 0.24;
      const p = g.platforms[z.deck];
      if (p && Math.abs(z.x - p[0]) > p[2] + 0.1) z.time = 0;
      if (z.time)
        for (const b of g.f)
          if (
            b !== a &&
            valid(b) &&
            !b.inv &&
            !(z.used & (1 << b.i)) &&
            Math.abs(b.x - z.x) < z.radius &&
            Math.abs(b.y - z.y) < 1.25
          ) {
            z.used |= 1 << b.i;
            g.strike(a, b, 14, z.d, 0.78);
          }
    } else if (z.type === "beam" && z.time === 13) {
      for (const b of g.f)
        if (
          b !== a &&
          valid(b) &&
          Math.abs(b.y - z.y) < 1.2 &&
          (b.x - z.x) * z.d >= 0 &&
          (b.x - z.x) * z.d < z.radius
        )
          g.strike(a, b, 12, z.d, 0.43);
    } else if (z.type === "bomb" || z.type === "echo") {
      if (z.type === "bomb") {
        const before = z.y;
        z.x += z.vx / 60;
        z.vy -= 0.39;
        z.y += z.vy / 60;
        for (const [px, py, w] of g.platforms)
          if (before >= py && z.y <= py && Math.abs(z.x - px) < w) {
            z.y = py;
            z.time = 0;
            break;
          }
      }
      if (z.time <= 0) {
        pulse(g, a, z.x, z.y, z.radius, 16, 1.2);
        z.type = "quake";
        z.time = z.max = 20;
        g.fx("heavy", z, 16);
      }
    } else if (z.type === "mine") {
      if (
        z.time < 270 &&
        g.f.some(
          (b) =>
            b !== a && valid(b) && Math.hypot(b.x - z.x, b.y - z.y) < z.radius,
        )
      ) {
        z.type = "quake";
        z.radius = 3;
        z.max = z.time = 19;
        pulse(g, a, z.x, z.y, 3, 17, 1.18);
        g.fx("heavy", z, 16);
      }
    } else if (z.type === "storm" && z.time === 0) {
      z.type = "bolt";
      z.max = z.time = 15;
      for (const b of g.f)
        if (
          b !== a &&
          valid(b) &&
          Math.abs(b.x - z.x) < z.radius &&
          b.y > z.y - 1.6
        )
          g.strike(a, b, 18, Math.sign(b.x - z.x) || 1, 1.65);
      g.fx("heavy", z, 15);
    }
    if (z.time <= 0) g.zones.splice(i, 1);
  }
}
