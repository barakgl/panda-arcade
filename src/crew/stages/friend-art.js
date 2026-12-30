// Illustrated faces for the cardboard cutouts, drawn stroke by stroke from the numbers in friends.js. No photo is used here or anywhere in the game.
// Drawing units: the eyes are on y = 0, x = 0 is the middle of the face, y grows downwards; a face is about 300 wide and 400 high.
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { a = rgb(a); b = rgb(b); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], t)).toString(16).padStart(2, '0')).join(''); }, fade = (h, a) => `rgba(${rgb(h).join()},${a})`;
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Smooth line through points, closed or open. */
function curve(x, p, closed) { const n = p.length, at = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]; x.moveTo(...p[0]); for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } }
const both = p => [...p, ...p.filter(q => q[0]).reverse().map(([a, b]) => [-a, b])]; // the right half, from the top round to the chin, mirrored
const level = (list, v) => { if (v <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (v <= list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return lerp(p, q, (v - a) / (b - a)); } return list.at(-1)[1]; };

/** Draws one friend's face with its middle at 0, 0. back: the back of the head instead. */
export function drawFace(x, f, back = false) {
  const F = f.face, R = dice(F.seed || 7), W = F.w, ink = mix(f.skin, '#2a120c', .78), dark = mix(f.skin, '#6b2f20', .5), deep = mix(f.skin, '#4a1c14', .7), glow = mix(f.skin, '#fff3e2', .5), red = mix(f.skin, '#c8473a', .4), h = f.hair, b = f.beard;
  const side = [[0, F.top], [W * .5, F.top + 11], [W * .85, F.top + 58], [W, F.top + 122], [W * 1.01, -10], [W * .97, 50], [F.jaw, 108], [lerp(F.jaw, F.chin, .62), F.end - 30], [F.chin * .72, F.end - 5], [0, F.end]], head = both(side), edge = y => level(side.map(([a, c]) => [c, a]), y);
  const path = (p, closed = true) => { x.beginPath(); curve(x, p, closed); }, line = (p, c, w, a = 1) => { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; path(p, false); x.stroke(); x.globalAlpha = 1; };
  const soft = (X, Y, rx, ry, c, a, turn = 0) => { x.save(); x.translate(X, Y); x.rotate(turn); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, fade(c, a)); g.addColorStop(.55, fade(c, a * .55)); g.addColorStop(1, fade(c, 0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  const strand = (X, Y, a, len, w, c, bend = 0) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * len * .5 + Math.cos(a + 1.57) * bend, Y + Math.sin(a) * len * .5 + Math.sin(a + 1.57) * bend, X + Math.cos(a) * len, Y + Math.sin(a) * len); x.stroke(); };
  const tone = (c, d = .3) => { const k = R(); return k < .5 ? mix(c, '#0d0705', k * d * 2.2) : mix(c, mix(c, '#d9a57c', .5), (k - .5) * d * 2.6); };
  x.lineCap = x.lineJoin = 'round';

  // ears
  for (const s of [-1, 1]) { const e = F.ears || 1, X = s * (W + 5 * e), ear = [[X - s * 9, -26], [X + s * 9 * e, -31], [X + s * 20 * e, -14], [X + s * 16 * e, 14], [X + s * 6, 40], [X - s * 9, 38]]; path(ear); x.fillStyle = mix(f.skin, red, .35); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke(); if (!back) { line([[X - s * 2, -17], [X + s * 9 * e, -19], [X + s * 12 * e, -4], [X + s * 6, 16]], deep, 2.6, .7); line([[X, -4], [X + s * 6, 4], [X, 18]], deep, 3, .55); } }

  // hair that stands out from the head, behind the face
  const puff = (F.hair.puff || 0), crest = (t, k = 1) => { const y = lerp(F.top, -30, Math.abs(t) ** 1.5), X = Math.sign(t) * edge(lerp(F.top, -34, Math.abs(t) ** 1.45)); return [X * (1 + puff * .0035 * k), y - puff * k * (1 - Math.abs(t) ** 2 * .75)]; };
  if (puff) { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 13 - 1, q = crest(t, 1 + (F.hair.kind === 'curls' ? .34 * Math.sin(i * 2.4) + .18 * Math.sin(i * 5.1) : F.hair.kind === 'quiff' ? .35 * Math.sin(t * 2 + 1.1) : .1 * Math.sin(i * 3.1))); p.push(q); } p.push([W * .9, 10], [-W * .9, 10]); path(p); x.fillStyle = mix(h.c, '#0b0706', .15); x.fill(); x.strokeStyle = mix(h.c, '#0b0706', .6); x.lineWidth = 3; x.stroke(); }

  // the head
  path(head); x.fillStyle = f.skin; x.fill(); x.save(); path(head); x.clip();
  if (back) {
    x.fillStyle = h.c; x.globalAlpha = lerp(.75, 1, h.crown); x.beginPath(); x.moveTo(-W * 1.2, F.top - 40); x.lineTo(W * 1.2, F.top - 40); x.lineTo(W * 1.2, 20); x.quadraticCurveTo(W * .7, 92, 0, 96); x.quadraticCurveTo(-W * .7, 92, -W * 1.2, 20); x.fill(); x.globalAlpha = 1;
    for (let i = 0; i < 1300; i++) { const X = (R() * 2 - 1) * W, Y = lerp(F.top, 98 - (X / W) ** 2 * 60, R()); strand(X, Y, 1.57 - X / W * .5 + (R() - .5) * .5 * (1 + (h.curl || 0) * 3), 10 + 16 * R() * (puff ? 1.4 : .7), 1.6, tone(h.c), (R() - .5) * 14 * (h.curl || 0)); }
    soft(0, 150, W, 60, deep, .4); x.restore(); x.save(); x.beginPath(); x.rect(-300, puff ? 40 : -300, 600, 700); x.clip(); path(head); x.strokeStyle = ink; x.lineWidth = 4; x.stroke(); x.restore(); return;
  }
  // modelling: light from the upper left
  soft(W * 1.02, 20, 95, 250, deep, .55); soft(-W * 1.08, 40, 60, 220, deep, .34); soft(0, F.end + 6, 150, 62, deep, .42); soft(-28, -105 + (F.top + 200) * .4, 92, 62, glow, .75); soft(-W * .5, 48, 46, 34, glow, .5); soft(W * .42, 48, 38, 30, glow, .26);
  for (const s of [-1, 1]) { soft(s * W * .58, 60, 54, 40, red, .5 * (F.blush ?? 1)); soft(s * F.eyeX, -6, 46, 30, deep, .34); soft(s * W * .93, -60, 34, 74, dark, .4); soft(s * F.jaw * .86, 104, 40, 54, dark, .4); }

  // beard: under a cheek line, around the mouth, over the jaw. dens below .6 is stubble
  const my = F.mouth.y, mw = F.mouth.w, cheek = X => level([[0, my - 27], [mw * .55, my - 28], [mw * 1.02, my - 8], [W * .72, F.beardTop ?? 62], [W * .9, 26], [W * 1.02, -12]], Math.abs(X)), bald = (X, Y) => Math.hypot(X / (mw * .92), (Y - my - F.mouth.open * .4) / (F.mouth.open * .62 + 9)) < 1 || Math.abs(X) > 9 && Math.hypot((Math.abs(X) - 25) / 13, (Y - my - F.mouth.open - 15) / 8) < 1 && b.dens < .95;
  const furry = (X, Y) => Y > cheek(X) && !bald(X, Y);
  const beardShape = () => { const p = []; for (let i = -20; i <= 20; i++) { const X = i / 20 * W * 1.04; p.push([X, cheek(X)]); } x.beginPath(); x.moveTo(...p[0]); for (const q of p) x.lineTo(...q); x.lineTo(W * 1.2, F.end + 60); x.lineTo(-W * 1.2, F.end + 60); x.closePath(); };
  if (b.dens > .05) {
    x.save(); beardShape(); x.clip(); const g = x.createLinearGradient(0, 20, 0, F.end); g.addColorStop(0, fade(b.c, b.dens * .55)); g.addColorStop(.45, fade(b.c, b.dens * .85)); g.addColorStop(1, fade(mix(b.c, '#120806', .25), b.dens * .92)); x.fillStyle = g; x.fillRect(-200, -40, 400, 400); x.restore();
    const full = b.dens > .6, n = full ? 2600 : 5600 * b.dens; for (let i = 0; i < n; i++) { const X = (R() * 2 - 1) * W, Y = lerp(-10, F.end, R()); const y0 = cheek(X); if (Y < y0 - (full ? 7 : 3) * R() || bald(X, Y)) continue; const a = 1.57 - X / W * (full ? .75 : .3) + (R() - .5) * .8; x.globalAlpha = full ? .85 : .5; strand(X, Y, Math.abs(X) < mw && Y < my ? 1.57 - Math.sign(X) * .95 + (R() - .5) * .5 : a, full ? 7 + 12 * R() : 2 + 2.4 * R(), full ? 1.7 : 1.5, tone(b.c, full ? .55 : .2), (R() - .5) * 5); } x.globalAlpha = 1;
  }

  // smile lines, then the mouth
  const M = F.mouth, sm = u => my + M.curve * (1 - u * u) - (M.tilt || 0) * u; // the corner line of the smile
  for (const s of [-1, 1]) { line([[s * 27 * f.nose, F.nose.y - 12], [s * (mw * .82), my - 34], [s * (mw * 1.13), my - 8], [s * (mw * 1.1), my + 14]], deep, 4, .5 * (F.fold ?? 1)); line([[s * (mw * 1.0), my - 9], [s * (mw * 1.08), my + 1], [s * (mw * 1.03), my + 10]], ink, 3.4, .7); }
  { const N = 14, up = [], lo = [], lipUp = [], lipLo = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, k = 1 - u * u, X = u * mw; up.push([X, sm(u) - M.curve * .42 * k + (Math.abs(u) < .12 ? 1.5 : 0)]); lo.push([X, sm(u) + M.open * k ** .75 - M.curve * .1 * k]); lipUp.push([X * 1.03, up[i][1] - 8.5 * (M.lip ?? 1) * k ** .6 + (i === N / 2 ? 3 : 0)]); lipLo.push([X * 1.01, lo[i][1] + 12 * (M.lip ?? 1) * k ** .7]); }
    const lip = mix(f.skin, '#b0433f', .5); path([...lipUp, ...lipLo.slice().reverse()]); x.fillStyle = lip; x.fill(); soft(-8, lipLo[7][1] - 6, 30, 7, '#ffe1d2', .55); soft(0, lipLo[7][1] + 11, 44, 11, deep, .5);
    if (M.open > 3) { path([...up, ...lo.slice().reverse()]); x.fillStyle = '#4a1518'; x.fill(); x.save(); x.clip(); const t = []; for (let i = 0; i <= N; i++) t.push([lo[i][0], lerp(up[i][1], lo[i][1], .82)]); path([...up.map(([a, c]) => [a, c - 3]), ...t.reverse()]); x.fillStyle = '#fbf6ea'; x.fill(); for (const v of [0, 1, 2, 3, 4]) for (const s of v ? [-1, 1] : [1]) { const X = s * v * mw * (.235 - v * .012); line([[X, my - 14], [X, my + M.open + 14]], '#a08a78', 1.2, .55); } soft(mw * .95, my + 4, 24, 26, '#4a1518', .7); soft(-mw * .95, my + 4, 24, 26, '#4a1518', .7); x.restore(); line(up, ink, 3); line(lo, ink, 2, .6); }
    else line(up.map(([a, c], i) => [a, (c + lo[i][1]) / 2]), ink, 3.4, .9); }

  // nose
  { const n = f.nose, y = F.nose.y, w = F.nose.w * n; soft(w * .75, y - 34, 15, 44, deep, .5); soft(-w * .75, y - 40, 9, 36, deep, .26); soft(-1, y - 44, 8, 42, glow, .8); soft(-2, y - 5, w * .75, 15, red, .4); soft(-4, y - 9, 10, 8, '#fff2e4', .75); soft(0, y + 15, w * 1.4, 9, deep, .55);
    for (const s of [-1, 1]) { line([[s * w * .78, y - 17], [s * w * 1.1, y - 6], [s * w * 1.0, y + 7], [s * w * .62, y + 8]], ink, 3, .8); x.fillStyle = ink; x.globalAlpha = .85; x.beginPath(); x.ellipse(s * w * .47, y + 7, w * .23, 3.6, s * -.25, 0, TAU); x.fill(); x.globalAlpha = 1; } line([[-w * .3, y + 11], [0, y + 14 + (F.nose.tip || 0)], [w * .3, y + 11]], ink, 2.8, .75); line([[w * .5, -8], [w * .42, y - 44], [w * .6, y - 22]], deep, 3, .45); }

  // eyes
  for (const s of [-1, 1]) { const e = F.eye, X = s * F.eyeX, q = (a, c) => [X + s * a, c + (F.tilt || 0) * a * -.06], up = [q(-e.w, 4), q(-e.w * .5, -e.h * .72), q(1, -e.h), q(e.w * .6, -e.h * .66), q(e.w, 0)], lo = [q(e.w, 0), q(e.w * .45, e.low), q(-e.w * .3, e.low + .6), q(-e.w, 4)];
    x.beginPath(); curve(x, up); const lp = lo.slice(1); x.lineTo(...lo[0]); x.quadraticCurveTo(...q(e.w * .1, e.low * 1.9), ...lp.at(-1)); x.closePath(); x.fillStyle = '#f7f1e8'; x.fill(); x.save(); x.clip(); const ix = X + 1.5, iy = -e.h * .16, r = e.iris || 10.5; x.fillStyle = f.eyes; x.beginPath(); x.arc(ix, iy, r, 0, TAU); x.fill(); x.strokeStyle = mix(f.eyes, '#000000', .55); x.lineWidth = 2.4; x.stroke(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; strand(ix + Math.cos(a) * 4, iy + Math.sin(a) * 4, a, r * .5, 1, mix(f.eyes, '#ffe9c8', .32)); } x.fillStyle = '#0d0808'; x.beginPath(); x.arc(ix, iy, r * .48, 0, TAU); x.fill(); soft(X, -e.h, e.w * 1.2, e.h * .9, '#30140e', .6); x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ix - 3.6, iy - 3.8, 2.8, 0, TAU); x.fill();
    line(up, '#22100c', 4.6); line(lo, ink, 2.2, .6); line(up.map(([a, c], i) => [a + s * 1, c - (e.fold ?? 7) + (i === 0 || i === 4 ? 4 : 0)]), deep, 2.6, .75); line([q(-e.w * .8, 12), q(0, e.low + 9), q(e.w * .8, 10)], deep, 2.6, .3 + .3 * (e.bag || 0)); if (e.bag) soft(X, e.low + 10, e.w * 1.1, 9, deep, .28 * e.bag); for (let i = 0; i < (e.crow || 0); i++) line([q(e.w + 7, -3 + i * 6), q(e.w + 15, -5 + i * 9), q(e.w + 21, -8 + i * 13)], deep, 2, .55);
    // brow
    const B = F.brow, n = 150; for (let i = 0; i < n; i++) { const t = R(), a = lerp(B.in, B.out, t), y = B.y - B.arch * Math.sin(Math.min(1, t * 1.15) * 2.35) * 1 + (B.drop || 0) * t * t, w = B.w * (t < .15 ? .65 + t * 2.3 : 1 - Math.max(0, t - .55) * 1.6); x.globalAlpha = .9 * (B.dens ?? 1); strand(s * a, y + (R() - .5) * w, s > 0 ? -.75 + t * 1.15 : Math.PI + .75 - t * 1.15, 9 + 5 * R(), 2, tone(f.brow.c, .3), 1); } x.globalAlpha = 1; }
  if (F.lines) for (let i = 0; i < F.lines; i++) line([[-W * .45, -92 - i * 20], [-W * .15, -96 - i * 20], [W * .15, -95 - i * 20], [W * .45, -91 - i * 20]], deep, 2.2, .28);

  x.restore(); x.save(); if (puff) { x.beginPath(); x.rect(-300, -45, 600, 500); x.clip(); } path(head); x.strokeStyle = ink; x.lineWidth = 3.4; x.stroke(); x.restore(); x.save(); path(head); x.clip();
  // hair on the head. line: [distance from the middle 0..1, y] where the forehead ends
  const H = F.hair, start = X => level(H.line, Math.abs(X) / W) + 3 * Math.sin(X * .23) + (H.sweep || 0) * X / W; x.lineCap = 'round';
  { x.save(); x.globalAlpha = 1; const steps = 7; for (let k = 0; k < steps; k++) { x.beginPath(); x.moveTo(-W * 1.2, F.top - 60); for (let i = -24; i <= 24; i++) { const X = i / 24 * W * 1.04; x.lineTo(X, start(X) - (k + .5) / steps * (H.soft || 10)); } x.lineTo(W * 1.2, F.top - 60); x.closePath(); x.fillStyle = fade(h.c, H.thin ? H.thin * .34 : .5); x.fill(); } x.restore(); }
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * W * 1.1, -70); x.lineTo(s * W * .86, -58); x.quadraticCurveTo(s * W * .84, -20, s * W * .93, 16); x.lineTo(s * W * 1.1, 16); x.fillStyle = fade(h.c, .72); x.fill(); }
  x.restore();
  const n = H.kind === 'buzz' ? 2600 : 1500; for (let i = 0; i < n; i++) { const X = (R() * 2 - 1) * W * 1.01, y1 = start(X), sideburn = Math.abs(X) > W * .86, y0 = Math.max(F.top - 2, F.top + (1 - Math.sqrt(Math.max(0, 1 - (X / W) ** 2))) * 118), Y = lerp(y0, sideburn ? 14 : y1, R() ** (H.thin ? 1.15 : .85)); if (Math.abs(X) > edge(Y) + 1) continue; const t = X / W;
    if (H.kind === 'buzz') { x.globalAlpha = Math.abs(t) > .72 ? .85 : H.thin ? .15 + .6 * H.thin : .8; strand(X, Y, 1.57 - t * .9 + (R() - .5) * .7, 4 + 5 * R(), 1.6, tone(h.c, .35)); }
    else { x.globalAlpha = .9; const a = H.kind === 'curls' ? R() * TAU : H.kind === 'fringe' ? 2.55 - t * .5 + (R() - .5) * .35 : H.kind === 'quiff' ? -1.45 + t * .9 + (R() - .5) * .45 : 1.57 - t * 1.0 + (R() - .5) * .9; strand(X, Y, sideburn ? 1.57 : a, sideburn ? 7 : H.kind === 'curls' ? 15 : 13 + 12 * R(), 2.2, tone(h.c, .5), H.kind === 'curls' ? 12 : (R() - .5) * 7); } } x.globalAlpha = 1;
  if (puff) for (let i = 0; i < 420; i++) { const t = R() * 2 - 1, k = R(), q = crest(t, k), a = H.kind === 'curls' ? R() * TAU : H.kind === 'quiff' ? -1.2 + t * .9 : H.kind === 'fringe' ? 2.7 - t * .6 : -1.57 + t * 1.2; strand(q[0], q[1] + 5, a + (R() - .5) * .6, H.kind === 'curls' ? 15 : 12, 2.4, tone(h.c, .55), H.kind === 'curls' ? 13 : 4); }

  // beard hairs that stick out over the outline
  if (b.dens > .8 && F.beardLong) for (let i = 0; i < 1500; i++) { const t = R() * 2 - 1, X = t * F.jaw; let y = F.end - 1; while (y > 70 && edge(y) < Math.abs(X)) y -= 2; const L = F.beardLong * (1 - Math.abs(t) ** (F.beardRound ? 5 : 1.8) * .75) * (.55 + .6 * R()); strand(X * .98, y - 4 - 14 * R(), 1.57 - t * .75 + (R() - .5) * .3, L + 8, 2.3, tone(b.c, .5), (R() - .5) * 6); }

  if (f.glasses) { const g = f.glasses; for (const s of [-1, 1]) { const X = s * F.eyeX, w = 41, hh = 28, p = [[X - s * w, -20], [X - s * w * .5, -hh], [X + s * w * .55, -hh], [X + s * w * 1.02, -20], [X + s * w * .92, 14], [X + s * w * .45, hh], [X - s * w * .4, hh], [X - s * w * .86, 14]]; path(p); x.fillStyle = 'rgba(225,240,250,.16)'; x.fill(); x.strokeStyle = g; x.lineWidth = 6.5; x.stroke(); x.strokeStyle = fade('#8e98a5', .8); x.lineWidth = 1.6; x.stroke(); line([[X - 24, -14], [X - 12, -20]], '#ffffff', 4, .65); line([[X + s * w * 1.0, -16], [s * (W + 3), -16]], g, 6.5); } line([[-(F.eyeX - 41), -14], [0, -20], [F.eyeX - 41, -14]], g, 6); }
}

