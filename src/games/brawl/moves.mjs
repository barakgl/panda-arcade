// All timing is in simulation ticks. Attacks share a charge gesture but
// keep the rider's own reach, timing, launch angle and on-hit effect.
function hit(title, desc, start, reach, power, lift, duration, pose) {
  return { title, desc, start, reach, power, lift, duration, pose };
}
function special(title, key, desc, cd, range, icon) {
  return { title, key, desc, cd, range, icon };
}
export const kits = {
  comet: {
    basic: hit(
      "Nose Press",
      "Lunge forward with the nose of your board.",
      3,
      2.35,
      9,
      0.42,
      17,
      "press",
    ),
    alt: special(
      "Rocket Pop",
      "Pop",
      "Blast upward, launching rivals beside you.",
      285,
      2.9,
      "M20 1 35 21H26V30H14V21H5ZM14 33H26L20 40Z",
    ),
  },
  frost: {
    basic: hit(
      "Cold Snap",
      "A long ice jab slows movement for a second.",
      5,
      3.1,
      7,
      0.44,
      22,
      "stab",
    ),
    alt: special(
      "Ice Patch",
      "Chill",
      "Freeze a patch of snow that slows rivals.",
      330,
      6,
      "M18 1H22V15L34 8L36 12L24 20L36 27L34 31L22 24V38H18V24L6 31L4 27L16 20L4 12L6 8L18 15Z",
    ),
  },
  quake: {
    skis: true,
    basic: hit(
      "Hammer Drop",
      "A slow overhead blow deals triple guard damage.",
      9,
      2.8,
      14,
      1.15,
      30,
      "hammer",
    ),
    alt: special(
      "Snow Plow",
      "Plow",
      "Send a low shockwave along the platform.",
      300,
      10,
      "M2 28 13 10 18 19 26 5 38 28ZM2 31H38V36H2Z",
    ),
  },
  vortex: {
    basic: hit(
      "Tail Spin",
      "Spin the board to strike both sides.",
      5,
      2.45,
      8,
      0.84,
      21,
      "spin",
    ),
    alt: special(
      "Crosswind",
      "Gust",
      "Pull distant riders in from both directions.",
      300,
      7,
      "M1 8 16 20 1 32 6 20ZM39 8 24 20 39 32 34 20ZM18 4H22V36H18Z",
    ),
  },
  blink: {
    basic: hit(
      "Twin Cut",
      "Two quick slashes. The second sends them flying.",
      2,
      2.45,
      6,
      0.55,
      22,
      "cut",
    ),
    alt: special(
      "Shadow Echo",
      "Echo",
      "Leave a shadow that bursts after a short delay.",
      245,
      4,
      "M2 20Q20 -5 38 20Q20 45 2 20ZM12 20A8 8 0 1 0 28 20A8 8 0 1 0 12 20ZM16 20A4 4 0 1 0 24 20A4 4 0 1 0 16 20Z",
    ),
  },
  medic: {
    basic: hit(
      "First Aid",
      "A palm strike heals 3% on a clean hit.",
      4,
      2.35,
      7,
      0.69,
      19,
      "palm",
    ),
    alt: special(
      "Rescue Shield",
      "Ward",
      "Block one hit automatically for three seconds.",
      445,
      5,
      "M20 1 37 7 34 25 20 39 6 25 3 7ZM17 9V16H10V22H17V29H23V22H30V16H23V9Z",
    ),
  },
  mine: {
    basic: hit(
      "Fuse Tap",
      "A short punch plants a delayed second blast.",
      6,
      2.4,
      6,
      0.32,
      24,
      "fuse",
    ),
    alt: special(
      "Powder Bomb",
      "Bomb",
      "Lob an explosive that bursts on landing.",
      305,
      9,
      "M5 25A14 14 0 1 0 33 25A14 14 0 1 0 5 25ZM14 6H24V12H14ZM26 2 30 5 36 1 34 8 39 11 31 12Z",
    ),
  },
  hook: {
    skis: true,
    basic: hit(
      "Hook Turn",
      "Catch a rider with your pick and reel them closer.",
      6,
      3.3,
      8,
      0.4,
      23,
      "hook",
    ),
    alt: special(
      "Slingshot",
      "Zip",
      "Zip to the nearest rival and kick them away.",
      300,
      9,
      "M1 16H22L15 6H24L39 20 24 34H15L22 24H1Z",
    ),
  },
  bolt: {
    skis: true,
    basic: hit(
      "Arc Strike",
      "A pole jab arcs to one more nearby rider.",
      5,
      2.95,
      8,
      0.57,
      22,
      "zap",
    ),
    alt: special(
      "Flash Lance",
      "Flash",
      "Pierce a line of riders with a lightning beam.",
      360,
      11,
      "M1 21 21 6 19 16 39 12 15 35 18 23Z",
    ),
  },
};

