import type { MotorFrame } from "./games/motors/rules";
import { W, L } from "./games/motors/rules";
export const radar = document.getElementById("radar") as HTMLCanvasElement;
radar.remove();
const g = radar.getContext("2d")!;
export function dashboard(f: MotorFrame, id: string) {
  const p = f.players.find((p) => p.id === id)!;
  const s = f.seconds;
  const timer = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  g.clearRect(0, 0, 204, 144);
  g.strokeStyle = "#ffffff94";
  g.lineWidth = 2;
  g.strokeRect(8, 8, 188, 128);
  g.beginPath();
  g.moveTo(102, 8);
  g.lineTo(102, 136);
  g.stroke();
  g.beginPath();
  g.arc(102, 72, 20, 0, Math.PI * 2);
  g.stroke();
  function mark(x: number, z: number, color: string, r: number) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(102 - (94 * z) / L, 72 + (64 * x) / W, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#111a34";
    g.stroke();
  }
  g.fillStyle = "#ff4855";
  g.fillRect(3, 54, 6, 36);
  g.fillStyle = "#41a7ff";
  g.fillRect(195, 54, 6, 36);
  for (const q of f.players) {
    if (p === q) mark(q.x, q.z, "#fff", 11);
    mark(q.x, q.z, q.team ? "#44acff" : "#ff5058", 7);
  }
  mark(f.ball.x, f.ball.z, "#fff", 8);
  const delta = Math.atan2(p.x - f.ball.x, p.z - f.ball.z) - p.yaw;
  const offset = Math.atan2(Math.sin(delta), Math.cos(delta));
  const dir = Math.abs(offset) < 0.52 ? "" : offset > 0 ? "◀ BALL" : "BALL ▶";
  return { timer, dir, fuel: Math.ceil(p.fuel), team: p.team ? "BLUE" : "RED" };
}