/* ---------- the cardboard ---------- */
const S = 512, K = 1.02; // pixels a side, and pixels per drawing unit
/** Two pictures side by side: the printed front, and the back in bare cardboard with the back of the head on it. */
export function cutoutPicture(f) {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, sheet = document.createElement('canvas'), out = sheet.getContext('2d'); sheet.width = S * 2; sheet.height = S;
  [false, true].forEach((back, i) => {
    const art = make(), a = art.getContext('2d'); a.translate(S / 2, S / 2); a.scale(K, K); drawFace(a, f, back);
    const rim = make(), r = rim.getContext('2d'); for (const d of [5, 10]) for (let k = 0; k < 24; k++) r.drawImage(shape(f, make), Math.cos(k / 24 * TAU) * d, Math.sin(k / 24 * TAU) * d); r.globalCompositeOperation = 'source-in'; r.fillStyle = back ? '#b98f5e' : '#fbf8f0'; r.fillRect(0, 0, S, S);
    if (back) { r.globalCompositeOperation = 'source-atop'; for (let y = 0; y < S; y += 7) { r.fillStyle = y % 14 ? 'rgba(90,58,26,.1)' : 'rgba(255,235,200,.12)'; r.fillRect(0, y, S, 3); } }
    out.drawImage(rim, i * S, 0); out.drawImage(art, i * S, 0);
    if (back) { out.save(); out.translate(S * 1.5, S / 2 - 30); out.rotate(-.04); out.fillStyle = '#f6efdc'; out.fillRect(-112, -39, 224, 78); out.fillStyle = 'rgba(120,90,50,.25)'; out.fillRect(-112, 33, 224, 6); out.fillStyle = '#23180f'; out.font = '800 76px "Barlow Condensed", sans-serif'; out.textAlign = 'center'; out.textBaseline = 'middle'; out.fillText(f.name.toUpperCase(), 0, 4, 200); out.restore(); }
  }); shapes.delete(f); return sheet;
}
const shapes = new Map();
/** Outline shared by both sides, mirrored where it is seen from behind, so front and back match when it is cut out. */
function shape(f, make) { if (shapes.has(f)) return shapes.get(f); const c = make(), x = c.getContext('2d'); for (const s of [1, -1]) { x.setTransform(K * s, 0, 0, K, S / 2, S / 2); drawFace(x, f, false); } shapes.set(f, c); return c; }
