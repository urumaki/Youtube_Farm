// What the crier's news is about, shown before his dais (the critic, 2026-12-24: a dozen announcements showed only a herald and backs): the
// pies on a table, the ball thrown over the square, a chariot or a jouster that rides through, the craftsmen's works, the Treasury's chest,
// a painted board. Each builder returns update(t, u, cheer).
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { boxGeo, cylGeo } from '../kit.js';
import { clamp01, ease } from './common.js';
import { mount, chariot, gallop, COATS } from './joust.js';
import { softCloud } from './soft.js';

const paint = (color, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const TAU = Math.PI * 2;

/** Draws a thing at the middle of a canvas, about `s` wide: the signs of a vote and the painted boards. */
export const DRAW = {
  pies(g, x, y, s) { g.fillStyle = '#7a4a1e'; g.beginPath(); g.ellipse(x, y + s * 0.16, s * 0.5, s * 0.2, 0, 0, Math.PI); g.fill(); g.fillStyle = '#d99a45'; g.beginPath(); g.ellipse(x, y + s * 0.14, s * 0.54, s * 0.3, 0, Math.PI, TAU); g.fill(); g.strokeStyle = '#8a4a1a'; g.lineWidth = s * 0.05; for (const k of [-0.24, 0, 0.24]) { g.beginPath(); g.moveTo(x + k * s - s * 0.05, y + s * 0.08); g.lineTo(x + k * s + s * 0.05, y - s * 0.08); g.stroke(); } },
  tugofwar(g, x, y, s) { g.lineCap = 'round'; for (const [c, w] of [['#6a4a22', 0.2], ['#e0bd78', 0.13]]) { g.strokeStyle = c; g.lineWidth = s * w; g.beginPath(); g.moveTo(x - s * 0.55, y + s * 0.06); g.quadraticCurveTo(x, y - s * 0.1, x + s * 0.55, y + s * 0.06); g.stroke(); } g.fillStyle = '#d23b2c'; g.beginPath(); g.moveTo(x - s * 0.1, y - s * 0.12); g.lineTo(x + s * 0.1, y - s * 0.12); g.lineTo(x, y + s * 0.32); g.fill(); },
  regatta(g, x, y, s) { g.fillStyle = '#8a5a2b'; g.beginPath(); g.moveTo(x - s * 0.5, y + s * 0.1); g.lineTo(x + s * 0.5, y + s * 0.1); g.quadraticCurveTo(x + s * 0.3, y + s * 0.36, x, y + s * 0.36); g.quadraticCurveTo(x - s * 0.3, y + s * 0.36, x - s * 0.5, y + s * 0.1); g.fill(); g.fillStyle = '#fff3d0'; g.beginPath(); g.moveTo(x, y - s * 0.42); g.lineTo(x + s * 0.36, y + s * 0.04); g.lineTo(x, y + s * 0.04); g.fill(); g.fillRect(x - s * 0.03, y - s * 0.42, s * 0.04, s * 0.54); },
  apple(g, x, y, s) { g.fillStyle = '#f0b52a'; g.beginPath(); g.ellipse(x - s * 0.13, y + s * 0.05, s * 0.27, s * 0.32, 0, 0, TAU); g.ellipse(x + s * 0.13, y + s * 0.05, s * 0.27, s * 0.32, 0, 0, TAU); g.fill(); g.fillStyle = '#fff0b0'; g.beginPath(); g.ellipse(x - s * 0.18, y - s * 0.08, s * 0.06, s * 0.1, 0.5, 0, TAU); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x, y - s * 0.22); g.lineTo(x + s * 0.05, y - s * 0.42); g.stroke(); g.fillStyle = '#5f8a3a'; g.beginPath(); g.ellipse(x + s * 0.17, y - s * 0.36, s * 0.14, s * 0.06, -0.4, 0, TAU); g.fill(); },
  cup(g, x, y, s) { g.fillStyle = '#e8b52c'; g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.4); g.lineTo(x + s * 0.3, y - s * 0.4); g.quadraticCurveTo(x + s * 0.26, y + s * 0.1, x, y + s * 0.12); g.quadraticCurveTo(x - s * 0.26, y + s * 0.1, x - s * 0.3, y - s * 0.4); g.fill(); g.fillRect(x - s * 0.04, y + s * 0.1, s * 0.08, s * 0.2); g.fillRect(x - s * 0.2, y + s * 0.28, s * 0.4, s * 0.1); g.strokeStyle = '#e8b52c'; g.lineWidth = s * 0.05; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + k * s * 0.3, y - s * 0.2, s * 0.12, s * 0.14, 0, 0, TAU); g.stroke(); } },
  hat(g, x, y, s) { g.fillStyle = '#7d8894'; g.beginPath(); g.ellipse(x, y + s * 0.1, s * 0.46, s * 0.12, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y + s * 0.08, s * 0.28, s * 0.32, 0, Math.PI, TAU); g.fill(); },
  helm(g, x, y, s) { g.fillStyle = '#a8241f'; g.beginPath(); g.ellipse(x + s * 0.12, y - s * 0.4, s * 0.28, s * 0.12, 0.3, 0, TAU); g.fill(); g.fillStyle = '#7d8894'; g.beginPath(); g.moveTo(x - s * 0.28, y + s * 0.38); g.lineTo(x - s * 0.3, y - s * 0.1); g.quadraticCurveTo(x, y - s * 0.62, x + s * 0.3, y - s * 0.1); g.lineTo(x + s * 0.28, y + s * 0.38); g.fill(); g.fillStyle = '#1d2228'; g.fillRect(x - s * 0.24, y - s * 0.08, s * 0.48, s * 0.07); for (const k of [-0.12, 0, 0.12]) g.fillRect(x + k * s - s * 0.015, y + s * 0.08, s * 0.03, s * 0.18); },
  arrow(g, x, y, s) { g.fillStyle = '#5a3a1a'; g.fillRect(x - s * 0.4, y - s * 0.09, s * 0.45, s * 0.18); g.beginPath(); g.moveTo(x, y - s * 0.28); g.lineTo(x + s * 0.4, y); g.lineTo(x, y + s * 0.28); g.fill(); },
};

