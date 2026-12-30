// The players' own clothes: suits are painted on one small picture per person, hats are merged into the body, so a person is still one draw call.
import * as THREE from 'three';
import { COLORS } from '../data.js';

import { friend } from '../friends.js';
import { grow, ownClothes } from './friend-view.js';

/* ---------- where each part of the body sits on the 512 x 512 picture ---------- */
// part: [x, y, width, height, lowest and highest point on the body in metres]. The top strip stays white for skin, gloves and boots.
const PART = { torso: [0, 24, 512, 228, .86, 1.5], armL: [2, 260, 122, 250, .9, 1.47], armR: [130, 260, 122, 250, .9, 1.47], legL: [260, 260, 122, 250, .2, .96], legR: [388, 260, 122, 250, .2, .96] };
/** Place on the picture for a point: turn 0..1 round the part starting at the left hand side, y the height. No part: plain white. */
export function uvAt(part, turn, y) { const p = PART[part]; if (!p) return [.5, 1 - 10 / 512]; const [x, t, w, h, lo, hi] = p; return [(x + (1 - turn) * w) / 512, 1 - (t + (1 - Math.max(0, Math.min(1, (y - lo) / (hi - lo)))) * h) / 512]; }

const paint = (look, col) => COLORS[look.col < 0 ? col : look.col]?.c || COLORS[0].c;
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const light = c => { const h = {}; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); return h.l > .6; };
const over = c => light(c) ? '#24303d' : '#f7f2e6'; // reads well on top of c

