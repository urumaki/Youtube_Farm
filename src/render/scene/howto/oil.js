// "Did castles really pour boiling oil on the enemy?" (src/sim/howto.js, episode 'oil'): the price of a jug of oil, then a gate in a siege and what
// really came down from above it: boiling water, hot sand, stones through the holes in the floor, cold water on a fire.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, ramp, during, mesh, group, std, move, blaze, puffs, tableSet, tellerSet, talk, note } from './kit.js';
import { soldier, act, castle, pour, hills, dustCloud } from './yard.js';

const jugGeo = () => new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.62, 0.1], [0.85, 0.7], [0.8, 1.25], [0.42, 1.75], [0.36, 2.05], [0.5, 2.25], [0.42, 2.25], [0.29, 2.05], [0.3, 1.8]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
const cauldron = (M, parent, r = 0.42) => { const g = group(parent); mesh(new THREE.SphereGeometry(r, 26, 16, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: '#3a3b3f', roughness: 0.55, metalness: 0.5, side: THREE.DoubleSide }), g); mesh(new THREE.TorusGeometry(r * 0.97, 0.03, 8, 30).rotateX(Math.PI / 2), M.iron, g, 0, r * 0.25, 0); g.fill = mesh(new THREE.CircleGeometry(r * 0.93, 28).rotateX(-Math.PI / 2), std('#9fd0e2', { roughness: 0.15 }), g, 0, r * 0.12, 0); return g; };
function onion(parent, r = 0.1) { const g = group(parent); mesh(new THREE.SphereGeometry(r, 22, 16).scale(1, 0.88, 1), std('#c98a3e', { roughness: 0.45 }), g); mesh(new THREE.ConeGeometry(r * 0.28, r * 0.9, 10), std('#b9793a'), g, 0, r * 1.05, 0); return g; }

