// "How did they lift stones to the top of a cathedral?" (src/sim/howto.js, episode 'crane'): the great wheel with a man inside, its thin axle,
// the iron claws, what happens if he trips, the crane that climbs with the tower, the wheel left under the roof.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { mouse } from '../beasts.js';
import { perchedPigeon } from './raptor.js';
import { V, lerp, clamp01, ease, ramp, during, mesh, group, std, move, rod, lamps, tellerSet, burst, talk, note } from './kit.js';
import { soldier, act, dustCloud, hills } from './yard.js';

const R = 2.4, AXR = 0.24, CY = 2.75; // the wheel, its axle (ten times thinner), the axle's height over the platform
/** The wheel alone, about the origin, its axle along z. */
function wheel(parent, r = R, w = 1.15, { boards = 30, spokes = 8 } = {}) {
  const g = group(parent), oak = std('#b0793f', { roughness: 0.8 }), dark = std('#7d5230', { roughness: 0.85 }), k = r / R;
  for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(r, 0.1 * k, 8, 60), dark, g, 0, 0, (s * w) / 2); for (let i = 0; i < spokes / 2; i++) { const sp = mesh(boxGeo(0.12 * k, 2 * r, 0.09 * k), dark, g, 0, 0, (s * w) / 2); sp.rotation.z = (i * Math.PI) / (spokes / 2); } }
  for (let i = 0; i < boards; i++) { const a = (i / boards) * Math.PI * 2, m = mesh(boxGeo(0.44 * k, 0.06 * k, w), i % 5 ? oak : std('#c98f50', { roughness: 0.8 }), g, r * Math.sin(a), -r * Math.cos(a), 0); m.rotation.z = a; }
  return g;
}
/** Claws that bite: set(open) 0 shut on the stone .. 1 open. The rope hangs them from (0, 0). */
function tongs(M, parent, s = 1) {
  const g = group(parent), ir = new THREE.MeshStandardMaterial({ color: '#565b62', roughness: 0.45, metalness: 0.7 }), arms = [-1, 1].map((q) => { const a = group(g, 0, -0.75 * s, 0), c = new THREE.CatmullRomCurve3([V(-q * 0.34, 0.5, 0.05 * q), V(0, 0, 0.05 * q), V(q * 0.7, -0.28, 0.05 * q), V(q * 0.86, -0.72, 0), V(q * 0.7, -1.1, 0)].map((p) => p.multiplyScalar(s))); mesh(new THREE.TubeGeometry(c, 40, 0.065 * s, 10), ir, a); mesh(new THREE.ConeGeometry(0.075 * s, 0.24 * s, 10), ir, a, q * 0.66 * s, -1.12 * s, 0).rotation.z = q * 1.75; return a; });
  mesh(cylGeo(0.1 * s, 0.1 * s, 0.24 * s, 16).rotateX(Math.PI / 2), M.gold, g, 0, -0.75 * s, 0); const ring = mesh(new THREE.TorusGeometry(0.13 * s, 0.035 * s, 8, 20), ir, g, 0, -0.02 * s, 0), rs = [0, 1].map(() => rod(g, ir, 0.028 * s, 6));
  return { g, ring, set(open) { arms.forEach((a, i) => { const q = i ? 1 : -1; a.rotation.z = q * 0.34 * open; const top = V(-q * 0.34 * s, 0.5 * s, 0.05 * q * s).applyAxisAngle(V(0, 0, 1), a.rotation.z).add(V(0, -0.75 * s, 0)); rs[i].set(V(0, -0.1 * s, 0), top); }); } };
}
const block = (parent, w = 1.2, h = 0.8, d = 0.9, c = '#cfc3a6') => mesh(boxGeo(w, h, d), std(c, { roughness: 0.95 }), parent);