export function attackStyle(a) {
  const b = a.hero.basic,
    charged = a.move === "smash",
    air = a.move === "air";
  const start = b.start + (charged ? 4 : air ? -1 : 0);
  const second = b.pose === "cut" && a.age >= start + 9;
  return {
    start: start + (second ? 9 : 0),
    second,
    reach: b.reach + (charged ? 0.59 : air ? 0.2 : 0),
    power: b.power + (charged ? 7 + a.charge * 0.2 : air ? 2 : 0),
    pose: b.pose,
  };
}
export function basicAttack(g, a) {
  const { start, second, reach, power, pose } = attackStyle(a);
  if (a.age < start || a.age > start + 5) return;
  const split = pose === "cut" && !second;
  for (const b of g.f) {
    const bit = 1 << (b.i + (second ? 8 : 0)),
      dx = (b.x - a.x) * a.face;
    if (
      a === b ||
      !b.stocks ||
      b.out ||
      b.inv ||
      a.used & bit ||
      Math.abs(a.y - b.y) > (pose === "hammer" ? 2.3 : 1.55) ||
      dx > reach ||
      dx < (pose === "spin" ? -reach : -0.55)
    )
      continue;
    a.used |= bit;
    const direction = dx < 0 ? -a.face : a.face;
    if (
      !g.strike(
        a,
        b,
        split ? 4 : power,
        direction,
        split ? 0.25 : a.hero.basic.lift,
        pose === "hammer" ? 3 : 1,
      )
    )
      continue;
    switch (pose) {
      case "stab":
        b.chill = 78;
        break;
      case "palm":
        a.damage = Math.max(0, a.damage - 3);
        break;
      case "cut":
        if (split) {
          b.vx = direction * 1.1;
          b.vy = 1.7;
          b.inv = 7;
          b.stun = 12;
        }
        break;
      case "hook":
        if (a.move !== "smash") {
          b.vx = -direction * Math.max(0, Math.abs(dx) - 1) * 2.9;
          b.vy = 4.5;
        }
        break;
      case "fuse":
        b.fuse = 28;
        b.fuseOwner = a.i;
        break;
      case "zap": {
        const other = g.f
          .filter(
            (c) =>
              c !== a &&
              c !== b &&
              c.stocks &&
              !c.out &&
              !c.inv &&
              Math.hypot(c.x - b.x, c.y - b.y) < 4,
          )
          .sort(
            (u, v) =>
              Math.hypot(u.x - b.x, u.y - b.y) -
              Math.hypot(v.x - b.x, v.y - b.y),
          )[0];
        if (other) {
          g.zones.push({
            type: "rope",
            o: a.i,
            x: b.x,
            y: b.y,
            end: other.x,
            ey: other.y,
            color: a.hero.accent,
            time: 12,
            max: 12,
          });
          g.strike(a, other, 5, Math.sign(other.x - b.x) || a.face, 0.7);
        }
        break;
      }
    }
  }
}