export function buildOil({ M, teller }) {
  // ---- the gate from outside
  const H = 6, Y = new THREE.Group(); hills(Y, { near: 1, ground: '#76934a' }); castle(M, Y, { w: 16, h: H, d: 1.6, gate: true }); castle(M, Y, { x: -9.3, w: 2, h: H, d: 1.6, tower: 0 }); castle(M, Y, { x: 9.3, w: 2, h: H, d: 1.6, tower: 0 });
  { const b = new Builder(); b.add('soil', boxGeo(4, 0.04, 26), 0, 0.01, 13); for (let i = 0; i < 5; i++) b.add(i % 2 ? 'woodDark' : 'wood', boxGeo(0.58, 2.72, 0.16), -1.18 + i * 0.59, 1.36, -0.35); for (const y of [0.5, 1.35, 2.2]) b.add('iron', boxGeo(2.95, 0.14, 0.08), 0, y, -0.23); b.add('stoneDark', boxGeo(12, 0.16, 1.6), 0, H - 1.35, -1.2); Y.add(b.build(M)); }
  const up = [soldier(M, '#2f4a7a'), soldier(M, '#2f4a7a')], foes = Array.from({ length: 4 }, (_, i) => soldier(M, i % 2 ? '#8a3a2e' : '#7c3b30')); [...up, ...foes].forEach((P) => Y.add(P.root));
  const pot = cauldron(M, Y, 0.46), water = pour(Y, { a: V(0, H + 0.95, 1.35), floor: 0.2, r: 0.2, n: 240, grain: 0.05, color: '#d2ecf6', key: 'oilw' }), sandP = pour(Y, { a: V(0, H + 0.95, 1.35), floor: 1.5, r: 0.2, n: 300, grain: 0.034, spread: 0.7, color: '#e0a14e', glow: '#c2571c', key: 'oils' }), cool = pour(Y, { a: V(0, H + 0.95, 1.35), floor: 0.4, r: 0.26, n: 260, grain: 0.055, color: '#7fc4e6', key: 'oilc' });
  const steam = puffs(Y, { at: V(0, 0.5, 1.7), n: 34, r: 0.9, size: 0.9, rise: 2.6, color: '#f4f8fa', opacity: 0.4, speed: 0.4, key: 'oilst' }), potSteam = puffs(Y, { at: V(0, H + 1.2, 1.0), n: 12, r: 0.2, size: 0.35, rise: 1.2, color: '#ffffff', opacity: 0.35, speed: 0.5, key: 'oilps' });
  const fire = blaze(Y, { spots: [[-0.6, 0.6, 0.75], [0, 0.75, 1.05], [0.6, 0.6, 0.8], [-0.25, 0.95, 0.6], [0.35, 0.95, 0.62]], y: 0.35, power: 60, light: V(0, 1.6, 1.8), key: 'oilfire' }), logs = Array.from({ length: 9 }, (_, i) => { const m = mesh(cylGeo(0.1, 0.12, 1.7, 9), M.woodDark, Y, -0.6 + 0.16 * i, 0.14 + 0.17 * (i % 3), 0.55 + 0.1 * (i % 2)); m.rotation.set(0, i * 1.3, Math.PI / 2 - 0.1 * (i % 3)); return m; }), smoke = puffs(Y, { at: V(0, 2.2, 0.7), n: 16, r: 0.6, size: 0.8, rise: 2.6, color: '#4a4743', opacity: 0.35, speed: 0.35, key: 'oilsm' });
  const shield = (P) => { const g = group(P.r.hand); mesh(cylGeo(0.44, 0.44, 0.05, 28).rotateX(Math.PI / 2), M.wood, g, 0, 0, 0.07); mesh(new THREE.TorusGeometry(0.44, 0.03, 8, 30), M.iron, g, 0, 0, 0.08); mesh(new THREE.SphereGeometry(0.1, 14, 10), M.iron, g, 0, 0, 0.1); return g; }, shields = foes.map(shield);
  /** The two on the wall tip the pot: k 0 upright .. 1 poured out. */
  const tip = (t, k, fill) => { pot.position.set(0, H + 0.95, 1.0 + 0.16 * k); pot.rotation.x = 1.75 * k; pot.fill.material.color.set(fill); up.forEach((P, i) => act(P, t, { at: [i ? 0.72 : -0.72, H - 0.55, 0.62], yaw: i ? -0.55 : 0.55, look: 0.35 * k, lean: 0.25 * k, r: V(i ? 0.34 : 0.1, 1.35, 0.52), l: V(i ? -0.1 : -0.34, 1.35, 0.52) })); };
  const rest = () => { water.at(-1); sandP.at(-1); cool.at(-1); steam.at(0, 0); potSteam.at(0, 0); smoke.at(0, 0); fire.at(0, 0); logs.forEach((m) => { m.visible = false; }); foes.forEach((P) => { P.root.visible = false; }); shields.forEach((s) => { s.visible = false; }); };
  const out = { group: Y, indoor: 0, phase: 0.3, radius: 10 };
  const flap = (t, i, k) => ({ r: V(lerp(0.36, 0.5, k), lerp(0.95, 1.6, k) + 0.18 * k * Math.sin(t * 17 + i), 0.2), l: V(-lerp(0.36, 0.5, k), lerp(0.95, 1.6, k) - 0.18 * k * Math.sin(t * 17 + i), 0.2) });

  // ---- the gatehouse cut open: the room above, the passage below
  const C = new THREE.Group(), cb = new Builder(), FY = 3.1; hills(C, { near: 1, ground: '#76934a' });
  const holesX = [-1.35, 0, 1.35]; { cb.add('stone', boxGeo(9, 9, 0.5), 0, 4.5, -2.6); for (const s of [-1, 1]) cb.add('stone', boxGeo(2.2, 9, 4.4), s * 3.8, 4.5, -0.6); cb.add('stoneDark', boxGeo(5.4, 0.08, 4.4), 0, 0.02, -0.6); cb.add('wood', boxGeo(5.5, 0.18, 4.4), 0, 6.9, -0.6);
    let a = -2.7; for (const x of [...holesX, 3.05]) { const e = x - 0.35; cb.add('stone', boxGeo(e - a, 0.5, 4.4), (a + e) / 2, FY, -0.6); if (x < 3) cb.add('stone', boxGeo(0.7, 0.5, 1.85), x, FY, -1.9); a = x + 0.35; } C.add(cb.build(M)); }
  const cl = new THREE.PointLight('#ffce93', 18, 0, 2); cl.position.set(0, 5.8, 1.2); C.add(cl); const cl2 = new THREE.PointLight('#cfe0f2', 14, 0, 2); cl2.position.set(0, 2.2, 2.5); C.add(cl2);
  const inUp = [soldier(M, '#2f4a7a'), soldier(M, '#2f4a7a')], inFoe = [soldier(M, '#8a3a2e'), soldier(M, '#7c3b30'), soldier(M, '#8a3a2e')], inSh = inFoe.map(shield); [...inUp, ...inFoe].forEach((P) => C.add(P.root));
  const rocks = Array.from({ length: 5 }, (_, i) => mesh(new THREE.DodecahedronGeometry(0.25, 1), std('#8f8576', { roughness: 0.95 }), C)), hw = pour(C, { a: V(1.35, FY + 0.5, 0.2), floor: 0.1, r: 0.14, n: 140, grain: 0.04, color: '#d2ecf6', key: 'hw' }), hp = cauldron(M, C, 0.34), hs = puffs(C, { at: V(1.35, 0.4, 0.3), n: 16, r: 0.4, size: 0.55, rise: 1.5, color: '#ffffff', opacity: 0.35, speed: 0.4, key: 'hs' }), rd = [0, 1, 2, 3, 4].map((i) => dustCloud(C, V(0, 0.2, 0.3), { size: 0.4, r: 0.4, rise: 0.6, last: 0.8, key: `rd${i}` }));

  // ---- the table: what oil is for; the old book
  const T = tableSet(M, { power: 330, candles: true }), pr = T.set('price'), clay = std('#b5673c', { roughness: 0.7 }), oilM = new THREE.MeshStandardMaterial({ color: '#d9a520', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.92 });
  const jug = group(pr); mesh(jugGeo(), clay, jug).scale.setScalar(1.5); mesh(new THREE.TorusGeometry(0.62, 0.11, 10, 26, Math.PI), clay, jug, -0.98, 2.5, 0).rotation.z = Math.PI / 2; const stream = mesh(cylGeo(0.075, 0.05, 1, 12), oilM, pr);
  const pan = group(pr, 1.75, 0.35, 1.9); mesh(cylGeo(1.65, 1.45, 0.42, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#4b4d52', roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide }), pan, 0, 0.2, 0); mesh(cylGeo(1.45, 1.45, 0.06, 40), M.iron, pan); mesh(boxGeo(2.6, 0.12, 0.34), M.iron, pan, 2.6, 0.35, 0); const film = mesh(cylGeo(1.5, 1.5, 0.05, 40), oilM, pan, 0, 0.12, 0), rings = Array.from({ length: 6 }, (_, i) => mesh(new THREE.TorusGeometry(0.28 + 0.05 * (i % 3), 0.08, 10, 26).rotateX(Math.PI / 2), std('#f0dcc0', { roughness: 0.4 }), pan, 0.85 * Math.cos(i * 1.05), 0.22, 0.85 * Math.sin(i * 1.05))), fry = puffs(pr, { at: V(1.75, 0.9, 1.9), n: 12, r: 0.8, size: 0.5, rise: 1.6, color: '#ffffff', opacity: 0.22, speed: 0.4, key: 'fry' });
  const lamp = group(pr, -1.9, 0, 3.6); mesh(new THREE.SphereGeometry(0.75, 28, 18).scale(1.25, 0.55, 1), clay, lamp, 0, 0.42, 0); mesh(new THREE.ConeGeometry(0.3, 0.9, 16).rotateZ(-Math.PI / 2 + 0.3), clay, lamp, 1.0, 0.55, 0); const lf = mesh(new THREE.SphereGeometry(0.2, 12, 12).scale(0.8, 2, 0.8), M.flame, lamp, 1.42, 0.98, 0), ll = new THREE.PointLight('#ffb55e', 30, 0, 2); ll.position.set(1.35, 1.5, 0.3); lamp.add(ll); lf.castShadow = false;
  const drop = mesh(new THREE.SphereGeometry(0.11, 14, 12).scale(1, 1.4, 1), oilM, pr);
  const bk = T.set('book'), book = group(bk, 0, 0.1, 0.6), pageM = std('#a8916a', { roughness: 0.95 }); book.rotation.x = 0.32; mesh(boxGeo(7.6, 0.16, 5.2), std('#6b3524'), book, 0, 0, 0); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(boxGeo(3.5 - 0.08 * i, 0.09, 4.8), pageM, book, s * 1.82, 0.13 + i * 0.08, 0);
  const ink = std('#4a3222', { roughness: 1 }), pic = group(book, 1.85, 0.5, 0), line = (x, z, w, d, m = ink) => mesh(boxGeo(w, 0.02, d), m, pic, x, 0, z); // a wall, a pot, something golden that falls, a man below
  line(-0.75, 0.2, 1.0, 2.6, std('#6d5d45', { roughness: 1 })); for (const x of [-1.13, -0.75, -0.37]) line(x, -1.2, 0.24, 0.3, std('#6d5d45', { roughness: 1 })); mesh(new THREE.CircleGeometry(0.3, 24).rotateX(-Math.PI / 2), ink, pic, 0.05, 0.012, -1.05); const gold = line(0.45, -0.1, 0.22, 1.7, std('#d9a520', { roughness: 0.4 })); mesh(new THREE.CircleGeometry(0.18, 20).rotateX(-Math.PI / 2), ink, pic, 0.5, 0.012, 1.0); line(0.5, 1.45, 0.3, 0.62); line(0.5, 1.2, 0.9, 0.09);
  const leaf = group(book, 0, 0.46, 0); for (let i = 0; i < 11; i++) mesh(boxGeo(2.7 - 0.7 * rand01('ln', i), 0.012, 0.09), ink, leaf, 1.8, -0.02, -1.9 + i * 0.37); mesh(boxGeo(3.4, 0.02, 4.7), pageM, leaf, 1.72, 0, 0);

  // ---- the kitchen
  const S = tellerSet(M, teller, { tagY: 2.3, dress(b, Z) { b.add('iron', cylGeo(0.3, 0.24, 0.34, 20), -1.45, 0.62, Z + 0.55); b.add('woodDark', boxGeo(0.7, 0.45, 0.6), -1.45, 0.22, Z + 0.55); for (let i = 0; i < 4; i++) b.add('clay', cylGeo(0.05, 0.05, 0.2, 8), -0.9 + i * 0.16, 2.3, Z + 0.12); } });
  const myJug = group(S.g); mesh(jugGeo(), clay, myJug).scale.setScalar(0.16); const on = onion(S.g, 0.1), soup = group(S.g); mesh(new THREE.SphereGeometry(0.17, 24, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#8a5a34', side: THREE.DoubleSide, roughness: 0.8 }), soup, 0, 0.17, 0); mesh(cylGeo(0.155, 0.155, 0.02, 24), std('#7d9a3a', { roughness: 0.35 }), soup, 0, 0.15, 0); const bone = mesh(cylGeo(0.012, 0.012, 0.2, 8), std('#efe6cf'), soup, 0.04, 0.2, 0); bone.rotation.z = 0.7; const stink = puffs(S.g, { at: V(0.26, 1.24, 0.6), n: 10, r: 0.09, size: 0.13, rise: 0.4, color: '#a9c25a', opacity: 0.4, speed: 0.4, key: 'stink' }), flies = Array.from({ length: 4 }, () => mesh(new THREE.SphereGeometry(0.011, 6, 5), new THREE.MeshBasicMaterial({ color: '#1c1a17' }), S.g));
  const bench = (t, soupOn) => { soup.visible = soupOn; stink.at(t, soupOn ? 1 : 0); flies.forEach((f, i) => { f.visible = soupOn; f.position.set(soup.position.x + 0.2 * Math.sin(t * (3 + i) + i * 2), soup.position.y + 0.3 + 0.07 * Math.sin(t * 7 + i), soup.position.z + 0.12 * Math.cos(t * (3.4 + i))); }); };

  return {
    ask: { flash: { of: 'sand', at: (l) => l.word('under'), before: 1.3 } },
    teller: S.shot({ update(t, u, line) { bench(t, false); on.position.set(-0.55, S.top + 0.09, 0.62); const k = ramp(u, line.word('them') - 0.1, line.word('them') + 0.05), sway = 0.12 * Math.sin(t * 1.8); myJug.visible = true; myJug.position.set(0.0 + 0.04 * sway, S.top + 0.12 * k, lerp(0.62, 0.42, k)); talk(S.P, t, { r: V(0.17, 1.12 + 0.1 * k, lerp(0.62, 0.5, k)), l: V(-0.17, 1.12 + 0.1 * k, lerp(0.62, 0.5, k)), turn: sway * k }); } }),
    price: { group: T.g, radius: 9, cam: move(V(1.0, 6.4, 16.5), V(0.1, 1.1, 1.2), V(0.4, 5.8, 15.2), V(0.0, 1.2, 1.2)),
      update(t, u, line, d) {
        T.show('price', t); const c = line.word('cook'), last = line.word('nobody'), lean = ramp(u, 0.0, c) * (1 - ramp(u, line.word('light') - 0.02, line.word('light') + 0.06)), end = ramp(u, last, last + 0.1), a = Math.max(lean * 1.25, end * 1.75); jug.position.set(-1.5, 0.05 + 1.5 * Math.max(lean, end), 0.6); jug.rotation.z = -a;
        jug.updateMatrixWorld(true); const lip = pr.worldToLocal(jug.localToWorld(V(0.7, 3.35, 0))), flow = u > c - 0.12 && lean > 0.9, l = Math.max(0.1, lip.y - 0.5); stream.visible = flow; stream.position.set(lip.x, lip.y - l / 2, lip.z); stream.scale.y = l; film.scale.setScalar(lerp(0.3, 1, ramp(u, c - 0.1, c + 0.1))); film.visible = u > c - 0.1; fry.at(t, ramp(u, c, c + 0.1)); rings.forEach((r, i) => { r.position.y = 0.22 + 0.04 * Math.sin(t * 16 + i * 2); });
        const lit = ramp(u, line.word('light') - 0.03, line.word('light') + 0.03); lf.visible = lit > 0.02; lf.scale.set(lit, lit * (1 + 0.1 * Math.sin(t * 14)), lit); ll.intensity = 30 * lit; const s = ((u - last - 0.1) * d) % 0.95; drop.visible = u > last + 0.1; drop.position.set(lip.x, lip.y - 0.12 - Math.max(0, s - 0.35) ** 2 * 7, lip.z); drop.scale.setScalar(Math.min(1, s / 0.35));
      },
      notes: [note('Food', V(1.75, 1.2, 1.9), (l) => l.word('cook') - 0.02, (l) => l.word('siege') - 0.03), note('Light', V(-0.48, 1.75, 3.6), (l) => l.word('light') - 0.02, (l) => l.word('siege') - 0.03), note('The last drops', V(0.4, 4.8, 0.6), (l) => l.word('nobody') + 0.05, 1, { kind: 'bad', free: true })] },
    water: { ...out, cam: move(V(3.6, 4.2, 14.5), V(0, 4.0, 0.6), V(2.4, 3.2, 12.6), V(0, 3.3, 0.8)),
      update(t, u, line, d) { // a ram at the gate; then the pot is tipped
        rest(); const go = line.word('water') - 0.07, s = (u - go) * d, k = ease(clamp01(s / 0.5)); tip(t, k, '#9fd0e2'); potSteam.at(t, 1 - k); water.at(s - 0.2, 2.6); const hit = s - 0.2 - water.T; steam.at(t, clamp01(hit * 2.5) * (1 - clamp01((hit - 3.2) / 1.5)));
        foes.forEach((P, i) => { const f = clamp01((hit - 0.12 * i) / 1.9), x = [-0.55, 0.5, -0.35, 0.75][i], z = [1.35, 1.55, 2.5, 2.75][i], sx = [-3.6, 3.3, -2.2, 2.4][i]; act(P, t, { at: [lerp(x, sx, f), 0.1 * Math.abs(Math.sin(f * 24)), lerp(z, z + 5.4, f)], yaw: hit > 0 ? Math.atan2(sx - x, 5.4) : Math.PI + 0.2 * (i % 2 ? 1 : -1), ph: hit > 0 ? f * 38 : 0, amp: hit > 0 && f < 1 ? 1.1 : 0, ...(hit > 0 ? flap(t, i, 1) : { r: V(0.3, 1.15 + 0.1 * Math.sin(t * 6 + i), 0.5), l: V(-0.3, 1.15 + 0.1 * Math.sin(t * 6 + i), 0.5) }) }); });
      },
      notes: [note('Boiling water', V(0.3, 8.1, 1.2), (l) => l.word('water') - 0.03, (l) => l.word('gets'), { free: true })],
      hits: (l, d) => [[l.word('water') + 1.35 / d, 'splash']] },
    sand: { ...out, cam: move(V(2.6, 3.8, 13.6), V(0, 3.8, 0.8), V(1.4, 1.9, 7.4), V(0.0, 1.45, 1.8)),
      update(t, u, line, d) {
        rest(); const go = line.word('sand') - 0.09, s = (u - go) * d, k = ease(clamp01(s / 0.5)); tip(t, k, '#d9893c'); sandP.at(s - 0.2, 1.5); const hit = s - 0.25 - sandP.T, w = clamp01(hit * 2) * (1 - 0.0 * u);
        foes.slice(0, 2).forEach((P, i) => { const f = clamp01(hit / 1.2), x = [-0.62, 0.62][i]; act(P, t, { at: [lerp(x * 0.5, x, f), 0.12 * w * Math.abs(Math.sin(t * 8 + i)), 1.5 + 0.5 * f], yaw: lerp(Math.PI, i ? -0.4 : 0.4, clamp01(hit * 2.5)) + 0.5 * w * Math.sin(t * 7 + i * 2), ph: t * 11 + i, amp: 0.5 * w, roll: 0.12 * w * Math.sin(t * 9 + i), r: hit > 0 ? V(0.12 + 0.2 * Math.sin(t * 12 + i), 1.0 + 0.35 * Math.abs(Math.sin(t * 5 + i)), 0.22) : null, l: hit > 0 ? V(-0.2, 0.95 + 0.25 * Math.sin(t * 13 + i), -0.2) : null, look: -0.1 }); });
      },
      notes: [note('Hot sand', V(0.3, 8.0, 1.2), (l) => l.word('sand') - 0.03, (l) => l.word('slides'), { kind: 'good', free: true }), note('Under the armour', V(0, 2.35, 2.0), (l) => l.word('stays') - 0.04, 1, { kind: 'bad', free: true })],
      hits: (l, d) => [[l.word('sand') + 1.0 / d, 'straw']] },
    holes: { group: C, indoor: 0, phase: 0.3, radius: 9, cam: move(V(0.9, 3.9, 15.0), V(0, 3.4, 0), V(0.4, 3.6, 13.0), V(0, 3.1, 0)),
      update(t, u, line, d) {
        const go = line.word('what') - 0.05, drops = [[-1.35, go], [0, go + 0.7 / d], [-1.35, line.word('big')], [0, line.word('stones')], [-1.35, line.word('stones') + 0.5 / d]], fallT = Math.sqrt(2 * (FY + 0.7) / 9.8); let duck = 0;
        rocks.forEach((m, i) => { const [x, at] = drops[i], s = (u - at) * d, y = FY + 0.9 - 4.9 * Math.max(0, s) ** 2; m.visible = s > -0.5 && s < 1.6; const land = y < 0.28; m.position.set(x + (land ? 0.25 * Math.min(1, s - fallT) : 0), land ? 0.24 : y, land ? 0.5 + 0.5 * Math.min(1, s - fallT) : 0.25); m.rotation.set(s * 4, s * 3, 0); rd[i](s - fallT + 0.05, t); });
        inUp.forEach((P, i) => { const x = i ? 0.75 : -0.72, a = i ? line.word('stones') : line.word('big'), w = during(u, a - 0.1, a + 0.03, 0.04); act(P, t, { at: [i ? 2.05 : x, FY + 0.25, -0.35], yaw: i ? -0.7 : 0.0, look: 0.45, lean: 0.25, r: V(0.25, 1.15 - 0.25 * w, 0.5), l: V(-0.25, 1.15 - 0.25 * w, 0.5) }); });
        const ps = (u - line.word('for')) * d; hp.position.set(1.35, FY + 1.1, 0.0); hp.rotation.x = 1.8 * ease(clamp01(ps / 0.4 + 0.3)); hw.at(ps, 1.6); hs.at(t, clamp01((ps - 0.7) * 2) * (1 - clamp01((ps - 2.4) / 1)));
        inFoe.forEach((P, i) => { const x = [-1.7, -0.3, 1.2][i]; duck = clamp01((u - go) * d * 3 + 0.5); act(P, t, { at: [x + 0.12 * Math.sin(t * 3 + i), 0.06, 0.1], yaw: -0.3 + 0.3 * i, dip: 0.12 * duck, look: -0.5 * (1 - duck), r: V(0.12, lerp(1.0, 1.62, duck), 0.12), l: V(-0.2, lerp(0.95, 1.5, duck), 0.15), ph: t * 9 + i, amp: 0.25 * duck }); inSh[i].visible = true; inSh[i].rotation.x = -1.35 * duck; });
      },
      notes: [note('Murder holes', V(0, FY + 0.35, 1.7), (l) => l.word('holes') - 0.04, (l) => l.word('what') - 0.04, { kind: 'bad' })],
      hits: (l, d) => [[l.word('what') - 0.05 + 0.85 / d, 'thud'], [l.word('big') + 0.85 / d, 'thud'], [l.word('stones') + 0.85 / d, 'thud']] },
    fire: { ...out, cam: move(V(2.4, 2.4, 10.5), V(0, 1.9, 0.4), V(2.6, 3.8, 14.0), V(0, 3.5, 0.6)),
      update(t, u, line, d) {
        rest(); logs.forEach((m) => { m.visible = true; }); const go = line.word('put') - 0.12, s = (u - go) * d, k = ease(clamp01(s / 0.45)); tip(t, k, '#5fb0d8'); cool.at(s - 0.15, 2.2); const hit = s - 0.15 - cool.T, burn = lerp(0.35, 1, ramp(u, 0, line.word('fire'))) * (1 - clamp01(hit / 0.7)); fire.at(t, burn); smoke.at(t, burn); steam.at(t, clamp01(hit * 2.5) * (1 - 0.5 * clamp01((hit - 1.5) / 2)));
        foes.slice(0, 2).forEach((P, i) => { const x = i ? 1.7 : -1.75, sad = clamp01(hit * 2); act(P, t, { at: [x, 0, 2.6], yaw: Math.PI + (i ? 0.45 : -0.45), look: -0.55 * sad, r: V(0.36, lerp(1.25, 0.85, sad), lerp(0.45, 0.1, sad)), l: V(-0.36, lerp(1.25, 0.85, sad), lerp(0.45, 0.1, sad)) }); });
      },
      notes: [note('Cold water', V(0.3, 8.1, 1.2), (l) => l.word('put') - 0.06, 1, { kind: 'good', free: true })],
      hits: (l, d) => [[l.word('put') - 0.12 + 1.35 / d, 'splash']] },
    debate: { group: T.g, radius: 9, cam: move(V(0.4, 10.5, 9.8), V(0.3, 0.3, 1.0), V(1.3, 8.6, 7.4), V(1.5, 0.3, 0.8)),
      update(t, u, line) { T.show('book', t); const k = ramp(u, 0.02, line.word('oil') + 0.02); leaf.rotation.z = Math.PI * 0.985 * k; gold.material.emissive.set('#8a5a00'); gold.material.emissiveIntensity = 0.4 * ramp(u, line.word('few') - 0.03, line.word('few') + 0.05); },
      notes: [note('Very rare', V(1.9, 0.9, -1.2), (l) => l.word('rare') - 0.03, 1, { kind: 'bad' })] },
    joke: S.shot({ update(t, u, line) {
      myJug.visible = true; myJug.position.set(-0.62, S.top, 0.42); const a = ramp(u, 0.0, 0.08), b = line.word('enemies') - 0.03, k = ramp(u, b, b + 0.1), y = lerp(S.top + 0.09, 1.36, a * (1 - k)); on.position.set(-0.26, y, 0.62); soup.position.set(0.26, lerp(S.top, 1.24, k), 0.62); bench(t, u > 0); stink.at(t, k);
      talk(S.P, t, { l: V(-0.28, Math.max(0.99, y - 0.07), 0.55), r: V(0.28, lerp(0.99, 1.24, k), 0.5), lean: -0.12 * ramp(u, line.word('soup') - 0.05, line.word('soup') + 0.1), turn: -0.25 * ramp(u, line.word('soup') - 0.05, line.word('soup') + 0.1) });
    } }),
    end: S.end((t) => { bench(t, false); on.position.set(-0.4, S.top + 0.09, 0.62); myJug.position.set(-0.62, S.top, 0.42); }),
  };
}
