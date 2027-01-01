import { ventPhase } from "./maps.mjs";
export function minimap(mini, me) {
  const pen = mini.getContext("2d");
  let previous = -1,
    lastArena;
  return function drawMap(g) {
    const map = g.arena;
    mini.hidden = map.id === "ridge";
    if (mini.hidden || g.mode === "pause") return;
    const tick = Math.floor(g.mapTick / 4);
    if (lastArena === map && previous === tick) return;
    lastArena = map;
    previous = tick;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, 360, 140);
    const scale = 323 / (map.edge * 2);
    pen.setTransform(scale, 0, 0, -6.5, 180, 115);
    for (const p of g.platforms) {
      pen.fillStyle = p.dx || p.dy ? "#5efde3" : "#c5def5";
      pen.fillRect(p[0] - p[2], p[1] - 0.9, p[2] * 2, 0.98);
    }
    pen.fillStyle = "#ffe23b";
    for (const [x, y] of map.pads ?? []) pen.fillRect(x - 1, y - 0.4, 2, 1.3);
    for (const [i, x] of (map.vents ?? []).entries()) {
      pen.fillStyle = ventPhase(g.mapTick, i) >= 234 ? "#ff5627" : "#ffb143";
      pen.fillRect(x - 1, -0.4, 2, 1.2);
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = g.f.length - 1; i >= 0; i--) {
      const a = g.f[i];
      if (!a.stocks || a.out) continue;
      const human = i === me;
      pen.fillStyle = a.hero.color;
      pen.strokeStyle = human ? "white" : "#081837";
      pen.lineWidth = human ? 4 : 3;
      pen.beginPath();
      pen.arc(
        Math.max(10, Math.min(350, 180 + a.x * scale)),
        Math.max(10, Math.min(130, 105 - a.y * 6.5)),
        human ? 9 : 7,
        0,
        Math.PI * 2,
      );
      pen.fill();
      pen.stroke();
    }
  };
}