/** A text at (x, y), as large as fits in `w`. */
export function fitText(g, text, x, y, w, px, color = '#4a2e1a') {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  do g.font = `bold ${px}px Georgia, serif`; while (g.measureText(text).width > w && (px -= 4) > 18);
  g.fillText(text, x, y);
}

const SHOWS = {
  /** a table before the dais, a pie as wide as a cartwheel, steaming, and stacks of small ones */
  pies({ add, front, group }) {
    const crust = paint('#d09a4c'), dark = paint('#8a4a22'), tin = paint('#8b8f94', 0.5, 0.5), cloth = paint('#e9dcc0');
    add(boxGeo(2.0, 0.07, 0.72), cloth, 0, 0.72, 0); for (const x of [-0.85, 0.85]) add(boxGeo(0.09, 0.7, 0.6), dark, x, 0.35, 0);
    const big = new THREE.Group(); big.position.y = 0.76; front.add(big);
    add(cylGeo(0.5, 0.42, 0.18, 30), tin, 0, 0.09, 0, big); add(new THREE.SphereGeometry(0.49, 30, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.42, 0.72), crust, 0, 0.17, 0, big); add(new THREE.TorusGeometry(0.47, 0.05, 8, 34).rotateX(Math.PI / 2).scale(1, 1, 0.74), crust, 0, 0.18, 0, big);
    for (const [x, r] of [[-0.18, 0.5], [0, 0.5], [0.18, 0.5]]) add(boxGeo(0.045, 0.03, 0.24).rotateX(0.55), dark, x, 0.36 - 0.05 * Math.abs(x) * 4, -0.12 * r, big);
    const stacks = [-0.74, 0.74].map((x, k) => { const s = new THREE.Group(); s.position.set(x, 0.76, 0); front.add(s); for (let i = 0; i < 5 + k; i++) { add(cylGeo(0.17, 0.14, 0.08, 18), i % 2 ? tin : dark, 0, 0.05 + i * 0.13, 0, s); add(new THREE.SphereGeometry(0.165, 18, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 1), crust, 0, 0.085 + i * 0.13, 0, s); } return s; });
    const steam = softCloud(group, 14, '#fff6e6', 0.3), v = new THREE.Vector3();
    return (t, u, cheer) => { stacks.forEach((s, k) => { s.rotation.z = (cheer ? 0.09 : 0.035) * Math.sin(t * (cheer ? 9 : 4) + k * 2); }); big.position.y = 0.76 + (cheer ? 0.05 * Math.abs(Math.sin(t * 9)) : 0); for (let i = 0; i < 14; i++) { const q = (t * 0.4 + i / 14) % 1; v.set(0.3 * Math.sin(i * 2.4) + 0.1 * Math.sin(q * 6 + i), 1.15 + 0.95 * q, 0.1 * Math.cos(i)).add(front.position); steam.put(i, v, 0.12 + 0.24 * q, Math.min(1, q * 5) * (1 - q)); } steam.end(); };
  },
  /** the ball goes from one side of the crowd to the other, over the lane before the dais */
  football({ front, M }) {
    const ball = new THREE.Group(), leather = paint('#7d5230', 0.75); const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 26, 18), leather); m.castShadow = true; ball.add(m);
    for (const r of [[0.5, 0], [0.5, Math.PI / 2]]) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.299, 0.008, 6, 40), M.clothIvory); s.rotation.set(r[0], r[1], 0); ball.add(s); }
    front.add(ball);
    const beat = 1.15, at = (t) => { const n = Math.floor(t / beat), q = t / beat - n, way = n % 2 ? -1 : 1; return { q, way, n }; };
    const f = (t) => { const { q, way } = at(t); ball.position.set(-1.0 * way + 2.0 * way * q, 1.95 + 5.2 * q * (1 - q), -1.2); ball.rotation.set(t * 3, 0, -way * t * 6); };
    f.catcher = (t) => { const { q, way } = at(t); return q > 0.8 ? { side: way, k: (q - 0.8) / 0.2 } : q < 0.2 ? { side: -way, k: 1 - q / 0.2 } : null; }; // (whose hands go up for it)
    return f;
  },
  race: (a) => ride(a, () => { const c = chariot(a.M, '#9b1b30', COATS[3]); return { g: c.g, step: (t) => { gallop(c.h, t * 13, 0.7); c.wheels.forEach((w) => { w.rotation.x = t * 9; }); c.D.r.g.rotation.x = -1.1 + 0.25 * Math.sin(t * 13); } }; }),
  joust: (a) => ride(a, () => { const m = mount(a.M, '#1d2f6f', COATS[2]), g = new THREE.Group(); g.add(m.h.g); return { g, step: (t, u, back) => { gallop(m.h, t * 12, 0.65); m.lance.rotation.x = back ? -1.15 : 0; } }; }),
  /** what the craftsmen make, and the gold medal that turns over it */
  guild({ add, front }) {
    const wood = paint('#a9713c'), iron = paint('#5b6068', 0.4, 0.6), crust = paint('#c98a3e'), clay = paint('#b0603a'), gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.8, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.55 }), red = paint('#a8241f');
    add(boxGeo(2.1, 0.07, 0.7), paint('#e9dcc0'), 0, 0.72, 0); for (const x of [-0.9, 0.9]) add(boxGeo(0.09, 0.7, 0.6), wood, x, 0.35, 0);
    const shoe = add(new THREE.TorusGeometry(0.15, 0.04, 8, 24, 4.4).rotateZ(-0.63), iron, -0.78, 0.95, -0.08); shoe.rotation.x = -0.2;
    for (const [x, y] of [[-0.42, 0.83], [-0.22, 0.83], [-0.32, 0.98]]) add(new THREE.SphereGeometry(0.12, 18, 12).scale(1.05, 0.7, 1.5), crust, x, y, 0);
    const stool = new THREE.Group(); stool.position.set(0.3, 0.76, 0); front.add(stool); add(cylGeo(0.17, 0.17, 0.05, 20), wood, 0, 0.32, 0, stool); for (let k = 0; k < 3; k++) { const l = add(cylGeo(0.02, 0.025, 0.33, 8), wood, 0.12 * Math.cos(k * 2.09 + 0.5), 0.16, 0.12 * Math.sin(k * 2.09 + 0.5), stool); l.rotation.set(0.16 * Math.sin(k * 2.09 + 0.5), 0, -0.16 * Math.cos(k * 2.09 + 0.5)); }
    add(new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.16, 0.1], [0.17, 0.2], [0.1, 0.32], [0.08, 0.36], [0.11, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 24), clay, 0.78, 0.76, 0);
    const medal = new THREE.Group(); medal.position.set(0, 1.42, -0.1); front.add(medal); add(cylGeo(0.2, 0.2, 0.035, 34).rotateX(Math.PI / 2), gold, 0, 0, 0, medal); add(new THREE.TorusGeometry(0.2, 0.025, 8, 34), gold, 0, 0, 0, medal); for (const s of [-1, 1]) { add(cylGeo(0.085, 0.085, 0.045, 5).rotateX(Math.PI / 2), gold, 0, 0, s * 0.012, medal); const r = add(boxGeo(0.07, 0.5, 0.012), red, s * 0.09, 0.4, 0, medal); r.rotation.z = -s * 0.36; }
    return (t) => { medal.rotation.y = 0.7 * Math.sin(t * 1.8); };
  },
  /** the Treasury's chest, open; the people throw their coins in */
  treasury({ add, front, M, seed }) {
    const gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.75, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.5 }), oak = paint('#7a4a26'), band = paint('#4a4d52', 0.45, 0.6);
    add(boxGeo(1.35, 0.6, 0.75), oak, 0, 0.3, 0); for (const x of [-0.5, 0, 0.5]) add(boxGeo(0.09, 0.63, 0.79), band, x, 0.3, 0); add(boxGeo(0.2, 0.22, 0.05), M.gold || gold, 0, 0.42, -0.4);
    const lid = new THREE.Group(); lid.position.set(0, 0.6, 0.37); front.add(lid); add(cylGeo(0.38, 0.38, 1.35, 20, 1, false).rotateZ(Math.PI / 2).scale(1, 0.55, 1), oak, 0, 0.05, -0.37, lid); lid.rotation.x = 1.75;
    const n = 90, heap = new THREE.InstancedMesh(cylGeo(0.055, 0.055, 0.018, 12), gold, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), r = (i, k) => rand01(seed, 'coin', i, k); front.add(heap);
    add(new THREE.SphereGeometry(0.6, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.38, 0.55), gold, 0, 0.56, 0);
    for (let i = 0; i < n; i++) { const a = r(i, 0) * TAU, d = Math.sqrt(r(i, 1)); p.set(Math.cos(a) * d * 0.58, 0.575 + 0.225 * Math.sqrt(Math.max(0, 1 - d * d)), Math.sin(a) * d * 0.31); heap.setMatrixAt(i, mt.compose(p, q.setFromEuler(e.set(r(i, 2) * 1.1 - 0.5, 0, r(i, 3) * 1.1 - 0.5)), one)); }
    const fly = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(cylGeo(0.075, 0.075, 0.022, 14), gold); front.add(m); return m; });
    return (t, u) => fly.forEach((m, i) => { const k = (t * 0.85 + i / 12) % 1, s = i % 2 ? 1 : -1; m.visible = u > 0.2; m.position.set(s * (1.25 - 1.1 * k) + 0.1 * Math.sin(i), 1.35 + 3.0 * k * (1 - k) - 0.6 * k, -1.5 + 1.45 * k); m.rotation.set(t * 11 + i, i, t * 9); });
  },
  crusade: (a) => board(a, (g) => { DRAW.apple(g, 256, 130, 210); fitText(g, 'LOST!', 256, 280, 420, 76, '#a8241f'); }),
  decree: (a) => board(a, (g) => { DRAW.hat(g, 78, 120, 130); DRAW.arrow(g, 168, 125, 70); DRAW.cup(g, 256, 128, 150); DRAW.arrow(g, 344, 125, 70); DRAW.helm(g, 436, 135, 140); fitText(g, 'WIN IT!', 256, 280, 420, 76); }),
  riddle: (a) => board(a, (g) => fitText(g, '?', 256, 180, 400, 300, '#1f4f9a'), a.story.step === 'answer' && a.answer ? (g) => fitText(g, a.answer.toUpperCase(), 256, 170, 440, 150, '#a8241f') : null),
};

