import { phases } from "./fight.mjs";
const css = `
#peak .scoreboard{position:absolute;left:50%;transform:translateX(-50%);top:max(9px,env(safe-area-inset-top));width:min(370px,100vw - 140px);border:2px solid #fff7cf;border-radius:16px;background:linear-gradient(175deg,#30245a,#121833);box-shadow:0 4px 0 #120e29ab,0 6px 15px #14112b42;overflow:hidden;padding:5px 12px 7px;display:grid;grid-template-columns:1fr auto;gap:3px 8px;align-items:center;text-shadow:0 2px 1px #130e2b;letter-spacing:.3px;font:800 13px/1.15 system-ui,sans-serif}
#peak .scoreboard strong{color:#ffdc67;font-size:14px}
#peak .scoreboard em{font:900 16px/1 system-ui;font-variant-numeric:tabular-nums;text-align:right}
#peak .scoreboard small{font-size:11px;color:#b5f5ff}
#peak .scoreboard b{text-align:right;font-size:12px}
#peak .scoreboard i{position:absolute;left:0;bottom:0;height:3px;background:#4cffe2;transition:width .12s}
#peak .scoreboard[data-rage="true"]{background:linear-gradient(165deg,#942148,#35132c);border-color:#ffcb6d}
#peak .scoreboard span{font-size:19px;color:#62516b;line-height:14px}
#peak .scoreboard .live{color:#ff4167;filter:drop-shadow(0 0 4px #ff336f);-webkit-text-stroke:1px #ffe1bf}
#peak .cue{position:absolute;bottom:max(14px,env(safe-area-inset-bottom));left:53%;transform:translateX(-50%);color:#fff7cb;max-width:34vw;width:max-content;text-align:center;background:#101333df;border:1px solid #ffcf7ca6;padding:6px 13px;border-radius:14px;font:800 12px/1.24 system-ui;box-shadow:0 2px 5px #14122c55}
#peak .cue:empty{display:none}
@media(max-width:610px){#peak .scoreboard{padding:6px;font-size:10px;gap:4px}#peak .scoreboard strong{font-size:11px}#peak .scoreboard b{font-size:10px}#peak .scoreboard small{font-size:10px}#peak .cue{max-width:88vw;bottom:22%;left:50%}}
@media(max-height:380px){#peak .scoreboard{padding:4px 9px}#peak .cue{font-size:11px;bottom:6px}}
`;
export function scoreboard(root, campaign) {
  const hud = document.createElement("div"),
    hint = document.createElement("div");
  hud.className = "scoreboard";
  hint.className = "cue";
  hud.innerHTML =
    "<style>" +
    css +
    "</style><strong></strong><em></em><small></small><b></b><i></i>";
  root.append(hud, hint);
  const [, name, time, detail, points, strip] = hud.children;
  const set = (el, s) => {
    if (el.textContent !== s) el.textContent = s;
  };
  let hearts;
  return (s, f, p) => {
    const b = f.boss;
    set(
      time,
      Math.floor(f.left / 60) + ":" + String(f.left % 60).padStart(2, "0"),
    );
    let cue = "";
    if (b) {
      if (!hearts) {
        points.innerHTML = "<span>♥</span><span>♥</span><span>♥</span>";
        hearts = Array.from(points.children);
      }
      root.dataset.encounter = b.phase;
      hud.dataset.rage = b.phase === 3;
      hearts.forEach((h, i) => h.classList.toggle("live", i < b.hp));
      set(name, "P" + b.phase + " · " + phases[b.phase - 1].name);
      set(
        detail,
        f.win
          ? "Nurit rescued!"
          : b.open
            ? "Open · " + b.open.toFixed(1) + "s"
            : b.hurt
              ? "New phase"
              : b.stun
                ? "Stunned · plates!"
                : b.solo
                  ? "Solo · " +
                    (b.pads.some(Boolean)
                      ? Math.ceil(Math.max(...b.pads)) + "s"
                      : "two plates")
                  : "Team · " + b.pads.filter(Boolean).length + "/2 plates",
      );
      strip.style.width =
        (b.open ? b.open / s.boss.window : b.hp / 3) * 100 + "%";
      cue = b.open
        ? "Shield down! Stomp his head"
        : b.hurt
          ? "Watch the ice"
          : b.solo
            ? "Touch both side plates within " + s.boss.soloHold + "s"
            : "Split up and hold both plates";
      if (b.warn)
        cue = b.phase === 3 ? "High wave! Get above it" : "Snowballs incoming!";
      if (b.stun && !b.open) cue = "Stunned! Activate both plates";
      if (b.tile >= 0 && b.fracture > 2.45) cue = "Cracking ice! Move away";
      if (f.riders.some((q) => q[17]))
        cue = "Dash into a teammate to thaw them";
    } else {
      set(name, (campaign ? f.stage + 1 + "/4 · " : "") + s.name);
      set(detail, Math.floor(p[0]) + " / " + s.finish + " m");
      set(points, p[5] + " pts");
      strip.style.width = (100 * p[0]) / s.finish + "%";
      if (f.time < 6) cue = s.tip;
      if (p[11]) cue = "Hot cocoa · " + Math.ceil(p[11]) + "s";
      if (f.links.some((n) => n > f.time))
        cue =
          "Team crossing · " + Math.ceil(Math.max(...f.links) - f.time) + "s";
      if (p[20]) cue = "Land for a boost!";
    }
    if (p[17]) cue = "Frozen · " + p[17].toFixed(1) + "s";
    set(hint, f.end || f.wait ? "" : cue);
  };
}
export function telegraph(s, b, t, g, u, X, Y, stamp) {
  const { abs, sin, cos, PI } = Math;
  const ring = (x, y, w, h, c) => {
    g.beginPath();
    g.ellipse(X(x), Y(y), w * u, h * u, 0, 0, 2 * PI);
    g.strokeStyle = c;
    g.lineWidth = 2.6;
    g.stroke();
  };
  const a = b.x;
  if (!b.hp) return;
  if (b.warn) {
    for (const dir of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = X(a + dir * (2.6 + i * 0.82 + 0.4 * sin(t * 13))),
          y = Y(0.87);
        g.beginPath();
        g.moveTo(x - dir * 9, y - 9);
        g.lineTo(x, y);
        g.lineTo(x - dir * 9, y + 9);
        g.lineJoin = "round";
        g.strokeStyle = "#791132";
        g.lineWidth = 8;
        g.stroke();
        g.strokeStyle = "#ffdd4a";
        g.lineWidth = 4;
        g.stroke();
      }
  }
  if (b.stun || b.hurt) {
    for (let i = 0; i < 3; i++)
      stamp(
        "★",
        X(a + 1.22 * cos(t * 7 + i * 2.09)),
        Y(3.97 + 0.36 * sin(t * 7 + i * 2.09)),
        19,
        "#fff04a",
        null,
      );
  } else if (b.open)
    stamp("▼", X(a), Y(4.39 + 0.15 * sin(t * 11)), 19, "#ffef58", "#912244");
  if (b.tile >= 0 && b.fracture > 2.45) {
    const [l, r] = s.boss.tiles[b.tile];
    g.fillStyle = "#ff274684";
    g.fillRect(X(l), Y(0.22), u * (r - l), 1.09 * u);
    g.beginPath();
    g.moveTo(X(l), Y(0.14));
    for (let i = 1; i <= 8; i++)
      g.lineTo(X(l + (i * (r - l)) / 8), Y(i % 2 ? -0.61 : 0.07));
    g.lineWidth = 3;
    g.strokeStyle = "#fff9ba";
    g.stroke();
    stamp("!", X((l + r) / 2), Y(1.08), 16, "white", "#c42140");
  }
  for (const [x, delay] of b.spikes)
    if (delay > 0) {
      const y = Math.max(
        0,
        ...s.decks.filter(([cx, , w]) => abs(x - cx) < w / 2).map((d) => d[1]),
      );
      ring(x, y, 1.22, 0.39, "#ff4242");
      ring(x, y, 0.61 + delay * 0.24, 0.23, "#fff2c7");
      stamp("▼", X(x), Y(y + 2.6 + delay), 16, "#fff7c0", "#d82240");
    }
  s.boss.plates.forEach((x, i) => {
    const lit = b.pads[i] || b.open;
    stamp(
      lit ? "✓" : i ? "B" : "A",
      X(x),
      Y(1.83),
      12,
      lit ? "#0b3a3a" : "white",
      lit ? "#4fffa3" : i ? "#c73749" : "#1366ae",
    );
  });
  stamp(
    b.cool ? Math.ceil(b.cool) + "s" : "PANDA",
    X(s.boss.summon),
    Y(4.49),
    10,
    b.cool ? "white" : "#321e20",
    b.cool ? "#413547" : "#ffd85f",
  );
}
