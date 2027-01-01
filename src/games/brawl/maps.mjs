// Decks are [center X, surface Y, half width]. The first one is solid.
// Travel uses [deck index, horizontal range, vertical range, radians/second].
export const arenas = [
  {
    id: "ridge",
    title: "Summit Ridge",
    art: "alps",
    hint: "Catch the moving ski lift",
    decks: [
      [0, 0, 8.3],
      [-10.5, 2.1, 2],
      [10.5, 2.1, 2],
      [-4.7, 3.15, 2.25],
      [4.7, 3.15, 2.25],
      [0, 5.75, 1.85],
    ],
    travel: [[5, 5.55, 0, 0.71]],
  },
  {
    id: "aurora",
    title: "Aurora Pass",
    art: "aurora",
    hint: "Ride the ice lifts to the summit",
    decks: [
      [0, 0, 11],
      [-17, 1, 4],
      [17, 1, 4],
      [-6, 3.45, 3],
      [6, 3.45, 3],
      [-12, 5.3, 2.1],
      [12, 5.3, 2.1],
      [-18, 7, 2.55],
      [18, 7, 2.55],
      [0, 6.7, 2.65],
      [-8, 9.8, 3],
      [8, 9.8, 3],
    ],
    travel: [
      [5, 0, 2.25, 0.96],
      [6, 0, -2.25, 0.96],
      [9, 6.2, 0, 0.64],
    ],
  },
  {
    id: "lantern",
    title: "Lantern Valley",
    art: "lantern",
    hint: "Gold pads launch you. Hold down to pass.",
    decks: [
      [0, 0, 12],
      [-18.5, 0.5, 4.5],
      [18.5, 0.5, 4.5],
      [-13.7, 3.85, 2.7],
      [13.7, 3.85, 2.7],
      [0, 3.55, 3.6],
      [-6.8, 6.9, 3.5],
      [6.8, 6.9, 3.5],
      [-19.5, 7, 3.2],
      [19.5, 7, 3.2],
      [-13.6, 10.3, 2.65],
      [13.6, 10.3, 2.65],
      [0, 10.4, 3.6],
    ],
    pads: [
      [-7.3, 0],
      [7.3, 0],
      [-20, 0.5],
      [20, 0.5],
    ],
  },
  {
    id: "caldera",
    title: "Ember Crater",
    art: "caldera",
    hint: "Jump or guard when the vents flash",
    decks: [
      [0, 0, 14],
      [-20.75, 1.3, 4.25],
      [20.75, 1.3, 4.25],
      [-11, 3.45, 2.7],
      [11, 3.45, 2.7],
      [-3.9, 3.45, 1.9],
      [3.9, 3.45, 1.9],
      [-16, 6.7, 3.45],
      [16, 6.7, 3.45],
      [0, 6.95, 3.15],
      [-22, 9.9, 2.65],
      [22, 9.9, 2.65],
      [-8, 9.75, 3.1],
      [8, 9.75, 3.1],
    ],
    vents: [-7, 0, 7],
  },
].map((a) => {
  const edge = Math.max(...a.decks.map(([x, , w]) => Math.abs(x) + w));
  return { ...a, edge, ceiling: Math.max(...a.decks.map((p) => p[1])) + 8.25 };
});

export function moveDecks(g) {
  for (const [i, dx, dy, rate] of g.arena.travel ?? []) {
    const p = g.platforms[i],
      start = g.arena.decks[i],
      wave = Math.sin((g.mapTick * rate) / 60);
    const x = start[0] + wave * dx,
      y = start[1] + wave * dy;
    p.dx = x - p[0];
    p.dy = y - p[1];
    p[0] = x;
    p[1] = y;
  }
}
// Vents alternate, with 1.5 seconds of warning and 0.6 seconds of heat.
export function ventPhase(t, i) {
  return (t + [0, 240, 120][i]) % 360;
}
export function terrain(g, a, down) {
  if (a.ground >= 0 && !down && !a.stun && !a.dodge && !a.shield)
    for (const [x, y] of g.arena.pads ?? []) {
      if (Math.abs(a.x - x) > 0.91 || a.y !== y) continue;
      Object.assign(a, { vy: 22.5, ground: -1, jumps: 1, special: true });
      g.fx("lift", a);
    }
  for (const [i, x] of (g.arena.vents ?? []).entries()) {
    const phase = ventPhase(g.mapTick, i);
    if (
      phase < 324 ||
      a.inv ||
      Math.abs(a.x - x) > 1.05 ||
      a.y < -0.2 ||
      a.y > 3.1 ||
      a.heat
    )
      continue;
    a.heat = 37;
    if (g.strike({ i: -1 }, a, 12, Math.sign(a.x - x) * 0.28, 1))
      a.vy = Math.max(a.vy, 16);
  }
}