/** A rider crosses the square at a gallop behind the front row, and comes back while the people cheer. */
function ride({ group, C }, build) {
  const { g, step } = build();
  group.add(g);
  return (t, u) => {
    const back = u > 0.6, k = back ? clamp01((u - 0.62) / 0.3) : clamp01((u - 0.02) / 0.3), way = back ? -1 : 1;
    g.visible = k > 0 && k < 1;
    g.position.set(C.x - way * 7.5 + way * 15 * k, 0, C.z + 0.02); g.rotation.y = way * Math.PI / 2;
    step(t, u, back);
  };
}

/** A painted board on an easel; with `after`, it turns over when the crier has read. */
function board({ add, front }, before, after = null) {
  if (typeof document === 'undefined') return () => {};
  const face = (draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = 340; const g = c.getContext('2d'); g.fillStyle = '#efe0b8'; g.fillRect(0, 0, 512, 340); g.strokeStyle = '#8a5a2b'; g.lineWidth = 12; g.strokeRect(10, 10, 492, 320); draw(g); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return new THREE.MeshStandardMaterial({ map, roughness: 0.9 }); };
  const wood = paint('#6b4427'), turn = new THREE.Group(); turn.position.set(0, 0.88, 0); front.add(turn);
  add(boxGeo(1.62, 1.1, 0.05), wood, 0, 0, 0, turn);
  add(new THREE.PlaneGeometry(1.52, 1.0).rotateY(Math.PI), face(before), 0, 0, -0.03, turn); if (after) add(new THREE.PlaneGeometry(1.52, 1.0), face(after), 0, 0, 0.03, turn);
  for (const x of [-0.6, 0.6]) add(boxGeo(0.07, 1.5, 0.07), wood, x, 0.7, 0.09).rotation.x = -0.12;
  return (t, u) => { turn.rotation.y = after ? Math.PI * ease(clamp01((u - 0.5) / 0.08)) : 0; turn.rotation.z = 0.03 * Math.sin(t * 5) * (u < 0.3 ? 1 : 0.4); };
}

/** The show for a story, if it has one: placed in the lane before the dais. */
export function stageShow(kind, { group, M, C, seed, story, answer }) {
  const build = SHOWS[kind];
  if (!build) return null;
  const front = new THREE.Group(); front.position.set(C.x, 0, C.z - (kind === 'treasury' ? 0.75 : 0.05)); group.add(front);
  const add = (geo, mat, x, y, z, parent = front) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  return build({ add, front, group, M, C, seed, story, answer });
}