/* ---------- suits ---------- */
// Drawing helpers in metres: s.torso(x, y) is a point, x sideways from the middle of the chest (or 'back'), wearer's left positive.
function pen(x) {
  const y = (p, m) => { const [, t, , h, lo, hi] = PART[p]; return t + (1 - (m - lo) / (hi - lo)) * h; };
  return {
    x, y, fill(p, c, lo, hi) { const [px, t, w, h] = PART[p], a = hi == null ? t - 3 : y(p, hi), b = lo == null ? t + h + 3 : y(p, lo); x.fillStyle = c; x.fillRect(px - 2, a, w + 4, b - a); },
    all(ps, c, lo, hi) { for (const p of ps) this.fill(p, c, lo, hi); },
    /** Upright stripe on a part. at: 0 front, .25 wearer's left, .5 back, .75 right. */
    strip(p, c, at, w, lo, hi) { const [px, t, pw, h] = PART[p], a = hi == null ? t : y(p, hi), b = lo == null ? t + h : y(p, lo); x.save(); x.beginPath(); x.rect(px, t, pw, h); x.clip(); x.fillStyle = c; const m = (.75 + at) % 1; for (const k of [-1, 0, 1]) x.fillRect(px + (m + k) * pw - w / 2, a, w, b - a); x.restore(); },
    out(p) { return p.endsWith('L') ? .25 : .75; },
    front: 384, back: 128,
  };
}
const ARMS = ['armL', 'armR'], LEGS = ['legL', 'legR'], TOP = ['torso', ...ARMS], WAIST = .955;
const zip = (s, c, lo = WAIST, hi = 1.5) => s.strip('torso', c, 0, 4, lo, hi);
const DRAW = [
  function jacket(s, c) { const d = mix(c, '#0c0f14', .5); s.all(TOP, c); s.all([...LEGS], '#262b33'); s.fill('torso', '#262b33', null, WAIST); s.fill('torso', d, 1.33); s.all(ARMS, d, 1.36); s.all(ARMS, d, null, .97); s.fill('torso', over(c), 1.32, 1.335); s.all(ARMS, over(c), 1.35, 1.363); zip(s, '#15181c');
    s.x.strokeStyle = d; s.x.lineWidth = 3; for (const k of [-1, 1]) { s.x.beginPath(); s.x.moveTo(s.front + k * 34, s.y('torso', 1.1)); s.x.lineTo(s.front + k * 52, s.y('torso', 1.0)); s.x.stroke(); } for (const l of LEGS) s.strip(l, '#3a414c', s.out(l), 12); },
  function eighties(s, c) { const set = ['#ff3f8e', '#ffd21f', '#12c4c4', '#6a3df0'].filter(q => q !== c), x = s.x; s.all([...TOP, ...LEGS], c); for (const m of [s.front, s.back]) set.slice(0, 3).forEach((q, i) => { const y = s.y('torso', 1.4 - i * .075), h = 25; x.fillStyle = q; x.beginPath(); x.moveTo(m - 128, y - 34); x.lineTo(m, y + 34); x.lineTo(m + 128, y - 34); x.lineTo(m + 128, y - 34 + h); x.lineTo(m, y + 34 + h); x.lineTo(m - 128, y - 34 + h); x.fill(); });
    s.fill('torso', '#f7f7f2', WAIST, 1.0); s.strip('torso', '#15181c', 0, 22, WAIST + .004, .996); set.slice(0, 3).forEach((q, i) => { s.all(ARMS, q, 1.3 - i * .055, 1.345 - i * .055); s.all(LEGS, q, .56 - i * .06, .61 - i * .06); }); zip(s, '#f7f7f2', 1.0); },
  function bib(s, c) { const x = s.x, d = mix(c, '#0c0f14', .45), o = over(c); s.all([...TOP, ...LEGS], c); for (const p of [...ARMS, ...LEGS]) { s.strip(p, d, s.out(p), 34); s.strip(p, o, s.out(p), 9); }
    s.fill('torso', '#f8f8f4', 1.02, 1.42); s.fill('torso', d, 1.395, 1.42); s.fill('torso', d, 1.02, 1.045); s.strip('torso', c, .25, 26, 1.02, 1.42); s.strip('torso', c, .75, 26, 1.02, 1.42); x.fillStyle = '#15181c'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const m of [s.front, s.back]) { x.font = '800 74px "Barlow Condensed", sans-serif'; x.fillText('4x4', m, s.y('torso', 1.25), 120); x.font = '800 27px "Barlow Condensed", sans-serif'; x.fillText('PANDA', m, s.y('torso', 1.105), 110); } },
  function stripes(s, c) { const base = light(c) ? '#33404f' : '#f3ead4', a = [c, mix(c, base, .4), mix(c, base, .7)]; s.all(TOP, base); s.all(LEGS, c); s.fill('torso', c, null, WAIST); a.forEach((q, i) => { s.fill('torso', q, 1.29 - i * .05, 1.33 - i * .05); s.all(ARMS, q, 1.29 - i * .05, 1.33 - i * .05); }); s.fill('torso', c, 1.44); s.all(ARMS, c, null, .955); zip(s, c); for (const l of LEGS) s.strip(l, base, s.out(l), 9); },
  function panda(s, c) { const x = s.x; s.all(['torso'], '#f6f4ee'); s.all([...ARMS, ...LEGS], '#17191c'); s.fill('torso', '#17191c', 1.3); s.fill('torso', '#17191c', null, .915); x.fillStyle = '#f6f4ee'; x.beginPath(); x.ellipse(s.front, s.y('torso', 1.3), 62, 26, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(s.front, s.y('torso', 1.12), 54, 48, 0, 0, 7); x.fill(); x.fillStyle = '#17191c'; x.beginPath(); x.arc(s.back, s.y('torso', .985), 17, 0, 7); x.fill(); s.fill('torso', c, 1.425); s.strip('torso', c, .06, 24, 1.3, 1.43); },
  function cow(s, c) { const x = s.x; s.all([...TOP, ...LEGS], '#f7f5f0'); x.fillStyle = '#1b1c1f'; // splodges: [x, y, size, squash]
    const blob = (X, Y, r, k) => { x.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.2832, q = r * (1 + .24 * Math.sin(a * 3 + X) + .14 * Math.cos(a * 2 + Y)); x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * q, Y + Math.sin(a) * q * k); } x.fill(); };
    for (const [X, Y, r, k] of [[345, 80, 32, .8], [432, 140, 36, .9], [368, 196, 24, .7], [262, 120, 30, 1.1], [120, 90, 44, .7], [58, 172, 30, .9], [172, 190, 32, .8]]) blob(X, Y, r, k);
    for (const p of [...ARMS, ...LEGS]) { const [X, Y, w, h] = PART[p]; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); for (const [a, b, r] of [[.25, .2, 22], [.78, .38, 25], [.35, .62, 24], [.85, .85, 22]]) blob(X + a * w, Y + b * h, r, 1.2); x.restore(); }
    s.fill('torso', c, 1.43); s.all(ARMS, c, null, .95); x.fillStyle = '#e8b02a'; x.beginPath(); x.moveTo(s.front - 8, s.y('torso', 1.43)); x.lineTo(s.front + 8, s.y('torso', 1.43)); x.lineTo(s.front + 14, s.y('torso', 1.37)); x.lineTo(s.front - 14, s.y('torso', 1.37)); x.fill(); },
  function knit(s, c) { const x = s.x, o = over(c), r = light(c) ? '#b3261e' : mix(c, '#0c0f14', .55); s.all(TOP, c); s.all(LEGS, '#2d3440'); s.fill('torso', '#2d3440', null, WAIST);
    const row = (p, m, kind, col, k = 8) => { const [px, , w] = PART[p], n = Math.round(w / k / 8) * 1, step = w / n, Y = s.y(p, m); x.fillStyle = col; const u = step / 8; for (let i = 0; i < n; i++) for (const [a, b] of kind) x.fillRect(px + i * step + a * u, Y + b * u, u + .4, u + .4); };
    const star = []; for (let i = 0; i < 7; i++) star.push([i, 3], [3, i], [i, i], [6 - i, i]); const zig = [[0, 3], [1, 2], [2, 1], [3, 0], [4, 1], [5, 2], [6, 3], [7, 4]], dots = [[1, 0], [2, 0], [5, 0], [6, 0]];
    s.fill('torso', r, 1.235, 1.345); s.all(ARMS, r, 1.235, 1.345); for (const p of TOP) { row(p, 1.345, star, o, p === 'torso' ? 5.3 : 5); row(p, 1.395, zig, o, 3); row(p, 1.222, zig, o, 3); for (const m of [1.16, 1.11, 1.06, 1.01, .96]) row(p, m, dots, o, 3); } s.fill('torso', r, 1.45); s.fill('torso', r, WAIST, .985); s.all(ARMS, r, null, .945); },
  function tuxedo(s, c) { const x = s.x, k = '#1a1c21', Y = m => s.y('torso', m), F = s.front; s.all([...TOP, ...LEGS], k); s.all(ARMS, '#f7f6f2', null, .937); for (const l of LEGS) s.strip(l, '#4a4f59', s.out(l), 7);
    x.fillStyle = '#f7f6f2'; x.beginPath(); x.moveTo(F - 40, Y(1.5)); x.lineTo(F + 40, Y(1.5)); x.lineTo(F, Y(1.08)); x.fill(); s.fill('torso', '#f7f6f2', 1.465); x.strokeStyle = '#555b66'; x.lineWidth = 7; x.beginPath(); x.moveTo(F - 43, Y(1.48)); x.lineTo(F, Y(1.07)); x.lineTo(F + 43, Y(1.48)); x.stroke();
    x.fillStyle = c; x.beginPath(); x.moveTo(F - 30, Y(1.475)); x.lineTo(F, Y(1.445)); x.lineTo(F + 30, Y(1.475)); x.lineTo(F + 30, Y(1.395)); x.lineTo(F, Y(1.425)); x.lineTo(F - 30, Y(1.395)); x.fill(); x.fillStyle = k; for (const m of [1.34, 1.27]) { x.beginPath(); x.arc(F, Y(m), 3.5, 0, 7); x.fill(); } x.fillStyle = '#737a86'; x.beginPath(); x.arc(F, Y(1.03), 5, 0, 7); x.fill(); x.fillStyle = c; x.fillRect(F + 52, Y(1.3), 24, 9); },
  ownClothes,
];
const mats = new Map();
/** Material for a suit in a colour. The last dozen are kept; a dropped one that is still worn simply uploads again. */
export function suitMaterial(look, col) {
  const c = paint(look, col), k = look.suit + c + (look.suit === 8 ? 'w' + look.who : look.who ? 'f' : ''); let m = mats.get(k); if (m) { mats.delete(k); mats.set(k, m); return m; }
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); DRAW[look.suit](pen(x), c, look.who); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 21);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .74, side: THREE.DoubleSide }); mats.set(k, m);
  if (look.who) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .22;'); }; m.customProgramCacheKey = () => 'friend'; } // a little light of their own, so a face can be told in the shade
  if (mats.size > 12) { const [old, q] = mats.entries().next().value; mats.delete(old); q.map.dispose(); q.dispose(); } return m;
}

