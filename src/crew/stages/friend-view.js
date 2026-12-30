// Cardboard faces and everyday clothes for the people in friends.js. The faces are drawn in friend-art.js: there is no photo in the game.
import * as THREE from 'three';
import { friend } from '../friends.js';
import { cutoutPicture } from './friend-art.js';

/** How much bigger than life the head is, and the height it grows from. */
export const BIG = 1.92, DEEP = 1.4, NECK = 1.535;

/* ---------- the face on cardboard ---------- */
const SIDE = .6, MIDDLE = 1.735, FRONT = .088, sheets = new Map(); let board;
/** Seven thin layers: printed front, five of brown card, printed back. One draw call. */
function boardGeometry() {
  if (board) return board; const P = [], N = [], U = [], C = [], I = [], h = SIDE / 2, n = 7, thick = .016;
  for (let k = 0; k < n; k++) { const z = thick * (.5 - k / (n - 1)), back = k === n - 1, mid = k && !back, b = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x * h, y * h, z); N.push(0, 0, back ? -1 : 1); U.push(back ? .75 - x * .25 : .25 + x * .25, .5 + y * .5); C.push(...(mid ? [.3, .19, .09] : [1, 1, 1])); } I.push(...(back ? [b, b + 2, b + 1, b, b + 3, b + 2] : [b, b + 1, b + 2, b, b + 2, b + 3])); }
  board = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) board.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); board.setIndex(I); return board;
}
/** Big cardboard face for the head joint, whose rest place is (0, 1.5, 0). Pictures are drawn once and kept, so do not dispose of them. */
export function cutout(who) {
  let m = sheets.get(who); if (!m) { const t = new THREE.CanvasTexture(cutoutPicture(friend(who))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: .5, roughness: .85, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .22;'); }; m.customProgramCacheKey = () => 'friend'; sheets.set(who, m); }
  const o = new THREE.Mesh(boardGeometry(), m); o.position.set(0, MIDDLE - 1.5, FRONT); o.castShadow = true; o.frustumCulled = false; return o;
}

/** Makes everything on the head joint bigger, hat included. */
export function grow(g, head) { const p = g.attributes.position, j = g.attributes.skinIndex; for (let i = 0; i < p.count; i++) if (j.getX(i) === head) p.setXYZ(i, p.getX(i) * BIG, NECK + (p.getY(i) - NECK) * BIG, p.getZ(i) * DEEP); return g; }

/** Suit "Own clothes": what each friend came in, with a scarf in the player's colour. s: the pen from skier-view.js. */
export function ownClothes(s, c, who) {
  const f = friend(who), w = f?.wear || { kind: 'hoodie', c: '#7f8a94', d: '#4a535c', e: '#eef0f0' }, flesh = f?.skin || '#d9a37e', x = s.x, Y = m => s.y('torso', m), F = s.front, ARMS = ['armL', 'armR'], LEGS = ['legL', 'legR'], shade = k => '#' + new THREE.Color(w.c).multiplyScalar(k).getHexString();
  s.all(['torso', ...ARMS], w.c); s.all(LEGS, w.kind === 'fleece' ? '#2a2c31' : '#33435a'); s.fill('torso', w.kind === 'fleece' ? '#2a2c31' : '#33435a', null, .925); for (const l of LEGS) s.strip(l, w.kind === 'fleece' ? '#33363c' : '#42556f', s.out(l), 5);
  if (w.kind === 'tee') { s.all(ARMS, flesh, null, 1.225); s.all(ARMS, shade(.8), 1.225, 1.236); s.fill('torso', shade(.8), .925, .937); if (w.text) { x.fillStyle = '#2a2a2c'; x.font = '700 26px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w.text, F, Y(1.29)); } }
  if (w.kind === 'plaid') { for (const p of ['torso', ...ARMS]) { const step = p === 'torso' ? 1 / 12 : 1 / 5, n = Math.round(1 / step); x.globalAlpha = .75; for (let i = 0; i < n; i++) s.strip(p, w.d, i * step, p === 'torso' ? 20 : 12); for (let m = .94; m < 1.5; m += .085) s.fill(p, w.d, m, m + .036); x.globalAlpha = .55; for (let i = 0; i < n; i++) s.strip(p, w.e, (i + .5) * step, 4); for (let m = .975; m < 1.5; m += .085) s.fill(p, w.e, m, m + .008); x.globalAlpha = 1; } s.strip('torso', '#1f1f22', 0, 34, .93, 1.5); s.strip('torso', '#c2452d', 0, 12, 1.12, 1.2); }
  if (w.kind === 'jumper') { s.all(ARMS, shade(.75), null, .955); s.fill('torso', shade(.75), .925, .965); if (w.e) { x.fillStyle = w.e; x.beginPath(); x.moveTo(F - 34, Y(1.5)); x.lineTo(F + 34, Y(1.5)); x.lineTo(F, Y(1.385)); x.fill(); x.strokeStyle = shade(.7); x.lineWidth = 6; x.beginPath(); x.moveTo(F - 36, Y(1.5)); x.lineTo(F, Y(1.38)); x.lineTo(F + 36, Y(1.5)); x.stroke(); } }
  if (w.kind === 'hoodie') { s.all(ARMS, shade(.82), null, .955); s.fill('torso', shade(.82), .925, .965); s.strip('torso', shade(.6), 0, 4, .93, 1.5); for (const k of [-1, 1]) { x.strokeStyle = w.d; x.lineWidth = 11; x.beginPath(); x.moveTo(F + k * 40, Y(1.5)); x.lineTo(F + k * 10, Y(1.36)); x.stroke(); x.strokeStyle = w.e; x.lineWidth = 4; x.stroke(); x.strokeStyle = shade(.75); x.lineWidth = 3; x.beginPath(); x.moveTo(F + k * 22, Y(1.13)); x.lineTo(F + k * 46, Y(1.0)); x.stroke(); } x.fillStyle = shade(.88); x.beginPath(); x.ellipse(s.back, Y(1.42), 58, 34, 0, 0, 7); x.fill(); }
  if (w.kind === 'fleece') { s.fill('torso', w.d, 1.36); s.all(ARMS, w.d, 1.38); x.fillStyle = w.e; x.beginPath(); x.moveTo(F - 24, Y(1.5)); x.lineTo(F + 24, Y(1.5)); x.lineTo(F, Y(1.33)); x.fill(); s.strip('torso', '#15161a', 0, 4, .93, 1.335); s.all(ARMS, w.d, null, .95); }
  s.fill('torso', flesh, 1.478); s.fill('torso', c, 1.412, 1.485); const dark = '#' + new THREE.Color(c).multiplyScalar(.62).getHexString(); s.fill('torso', dark, 1.444, 1.449); x.fillStyle = c; x.fillRect(F + 32, Y(1.42), 25, Y(1.2) - Y(1.42)); x.fillStyle = dark; x.fillRect(F + 32, Y(1.235), 25, 4); x.fillRect(F + 32, Y(1.25), 25, 4);
}