export function buildCrane({ M, teller }) {
  const mans = '#a5562f', JX = 4.1, JY = 6.4; // the jib's pulley
  /** The whole machine on its platform, the platform's top at y 0: { g, set(a, len, open) } a: the wheel's angle, len: rope below the pulley. */
  const machine = (parent) => {
    const g = group(parent), b = new Builder(), w = wheel(g); w.position.set(0, CY, 0);
    for (const z of [-0.85, 0.85]) { for (const x of [-1, 1]) b.add('woodDark', boxGeo(0.22, 3.3, 0.2), x * 0.75, 1.45, z, 0, 0, x * 0.42); b.add('woodDark', boxGeo(5.2, 0.22, 0.22), 0, 0.11, z); } b.add('woodDark', boxGeo(0.26, 6.6, 0.26), 2.75, 3.3, 0); b.add('woodDark', boxGeo(3.4, 0.24, 0.24), 3.1, 6.5, 0); b.add('woodDark', boxGeo(0.18, 2.1, 0.18), 3.35, 5.6, 0, 0, 0, -0.75); b.add('woodDark', boxGeo(0.2, 0.2, 2.2), 2.75, 0.1, 0); g.add(b.build(M));
    const axle = group(g, 0, CY, 0); mesh(cylGeo(AXR, AXR, 3.0, 20).rotateX(Math.PI / 2), std('#c98f50', { roughness: 0.7 }), axle, 0, 0, 0.35); const coil = group(axle), rm = std('#e3cf9a', { roughness: 1 }); for (let i = 0; i < 9; i++) mesh(new THREE.TorusGeometry(AXR + 0.03, 0.036, 6, 22), rm, coil, 0, 0, 0.95 + i * 0.075); const mark = mesh(boxGeo(0.06, 0.06, 0.8), M.gold, axle, 0, AXR + 0.05, 1.25);
    const pul = mesh(cylGeo(0.26, 0.26, 0.14, 24).rotateX(Math.PI / 2), M.iron, g, JX, JY, 0.2), r1 = rod(g, rm, 0.036, 8), r2 = rod(g, rm, 0.036, 8), T = tongs(M, g, 0.62), st = block(g, 0.76, 0.62, 0.66); mark.visible = false; pul.rotation.z = 0;
    return { g, w, axle, st, T, mark, set(a, len, open = 0, held = true) { w.rotation.z = a; axle.rotation.z = a; r1.set(V(-0.05, CY + AXR + 0.03, 1.2), V(JX - 0.1, JY + 0.26, 0.2)); const p = V(JX + 0.26, JY - len, 0.2); r2.set(V(JX + 0.26, JY, 0.2), p); T.g.position.copy(p); T.set(open); if (held) st.position.set(p.x, p.y - 1.13 * 0.62 - 0.31, p.z); } };
  };
  // ---- the top of the wall: masonry unfinished, the country far below
  const Y = new THREE.Group(); hills(Y, { near: 1, y: -30, ground: '#7d9a4a' });
  const stoneWall = (parent, x0, x1, y0, y1, z, key) => { const cs = ['#cfc3a6', '#c3b697', '#d8cdb2', '#bcae8d'].map((c) => std(c, { roughness: 0.95 })); let j = 0; for (let y = y1; y > y0; y -= 0.7, j++) for (let x = x0 - (j % 2 ? 0.6 : 0); x < x1; x += 1.2) { const a = Math.max(x, x0), c = Math.min(x + 1.2, x1); if (c - a > 0.05) mesh(boxGeo(c - a - 0.02, 0.68, 2.6), cs[Math.floor(rand01(key, j, Math.round(x * 10)) * 4)], parent, (a + c) / 2, y - 0.35, z); } };
  stoneWall(Y, -3.6, 3.2, -9, -0.12, -0.1, 'cr'); mesh(boxGeo(7.2, 0.12, 2.9), M.wood, Y, -0.1, -0.06, -0.1);
  const K = machine(Y), man = soldier(M, mans), help = soldier(M, '#4f6f8a'); [man, help].forEach((P) => { P.cap.visible = false; P.hat.visible = true; }); Y.add(man.root, help.root);
  /** The man in the wheel, a little up its side; w the wheel's angle, up: how far ahead of the bottom he walks. */
  const walker = (t, w, o = {}) => { const up = o.up ?? 0.22; act(man, t, { at: [(R - 0.05) * Math.sin(up), CY - (R - 0.05) * Math.cos(up), 0], yaw: Math.PI / 2, ph: w * R * 5.2, amp: 0.62, lean: 0.16, ...o }); };
  const out = { group: Y, indoor: 0, phase: 0.3, radius: 9 };
  const loops = (color, n, r0) => { const mt = new THREE.MeshBasicMaterial({ color }), ge = new THREE.SphereGeometry(r0, 8, 6), ms = Array.from({ length: n }, () => { const m = mesh(ge, mt, Y); m.castShadow = false; m.visible = false; return m; }); return (at, k) => ms.forEach((m, i) => { m.visible = i / n < k; if (m.visible) m.position.copy(at(i / (n - 1))); }); };
  const pathW = loops('#ffd35a', 60, 0.06), pathR = loops('#ff6a3d', 16, 0.06), hide = () => { pathW(() => V(), 0); pathR(() => V(), 0); help.root.visible = false; man.root.visible = true; K.st.visible = true; K.mark.visible = false; man.root.scale.setScalar(1); };
  const crash = dustCloud(Y, V(JX + 0.3, -8.6, 0.4), { size: 0.9, r: 1.0, rise: 2, last: 2, key: 'crs' });

  // ---- the claws near
  const G = new THREE.Group(); hills(G, { near: 1, ground: '#8f8a72' }); const big = tongs(M, G, 1.7), bs = block(G, 2.1, 1.7, 1.8), gr = rod(G, std('#e3cf9a', { roughness: 1 }), 0.09, 12), push = [-1, 1].map((q) => { const a = group(G), m = new THREE.MeshBasicMaterial({ color: '#ff6a3d' }); mesh(cylGeo(0.07, 0.07, 0.7, 10).rotateZ(Math.PI / 2), m, a, q * 0.55, 0, 0); mesh(new THREE.ConeGeometry(0.2, 0.4, 16).rotateZ((q * Math.PI) / 2), m, a, q * 0.08, 0, 0); a.children.forEach((c) => { c.castShadow = false; }); return a; }), pull = group(G); { const m = new THREE.MeshBasicMaterial({ color: '#ffd35a' }); mesh(cylGeo(0.09, 0.09, 0.9, 10), m, pull, 0, 0, 0); mesh(new THREE.ConeGeometry(0.24, 0.45, 16), m, pull, 0, 0.62, 0); }
  { const mt = std('#8f7a5a', { roughness: 1 }); mesh(boxGeo(9, 0.3, 6), mt, G, 0, -0.14, 0); const c1 = castleOf(); c1.position.set(-7, 0, -16); G.add(c1); }
  // ---- the tower that grows, seen from far
  const F = new THREE.Group(); hills(F, { near: 1 }); const tw = group(F), mini = machine(F), rows = []; mini.g.scale.setScalar(0.62); { const cs = ['#cfc3a6', '#c3b697', '#d8cdb2', '#bcae8d'].map((c) => std(c, { roughness: 0.95 })); const pn = std('#3b4f66', { roughness: 0.3 }); for (let j = 0; j < 26; j++) { const r = group(tw, 0, j * 0.8, 0); for (let i = 0; i < 6; i++) mesh(boxGeo(1.18, 0.78, 6), cs[(i * 3 + j * 5) % 4], r, -3 + 0.6 + i * 1.2 - (j % 2 ? 0.0 : 0.0), 0.4, 0); for (const x of [-3.2, 3.2]) mesh(boxGeo(0.7, 0.8, 1.2), cs[j % 4], r, x, 0.4, 2.8); if (j % 9 > 1 && j % 9 < 8) for (const x of [-1.2, 1.2]) mesh(boxGeo(0.95, 0.8, 0.1), pn, r, x, 0.4, 3.0); if (j % 9 === 0) mesh(boxGeo(7.4, 0.22, 6.6), cs[1], r, 0, 0.1, 0); rows.push(r); } }
  const roof = group(F); { const s = new THREE.Shape(); s.moveTo(-3.9, 0); s.lineTo(3.9, 0); s.lineTo(0, 7.2); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 6.6, bevelEnabled: false }).translate(0, 0, -3.3), std('#5d6d7c', { roughness: 0.8 }), roof); mesh(boxGeo(0.12, 1.7, 0.12), M.gold, roof, 0, 7.8, 0); mesh(boxGeo(0.9, 0.12, 0.12), M.gold, roof, 0, 8.1, 0); }
  function castleOf() { const g = new THREE.Group(); stoneWall(g, -4, 6, 0, 11, 0, 'far'); return g; }
  // ---- under the roof, today
  const A = new THREE.Group(), ab = new Builder(); for (let i = 0; i < 6; i++) { const z = -3.6 + i * 1.5; for (const s of [-1, 1]) ab.add('woodDark', boxGeo(0.26, 9.6, 0.26), s * 2.95, 3.9, z, 0, 0, s * 0.62); ab.add('woodDark', boxGeo(5.4, 0.24, 0.24), 0, 5.6, z); } for (const s of [-1, 1]) for (let i = 0; i < 12; i++) ab.add(i % 2 ? 'timber' : 'wood', boxGeo(0.78, 0.07, 9.6), s * (5.4 - i * 0.455), 0.35 + i * 0.638, 0, 0, 0, -s * 0.95); for (let i = 0; i < 9; i++) ab.add(i % 2 ? 'wood' : 'woodDark', boxGeo(1.3, 0.14, 11), -5.2 + i * 1.3, -0.08, 0); ab.add('stone', boxGeo(13, 9, 0.4), 0, 4.4, -4.4); A.add(ab.build(M));
  const old = wheel(A); old.position.set(0, CY, -0.8); { const b2 = new Builder(); for (const z of [-1.65, 0.05]) for (const x of [-1, 1]) b2.add('woodDark', boxGeo(0.22, 3.3, 0.2), x * 0.75, 1.45, z, 0, 0, x * 0.42); b2.add('woodDark', cylGeo(AXR, AXR, 3, 18).rotateX(Math.PI / 2), 0, CY, -0.6); A.add(b2.build(M)); }
  const LA = lamps(A, V(3.6, 8.2, 5.5), V(0, 2.2, -0.5), { power: 420, fill: 120, warm: '#ffe3b8' }); LA.spot.angle = 0.8; const beam = mesh(new THREE.ConeGeometry(2.6, 9, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: 0.018, side: THREE.DoubleSide, depthWrite: false }), A, 1.8, 5.2, 2.0); beam.rotation.set(0.45, 0, -0.38); beam.castShadow = beam.receiveShadow = false;
  const webM = new THREE.LineBasicMaterial({ color: '#e8e6de', transparent: true, opacity: 0.7 }), web = (x, y, z, r, a0, a1) => { const p = []; const n = 6; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push(V(0, 0, 0), V(r * Math.cos(a), r * Math.sin(a), 0)); if (i < n) for (let k = 1; k <= 6; k++) { const b = lerp(a0, a1, (i + 1) / n), q = (r * k) / 6.4; p.push(V(q * Math.cos(a), q * Math.sin(a), 0), V(q * 0.93 * Math.cos((a + b) / 2), q * 0.93 * Math.sin((a + b) / 2), 0), V(q * 0.93 * Math.cos((a + b) / 2), q * 0.93 * Math.sin((a + b) / 2), 0), V(q * Math.cos(b), q * Math.sin(b), 0)); } } const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(p), webM); l.position.set(x, y, z); A.add(l); }; web(0.02, CY + 0.2, -0.16, 1.7, 0.02, 0.76); web(0.0, CY - 0.1, -0.16, 1.5, 3.2, 3.9); web(-2.6, 5.4, -0.2, 1.6, -1.55, -0.1);
  const bird = perchedPigeon(1.5); A.add(bird.g); bird.g.position.set(0.0, CY + R + 0.1, -0.25); bird.g.rotation.y = 0.9; const motes = Array.from({ length: 60 }, () => { const m = mesh(new THREE.SphereGeometry(0.014, 5, 4), new THREE.MeshBasicMaterial({ color: '#fff1cf' }), A); m.castShadow = false; return m; });
  // ---- the workshop, with a small one
  const S = tellerSet(M, teller), toy = group(S.g, -0.28, S.top, 0.62), tw2 = wheel(toy, 0.2, 0.11, { boards: 22 }); tw2.position.y = 0.24; for (const z of [-0.085, 0.085]) for (const q of [-1, 1]) { const l = mesh(boxGeo(0.02, 0.26, 0.018), M.woodDark, toy, q * 0.05, 0.12, z); l.rotation.z = q * 0.4; } mesh(cylGeo(0.014, 0.014, 0.22, 10).rotateX(Math.PI / 2), M.woodDark, toy, 0, 0.24, 0); const mou = mouse(); toy.add(mou.g); mou.g.scale.setScalar(0.38);
  const runToy = (t, v, on = true) => { mou.g.visible = on; tw2.rotation.z = -v; mou.g.position.set(0.03, 0.24 - 0.193 + 0.006 * Math.abs(Math.sin(t * 22)) * (on ? 1 : 0), 0); mou.g.rotation.set(0, Math.PI / 2, 0); mou.g.rotation.x = -0.12 + 0.05 * Math.sin(t * 22); };
  return {
    ask: { flash: { of: 'walk', at: (l) => l.word('never'), before: 1.4 } },
    teller: S.shot({ update(t, u, line, d) { const k = ramp(u, line.word('wheel') - 0.06, line.word('wheel') + 0.03), m = u > line.word('inside') - 0.1; runToy(t, Math.max(0, (u - line.word('wheel')) * d) * 2.2, m); talk(S.P, t, { l: V(lerp(-0.36, -0.5, k), lerp(1.0, 1.3, k), lerp(0.42, 0.5, k)), r: V(0.36, 1.0, 0.42), turn: -0.15 * k }); } }),
    walk: { ...out, cam: move(V(1.8, 3.3, 20.5), V(1.4, 2.6, 0), V(0.4, 2.8, 11.5), V(0.1, 2.55, 0)),
      update(t, u, line, d) { hide(); const w = u * d * 0.62; K.set(-w, 5.5 - w * AXR, 0); walker(t, w); },
      notes: [note('Never higher', V(0.6, 4.15, 0.7), (l) => l.word('never') - 0.02, (l) => l.word('but') - 0.02, { kind: 'bad' })],
      hits: () => [] },
    axle: { ...out, cam: move(V(4.2, 4.6, 12.5), V(0.4, 2.9, 0.3), V(3.4, 4.0, 10.5), V(0.4, 2.7, 0.4)),
      update(t, u, line, d) { hide(); const w = u * d * 0.6; K.set(-w, 5.0 - w * AXR, 0); walker(t, w); K.mark.visible = true; const a = line.word('thin') - 0.03, b = line.word('ten') - 0.04; pathR((q) => V((AXR + 0.12) * Math.sin(q * 6.28), CY + (AXR + 0.12) * Math.cos(q * 6.28), 1.72), ramp(u, a, a + 0.1)); pathW((q) => V((R + 0.2) * Math.sin(q * 6.28), CY + (R + 0.2) * Math.cos(q * 6.28), 0.7), ramp(u, b, b + 0.14)); },
      notes: [note('Thin axle', V(0, CY + 0.35, 1.8), (l) => l.word('thin') - 0.03, (l) => l.word('pulls') - 0.03), note('Ten times wider', V(0, CY + R + 0.35, 0.6), (l) => l.word('ten') - 0.02, (l) => l.word('pulls') - 0.02), note('Ten times stronger', V(0.1, CY + R + 0.35, 0.6), (l) => l.word('pulls'), 1, { kind: 'good' })] },
    grip: { group: G, indoor: 0, phase: 0.3, radius: 8, cam: move(V(3.0, 3.2, 13.0), V(0, 2.4, 0), V(1.8, 3.4, 11.2), V(0, 2.9, 0)),
      update(t, u, line, d) { const g0 = line.word('hold') - 0.1, k = ramp(u, 0.0, g0), up = ramp(u, line.word('harder') - 0.02, 1), lift = 1.5 * up, y = lerp(5.6, 3.64, k) + lift; big.g.position.set(0, y, 0); big.set(1 - ramp(u, g0, g0 + 0.07)); gr.set(V(0, y, 0), V(0, 16, 0)); bs.position.set(0, 0.86 + lift, 0); bs.rotation.y = 0.12 * Math.sin(t * 0.9) * up; big.g.rotation.y = bs.rotation.y;
        const p = ramp(u, line.word('harder', 1) - 0.04, line.word('harder', 1) + 0.05); push.forEach((a, i) => { const q = i ? 1 : -1; a.visible = p > 0; a.position.set(q * (1.45 - 0.12 * Math.sin(t * 6)), 1.33 + lift, 0.7); a.scale.setScalar(Math.max(0.01, p)); }); pull.visible = up > 0; pull.position.set(0.75, y + 0.2, 0.3); pull.scale.setScalar(Math.max(0.01, ramp(up, 0, 0.2))); },
      notes: [note('They bite', () => V(1.5, bs.position.y + 0.1, 1.0), (l) => l.word('bite') - 0.04, 1, { kind: 'good', down: true })],
      hits: (l) => [[l.word('hold'), 'clang']] },
    brake: { ...out, cam: move(V(1.8, 3.4, 21), V(1.5, 2.6, 0), V(1.5, 3.2, 19), V(1.4, 2.0, 0)),
      update(t, u, line, d) { hide(); const trip = line.word('trip') - 0.01, s = (u - trip) * d, w0 = trip * d * 0.55; if (s < 0) { const w = u * d * 0.55; K.set(-w, 3.4 - w * AXR, 0); walker(t, w); return; }
        const fall = 0.7 * s * s + 2.2 * s, land = Math.min(fall, 15), spin = s < 2.6 ? 4.6 * s * Math.min(1, 0.4 + s) : 4.6 * 2.6 + 4.6 * (1 - Math.exp(-(s - 2.6) * 1.1)) / 1.1, w = -w0 + spin; K.set(w, 3.4 - w0 * AXR + land, 0); const a = 0.22 + spin; // the wheel runs back, and he goes round with it
        act(man, t, { at: [(R - 0.42) * Math.sin(a), CY - (R - 0.42) * Math.cos(a), 0], yaw: Math.PI / 2, dip: 0.1, r: V(0.45, 1.5 + 0.1 * Math.sin(t * 20), 0.25), l: V(-0.45, 1.5 - 0.1 * Math.sin(t * 20), 0.25), amp: 0.7, ph: t * 15 }); man.root.rotation.set(0, Math.PI / 2, 0); man.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a)); },
      notes: [note('No brake', V(-0.3, CY + R + 0.35, 0.5), (l) => l.word('brake') - 0.03, (l) => l.word('trip') - 0.03, { kind: 'bad' })],
      hits: (l, d) => [[l.word('trip'), 'thud'], [Math.min(0.96, l.word('trip') + 2.6 / d), 'crash']] },
    climb: { group: F, indoor: 0, phase: 0.3, radius: 26, cam: move(V(8, 9, 36), V(0.6, 7.5, 0), V(6, 15, 50), V(0.4, 14.5, 0)),
      update(t, u, line, d) { const a = line.word('grows') - 0.12, e = line.word('until'), n = lerp(8, 26, ramp(u, a, e)), full = Math.floor(n); rows.forEach((r, j) => { r.visible = j < full + 1; r.scale.y = j === full ? Math.max(0.02, n - full) : 1; }); const y = Math.min(26, n) * 0.8; mini.g.position.set(0, y, 0); mini.set(-t * 1.6, 3 + 2 * Math.abs(Math.sin(t * 0.9)) + 3, 0); const k = ramp(u, line.word('roof') - 0.1, line.word('roof') + 0.03); roof.visible = k > 0; roof.position.y = y + 26 * (1 - k); mini.g.visible = k < 0.9; },
      notes: [note('The crane', () => mini.g.position.clone().add(V(0, 5.2, 0.5)), (l) => l.word('crane') - 0.03, (l) => l.word('until') - 0.03)],
      hits: (l) => [[l.word('roof') + 0.03, 'thud']] },
    left: { group: A, radius: 9, cam: move(V(-2.4, 2.4, 12.5), V(0, 3.2, -0.6), V(-1.2, 2.6, 10.2), V(0, 3.1, -0.6)),
      update(t, u) { old.rotation.z = 0.015 * Math.sin(t * 0.7); bird.head.rotation.y = 0.7 * Math.sign(Math.sin(t * 1.3)) * Math.min(1, Math.abs(Math.sin(t * 1.3)) * 4); motes.forEach((m, i) => m.position.set(-1 + 4.5 * rand01('mo', i) + 0.3 * Math.sin(t * 0.5 + i), ((rand01('mo', i, 'y') * 7 - t * 0.12) % 7 + 7) % 7, -1 + 5 * rand01('mo', i, 'z'))); u; },
      notes: [note('Still there', V(0.1, CY + R + 0.7, 0), (l) => l.word('still') - 0.03, 1, { kind: 'good' })] },
    joke: S.shot({ update(t, u, line) { runToy(t, t * 4); const k = ramp(u, line.word('like') - 0.02, line.word('like') + 0.05); talk(S.P, t, { l: V(-0.52, 1.0, 0.36), r: V(lerp(0.36, 0.42, k), lerp(1.0, 1.24, k), 0.42), turn: lerp(-0.2, 0.05, k), lean: 0.05 }); } }),
    end: S.end((t) => runToy(t, t * 4)),
  };
}