/* ---------- hats ---------- */
// The skull is a ball of .108 round (0, 1.635, .012); goggles cover the front from 1.62 to 1.70.
const FUR = '#8a6748', V = (x, y) => new THREE.Vector2(x, y);
/** Adds hair and a hat to a body that has no helmet. head: number of the head joint. */
export function dressHead(body, look, col, head) {
  const c = paint(look, col), o = over(c), dark = mix(c, '#0c0f14', .4), P = [], N = [], C = [], I = [], M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  const add = (g, colour, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = 1) => { const [a, b, d] = Array.isArray(s) ? s : [s, s, s], n0 = P.length / 3, q = new THREE.Color(); const src = g.attributes.position.clone(); g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(a, b, d))); const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); q.set(typeof colour === 'function' ? colour(src.getX(i), src.getY(i), src.getZ(i)) : colour); C.push(q.r, q.g, q.b); } for (let i = 0; i < g.index.count; i++) I.push(n0 + g.index.getX(i)); g.dispose(); };
  const ball = (r, w = 20, h = 12, to = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, to), turn = (pts, n = 24) => new THREE.LatheGeometry(pts.map(p => V(...p)), n), ring = (r, t) => new THREE.TorusGeometry(r, t, 8, 28);
  if (look.hat && !look.who) { // hair at the back and sides, and the strap of the goggles
    add(ball(.114, 20, 12, 1.95), ['#3a2618', '#1d1a19', '#7a4a22', '#b98a48'][(look.hat * 3 + look.suit + col) % 4], [0, 1.641, -.004], [-.42, 0, 0]); add(ring(.117, .009), '#17191c', [0, 1.664, -.002], [Math.PI / 2, 0, 0], [1, 1.03, 1.6]); }
  const cap = (r, colour, y = 1.668, sy = 1, tilt = -.16) => add(ball(r, 28, 14, 1.62), colour, [0, y, -.008], [tilt, 0, 0], [1, sy, 1.06]);
  [
    () => { add(ball(.139, 32, 18, 1.9), (x, y) => Math.abs(x) < .03 && y > -.02 ? o : c, [0, 1.675, -.008], [look.who ? -.42 : -.1, 0, 0], [.98, 1, 1.1]); add(ring(.137, .008), dark, [0, 1.7, -.006], [Math.PI / 2 - .1, 0, 0], [.97, 1.09, 1]); for (const s of [-1, 1]) add(ball(.05, 12, 8), '#17191c', [s * .115, 1.628, -.01], [0, 0, 0], [.5, 1, .9]); },
    () => { cap(.128, (x, y) => y > .085 ? o : y > .06 ? c : y > .035 ? o : c, 1.69, 1.22); add(turn([[.124, -.028], [.14, -.024], [.143, .012], [.136, .03], [.12, .034]]), dark, [0, 1.705, -.008], [-.16, 0, 0], [1, 1, 1.06]); add(ball(.052, 12, 9), o, [0, 1.866, -.035]); },
    () => { add(ball(.17, 28, 14), c, [.03, 1.752, -.012], [-.12, 0, -.24], [1, .34, 1]); add(ring(.117, .012), dark, [0, 1.716, -.008], [Math.PI / 2 - .12, 0, 0], [1, 1.05, 1.2]); add(new THREE.CylinderGeometry(.006, .009, .04, 6), dark, [.044, 1.822, -.02], [0, 0, -.24]); },
    () => { cap(.132, c, 1.69, 1.02); add(new THREE.CapsuleGeometry(.04, .13, 5, 10), FUR, [0, 1.752, .112], [.15, 0, Math.PI / 2], [1, 1, .62]); add(ring(.13, .026), FUR, [0, 1.715, -.012], [Math.PI / 2 - .14, 0, 0], [1, 1.05, 1.1]); for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(.045, .085, 5, 10), FUR, [s * .122, 1.612, -.012], [0, 0, s * .08], [.55, 1, 1.05]); },
    () => { cap(.133, '#f6f4ee', 1.685, 1.05); add(ring(.13, .013), '#f6f4ee', [0, 1.7, -.01], [Math.PI / 2 - .16, 0, 0], [1, 1.06, 1]); for (const s of [-1, 1]) { add(ball(.05, 14, 10), '#17191c', [s * .098, 1.8, -.015], [0, 0, 0], [1, 1, .6]); add(ball(.027, 10, 8), '#17191c', [s * .05, 1.752, .104], [-.5, 0, s * -.5], [.8, 1.15, .45]); add(ball(.008, 6, 5), '#ffffff', [s * .047, 1.758, .117]); } add(ball(.014, 8, 6), '#17191c', [0, 1.732, .126], [0, 0, 0], [1.3, .8, .7]); },
    () => { const pts = 9, r = '#c8171d'; for (let i = look.who ? 1.4 : 0; i < pts; i++) { const t = i / pts, a = t * 1.5; add(ball(.124 * (1 - t * .8), 16, 10), r, [Math.sin(a) * t * .17, 1.715 + Math.sin(t * 2.3) * .15, -.012 - t * .1]); } add(ring(.124, .026), '#fbfaf6', [0, 1.716, -.008], [Math.PI / 2 - .14, 0, 0], [1, 1.05, 1.1]); add(ball(.04, 12, 9), '#fbfaf6', [.185, 1.795, -.13]); },
    () => { add(turn([[.121, -.02], [.124, .09], [.118, .095]]), '#f4f3ef', [0, 1.71, -.01], [-.1, 0, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832; add(ball(.068, 12, 9), i % 2 ? '#ffffff' : '#efeee9', [Math.sin(a) * .088, 1.852, -.028 + Math.cos(a) * .088], [0, 0, 0], [1, .95, 1]); } add(ball(.1, 14, 10), '#fbfbf8', [0, 1.875, -.03], [0, 0, 0], [1, .62, 1]); },
    () => { const met = (x, y) => y > .112 && y < .128 ? '#7d858c' : Math.sin(Math.atan2(x, .06) * 4) > 0 ? '#d3d8dc' : '#aeb6bc'; add(turn([[.0, -.03], [.128, -.03], [.126, -.02], [.1, .11], [.108, .118], [.1, .128], [.122, .24], [.118, .245], [.03, .275], [0, .277]], 8), met, [0, 1.735, -.012], [-.08, 0, 0]); add(ball(.02, 10, 8), '#15171a', [0, 2.025, -.036]); add(new THREE.CapsuleGeometry(.014, .1, 4, 8), '#15171a', [-.17, 1.9, -.022], [0, 0, -.16]); add(new THREE.CapsuleGeometry(.013, .045, 4, 8), '#15171a', [-.14, 1.96, -.026], [0, 0, 1.3]); add(new THREE.ConeGeometry(.04, .07, 4), '#c3cacf', [.12, 1.945, -.026], [0, 0, 2.6], [1, 1, .8]); },
    () => { add(new THREE.BoxGeometry(.3, .022, .3), '#e2561b', [0, 1.735, -.012], [-.08, 0, 0]); add(turn([[.112, 0], [.092, .075], [.091, .076], [.065, .165], [.064, .166], [.022, .31], [.0, .314]], 22), (x, y) => y > .0755 && y < .1655 ? '#fbfaf5' : '#ee6420', [0, 1.744, -.012], [-.08, 0, 0]); },
    () => { const f = '#8b5a34'; add(turn([[.12, 0], [.19, .0], [.215, .012], [.216, .018], [.19, .01], [.12, .012]], 32), f, [0, 1.722, -.01], [-.08, 0, 0], [1.05, 1, 1.12]); add(turn([[.123, 0], [.118, .05], [.108, .12], [.085, .135], [.04, .115], [0, .108]], 26), f, [0, 1.722, -.01], [-.08, 0, 0], [1, 1, 1.12]); add(turn([[.125, .008], [.1235, .034]], 26), c, [0, 1.722, -.01], [-.08, 0, 0], [1, 1, 1.12]); },
    () => {},
  ][look.hat]();
  const A = body.attributes, n0 = A.position.count, n = P.length / 3, g = new THREE.BufferGeometry(), join = (k, size, extra, Type = Float32Array) => { const a = new Type((n0 + n) * size); a.set(A[k].array); a.set(extra, n0 * size); g.setAttribute(k, new THREE.BufferAttribute(a, size)); }, w = uvAt();
  join('position', 3, P); join('normal', 3, N); join('color', 3, C); join('uv', 2, Array.from({ length: n * 2 }, (_, i) => w[i % 2])); join('skinIndex', 4, Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : head), Uint16Array); join('skinWeight', 4, Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1));
  g.setIndex([...body.index.array, ...I.map(i => i + n0)]); return look.who ? grow(g, head) : g;
}

/** The marked cloth of the body turns white, because the picture gives it its colour. */
export function bleach(g) { const a = g.attributes.color.clone(); for (let i = 0; i < a.count; i++) if (a.getX(i) >= 1.5) a.setXYZ(i, 1, 1, 1); const o = g.clone(); o.setAttribute('color', a); return o; }
