import { road, length, type RaceFrame } from "./games/race/rules";
import { palette } from "./types";
const path = Array.from({ length: 151 }, (_, i) => road((i * length) / 150));
export function raceHud(f: RaceFrame, me: string, radar: HTMLCanvasElement) {
  const ctx = radar.getContext("2d")!;
  const idx = f.players.findIndex((p) => p.id === me),
    p = f.players[idx];
  ctx.clearRect(0, 0, 204, 144);
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const pt of path) ctx.lineTo(100 + pt.x * 0.88, 68 + pt.z * 0.77);
  ctx.strokeStyle = "#eff7ff9a";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(29, 82, 16, 4);
  for (const i of [...f.players.keys(), idx]) {
    const q = f.players[i],
      pos = road(q.s);
    ctx.beginPath();
    ctx.arc(
      100 + pos.x * 0.88,
      68 + pos.z * 0.77,
      i === idx ? 8 : 5,
      0,
      2 * Math.PI,
    );
    ctx.fillStyle = palette[i];
    ctx.fill();
    ctx.strokeStyle = i === idx ? "white" : "#101524";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const time =
    Math.floor(f.time / 60) +
    ":" +
    String(Math.floor(f.time % 60)).padStart(2, "0") +
    "." +
    String(Math.floor(f.time * 100) % 100).padStart(2, "0");
  const place = p.place + (["", "st", "nd", "rd"][p.place] || "th");
  return {
    label: "LAP " + p.lap + "/3   ·   " + place + "/" + f.players.length,
    timer: f.closing ? "Finish in " + f.seconds + "s" : time,
    item: p.item || "ITEM",
    driver: "YOU · " + Math.round(Math.abs(p.speed) * 3.6) + " km/h",
    notice: p.finished ? "Finished · #" + p.place : p.spin ? "Spin!" : "",
  };
}
