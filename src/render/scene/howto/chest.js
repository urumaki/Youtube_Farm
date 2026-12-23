// "Why did this chest need three keys?" (src/sim/howto.js, episode 'chest'): the parish chest hollowed out of one oak, the lock seen from inside
// with its wards, three people with a key each, one of them alone at night.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { rig } from '../work.js';
import { V, lerp, clamp01, ease, ramp, during, mesh, group, std, move, lamps, tableSet, tellerSet, makeTeller, burst, talk, note } from './kit.js';
import { act } from './yard.js';

const ironM = () => new THREE.MeshStandardMaterial({ color: '#4d5157', roughness: 0.5, metalness: 0.65 });
/** A key along z: its ring at the near end, its bit at the far end, `s` its length. */
function key(parent, s = 0.2, color = '#c9a03c') {
  const g = group(parent), m = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.8 });
  mesh(cylGeo(0.06, 0.06, 1, 12).rotateX(Math.PI / 2), m, g, 0, 0, 0); mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 24), m, g, 0, 0, 0.66); mesh(boxGeo(0.05, 0.26, 0.2), m, g, 0, -0.17, -0.36); mesh(cylGeo(0.085, 0.085, 0.07, 12).rotateX(Math.PI / 2), m, g, 0, 0, 0.42);
  g.scale.setScalar(s); return g;
}

/** The chest: 1.9 long, 0.75 high, along x, its front toward +z. open(k), lock(i, k) (a padlock: 0 shut .. 1 hanging open). */
function chest(M, parent) {
  const g = group(parent), oak = std('#7a5230', { roughness: 0.85 }), dark = std('#2a1c12', { roughness: 1 }), ir = ironM(), L = 1.9, D = 0.7, Hb = 0.52, base = group(g), lid = group(g, 0, Hb, -D / 2);
  for (const [w, h, d, x, y, z] of [[L, 0.1, D, 0, 0.05, 0], [L, Hb, 0.1, 0, Hb / 2, D / 2 - 0.05], [L, Hb, 0.1, 0, Hb / 2, -D / 2 + 0.05], [0.18, Hb, D, -L / 2 + 0.09, Hb / 2, 0], [0.18, Hb, D, L / 2 - 0.09, Hb / 2, 0]]) mesh(boxGeo(w, h, d), oak, base, x, y, z);
  mesh(boxGeo(L - 0.36, 0.02, D - 0.2), dark, base, 0, 0.11, 0);
  const top = new THREE.Shape(); top.moveTo(0, 0); top.lineTo(D, 0); top.lineTo(D, 0.06); top.quadraticCurveTo(D / 2, 0.3, 0, 0.06); top.closePath(); mesh(new THREE.ExtrudeGeometry(top, { depth: L, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(L / 2, 0, 0), oak, lid);
  for (const x of [-0.82, -0.55, -0.18, 0.18, 0.55, 0.82]) { mesh(boxGeo(0.075, Hb + 0.01, D + 0.03), ir, base, x, Hb / 2, 0); const c = new THREE.QuadraticBezierCurve3(V(x, 0.065, 0), V(x, 0.31, D / 2), V(x, 0.065, D)); const b = mesh(new THREE.TubeGeometry(c, 18, 0.035, 6), ir, lid); b.scale.y = 1; for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.018, 8, 6), ir, base, x, 0.07 + i * 0.13, D / 2 + 0.02); }
  const coins = group(base); for (let i = 0; i < 90; i++) { const m = mesh(cylGeo(0.035, 0.035, 0.009, 12), M.gold, coins, -0.7 + 1.4 * rand01('cc', i), 0.43 + 0.13 * rand01('cc', i, 'y') * (1 - Math.abs(rand01('cc', i) * 2 - 1)), -0.22 + 0.44 * rand01('cc', i, 'z')); m.rotation.set(rand01('cc', i, 'a') - 0.5, 0, rand01('cc', i, 'b') - 0.5); } mesh(boxGeo(1.5, 0.22, 0.48), M.gold, coins, 0, 0.31, 0);
  const glow = new THREE.PointLight('#ffcf66', 0, 0, 2); glow.position.set(0, 0.95, 0.3); g.add(glow);
  const locks = [-0.365, 0, 0.365].map((x) => { const hasp = group(lid, x, 0.03, D + 0.02); mesh(boxGeo(0.07, 0.26, 0.02), ir, hasp, 0, -0.1, 0.01); const p = group(g, x, Hb - 0.16, D / 2 + 0.07), sh = mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 20, Math.PI), ir, p, 0, 0.05, 0), body = group(p); mesh(boxGeo(0.15, 0.15, 0.06), new THREE.MeshStandardMaterial({ color: '#8b9198', roughness: 0.4, metalness: 0.7 }), body, 0, -0.03, 0); mesh(cylGeo(0.014, 0.014, 0.01, 10).rotateX(Math.PI / 2), dark, body, 0, -0.03, 0.032); mesh(boxGeo(0.012, 0.035, 0.01), dark, body, 0, -0.05, 0.032); return { p, sh, body, hasp }; });
  return { g, coins, locks, lid, Hb, front: D / 2,
    open(k) { lid.rotation.x = -1.75 * k; glow.intensity = 2.2 * k; },
    lock(i, k) { const l = locks[i]; l.body.position.y = -0.055 * k; l.body.rotation.z = 0.42 * k; l.hasp.rotation.x = -0.9 * clamp01(k * 2 - 1); l.p.position.z = 0.42 + 0.04 * k; } };
}

export function buildChest({ M, teller }) {
  const CZ = 0.25; // the chest stands on the floor of the church
  const C = new THREE.Group(), b = new Builder(), mats = { ...M, pane: new THREE.MeshBasicMaterial({ color: '#ffffff' }) };
  b.add('stoneDark', boxGeo(12, 0.1, 10, 2), 0, -0.05, 1); b.add('stone', boxGeo(12, 7, 0.4), 0, 3.5, -2.6); for (const x of [-3.2, 3.2]) { b.add('stoneDark', cylGeo(0.42, 0.46, 7, 18), x, 3.5, -1.5); b.add('stoneDark', cylGeo(0.6, 0.6, 0.3, 18), x, 0.15, -1.5); } b.add('pane', boxGeo(1.0, 2.3, 0.05), 0, 3.9, -2.4); b.add('pane', new THREE.CylinderGeometry(0.5, 0.5, 0.05, 28).rotateX(Math.PI / 2), 0, 5.05, -2.4); b.add('woodDark', boxGeo(0.08, 2.9, 0.08), 0, 4.0, -2.36); b.add('woodDark', boxGeo(1.0, 0.08, 0.08), 0, 3.9, -2.36);
  C.add(b.build(mats)); const day = lamps(C, V(2.4, 5.6, 4.6), V(0, 0.8, 0), { power: 210, fill: 20 }), moon = new THREE.PointLight('#6f96e8', 0, 0, 2); moon.position.set(0.4, 3.9, -0.6); C.add(moon);
  const X = chest(M, C); X.g.position.set(0, 0, CZ);
  const Pr = makeTeller(M, teller), He = rig(M, '#4f7f4a'), Wo = rig(M, '#7a4f86'), people = [He, Pr, Wo]; people.forEach((P) => C.add(P.root)); const keys = people.map((P, i) => { const k = key(P.r.hand, 0.2, ['#c9a03c', '#d98c4a', '#c3c9cf'][i]); k.position.set(0, 0.02, 0.05); return k; });
  const candle = group(He.l.hand); mesh(cylGeo(0.03, 0.035, 0.17, 12), M.clothIvory, candle, 0, 0.1, 0); const cf = mesh(new THREE.SphereGeometry(0.025, 10, 10).scale(1, 2.1, 1), M.flame, candle, 0, 0.24, 0); cf.castShadow = false; const cl = new THREE.PointLight('#ffb55e', 0, 0, 2); cl.position.set(0, 0.42, 0.42); candle.add(cl); // held in his hand
  // the tree it was made of
  const tree = group(C), bark = std('#5c4330', { roughness: 1 }), cut = std('#c99a62', { roughness: 0.9 }), LOG = [cylGeo(0.5, 0.52, 2.0, 26).rotateZ(Math.PI / 2)]; const whole = mesh(LOG[0], bark, tree, 0, 0.5, 0); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const r = mesh(i ? new THREE.TorusGeometry(0.12 * i, 0.012, 6, 30).rotateY(Math.PI / 2) : new THREE.CircleGeometry(0.48, 30).rotateY(s * Math.PI / 2), i ? std('#a5764a') : cut, whole, s * (1.005 + 0.002 * i), 0, 0); r.castShadow = false; }
  const block = group(tree); for (const [w, h, d, x, y, z] of [[1.9, 0.12, 0.72, 0, 0.06, 0], [1.9, 0.52, 0.1, 0, 0.26, 0.31], [1.9, 0.52, 0.1, 0, 0.26, -0.31], [0.2, 0.52, 0.72, -0.85, 0.26, 0], [0.2, 0.52, 0.72, 0.85, 0.26, 0]]) mesh(boxGeo(w, h, d), std('#a8743f', { roughness: 0.85 }), block, x, y, z); const core = mesh(boxGeo(1.5, 0.4, 0.52), cut, block, 0, 0.32, 0), chips = burst(tree, { at: V(0, 0.7, 0.1), n: 40, color: '#d8ad74', size: 0.06, speed: 3, dir: V(0, 1, 0.5), spread: 1, g: 7, life: 1.1, key: 'chip' });
  const light = (night) => { day.spot.intensity = night ? 7 : 210; day.fill.intensity = night ? 3 : 20; day.spot.color.set(night ? '#7e9ee0' : '#ffdcae'); moon.intensity = night ? 16 : 0; mats.pane.color.set(night ? '#44609c' : '#dfe8ef'); cl.intensity = night ? 1.0 : 0; candle.visible = night; };
  const hide = () => { people.forEach((P) => { P.root.visible = false; }); X.g.visible = true; tree.visible = false; X.open(0); [0, 1, 2].forEach((i) => X.lock(i, 0)); X.g.position.set(0, 0, CZ); X.g.rotation.z = 0; keys.forEach((k) => { k.visible = true; }); };
  const PX = [-0.98, 0, 0.98], KX = [-0.365, 0, 0.365], out = { group: C, radius: 7 };
  const stand = (P, i, t, o = {}) => act(P, t, { at: [PX[i], 0, -0.62], yaw: 0, ...o });
  // turning a key: they kneel in front of the chest, seen from the side of the locks
  // ---- inside the lock
  const T = tableSet(M, { power: 330 }), W = T.set('lock'), lk = group(W, 0, 3.6, 0), steel = new THREE.MeshStandardMaterial({ color: '#8d949b', roughness: 0.4, metalness: 0.75 }), wardM = new THREE.MeshStandardMaterial({ color: '#c26a3c', roughness: 0.45, metalness: 0.6 });
  mesh(boxGeo(7.2, 6.2, 0.35), ironM(), lk, 0, 0, -0.9); for (const [w, h, x, y] of [[7.2, 0.35, 0, 3.0], [7.2, 0.35, 0, -3.0], [0.35, 6.2, -3.5, 0], [0.35, 6.2, 3.5, 0]]) mesh(boxGeo(w, h, 1.3), ironM(), lk, x, y, -0.3); for (const x of [-3.2, 3.2]) for (const y of [-2.7, 2.7]) mesh(cylGeo(0.16, 0.16, 0.2, 12).rotateX(Math.PI / 2), steel, lk, x, y, 0.35);
  const arc = (r, a, bb) => new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, r + 0.09, a, bb, false); s.absarc(0, 0, r - 0.09, bb, a, true); s.closePath(); return s; })(), { depth: 0.75, bevelEnabled: false, curveSegments: 36 }).translate(0, 0, -0.75); const wards = [0.95, 1.5].map((r) => mesh(arc(r, -0.85, 0.75), wardM, lk));
  mesh(new THREE.TorusGeometry(0.44, 0.1, 10, 30), steel, lk, 0, 0, -0.68);
  const bolt = group(lk, 0, 2.15, -0.3); mesh(boxGeo(4.4, 0.5, 0.4), steel, bolt, -0.9, 0, 0); for (const x of [-0.42, 0.42]) mesh(boxGeo(0.22, 0.5, 0.4), steel, bolt, x, -0.42, 0); // its talon is pushed by the bit
  const bit = (slots) => { const k = group(lk), m = new THREE.MeshStandardMaterial({ color: '#d9ae45', roughness: 0.32, metalness: 0.8 }); mesh(cylGeo(0.3, 0.3, 4.4, 24).rotateX(Math.PI / 2), m, k, 0, 0, 1.4); mesh(new THREE.TorusGeometry(0.85, 0.2, 12, 36), m, k, 0, 0, 4.4); const s = new THREE.Shape(); s.moveTo(0.2, -0.72); s.lineTo(2.0, -0.72); s.lineTo(2.0, 0.12); for (const r of [...slots].reverse()) { s.lineTo(r + 0.15, 0.12); s.lineTo(r + 0.15, -0.68 + 0.12); s.lineTo(r - 0.15, -0.68 + 0.12); s.lineTo(r - 0.15, 0.12); } s.lineTo(0.2, 0.12); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }).translate(0, 0, -0.13).rotateX(Math.PI / 2); mesh(g, m, k); return k; }; // the bit lies along +x at angle 0, its slots open toward the one who looks... and toward the wards' free edge
  const good = bit([0.95, 1.5]), bad = bit([1.22]), hitS = burst(W, { at: V(1.2, 2.7, 0.3), n: 22, speed: 3.5, dir: V(0.5, -0.3, 1), spread: 1, size: 0.07, key: 'wrong', life: 0.45 });
  const lockShot = (t, k, a, push, which) => { T.show('lock', t); good.visible = which; bad.visible = !which; const q = which ? good : bad; q.rotation.z = a; q.position.z = lerp(5, 0, k); bolt.position.x = -1.05 * push; };
  // ---- the teller's room, with the chest on the counter
  const S = tellerSet(M, teller), small = chest(M, S.g); small.g.scale.setScalar(0.42); small.g.position.set(-0.02, S.top, 0.66); const myKey = key(S.g, 0.24);
  return {
    ask: { flash: { of: 'open', at: (l) => l.word('three') + 0.12, before: 1.1 } },
    teller: S.shot({ update(t, u, line) { small.g.scale.setScalar(0.42); small.g.position.set(-0.02, S.top, 0.66); small.open(0); [0, 1, 2].forEach((i) => small.lock(i, 0)); myKey.visible = false; const k = ramp(u, line.word('one') - 0.05, line.word('one') + 0.05); talk(S.P, t, { r: V(0.24, 1.36, 0.6).lerp(V(0.2, 1.42, 0.46), k), l: V(-0.26, 1.34, 0.62), lean: 0.1 * k }); } }),
    log: { ...out, cam: move(V(1.5, 2.3, 6.4), V(0, 0.8, 0.1), V(0.9, 1.9, 5.6), V(0, 0.75, 0.1)),
      update(t, u, line, d) {
        light(false); hide(); const h = line.word('hollowed') + 0.0, w = line.word('wrapped'), c = line.word('carrying') - 0.06, s = (u - h) * d; tree.visible = u < w; tree.position.set(0, 0, CZ); whole.visible = u < h; block.visible = u >= h; const k = ramp(u, h + 0.04, w - 0.06); core.position.y = 0.32 + 1.6 * k; core.position.x = 1.6 * k * k; core.rotation.z = -1.1 * k; core.visible = k < 0.98; chips.at(s < 1.1 ? s : s - 0.7);
        X.g.visible = u >= w; if (u >= w) { const f = clamp01(((u - w) * d) / 0.7); X.lid.visible = true; X.open(1 - ease(f)); X.coins.visible = false; }
        if (u > c) { const e = ramp(u, c, c + 0.08), tr = Math.sin(t * 34) * 0.012 * e; X.g.rotation.z = 0.0 + 0.006 * Math.sin(t * 9) * e; [He, Wo].forEach((P, i) => { const q = i ? 1 : -1; act(P, t, { at: [q * lerp(2.0, 1.28, e) + tr, 0, CZ], yaw: -q * Math.PI / 2, dip: 0.24 * e, lean: 0.5 * e, r: V(0.2, 0.5, 0.46), l: V(-0.2, 0.5, 0.46), look: 0.2 }); keys[i ? 2 : 0].visible = false; }); candle.visible = false; }
        X.coins.visible = true;
      },
      notes: [note('One oak', V(0, 1.1, 0.4), 0.05, (l) => l.word('wrapped') - 0.03), note('Iron all round', V(0, 0.95, 0.5), (l) => l.word('iron') - 0.03, (l) => l.word('carrying') - 0.02, { kind: 'good' })],
      hits: (l) => [[l.word('hollowed'), 'chop'], [l.word('hollowed') + 0.07, 'chop'], [l.word('iron'), 'anvil']] },
    wards: { group: T.g, radius: 9, cam: move(V(7.0, 6.4, 14.5), V(0.3, 3.4, 0.4), V(5.4, 5.4, 12.0), V(0.2, 3.6, 0)),
      update(t, u, line) { const tn = line.word('gaps') - 0.05, a = lerp(-1.45, 1.55, ramp(u, tn, 0.94)), glow = during(u, line.word('walls') - 0.05, line.word('stand') + 0.12, 0.04); wardM.emissive.set('#ff7a3a'); wardM.emissiveIntensity = 0.7 * glow; lockShot(t, ramp(u, line.word('way') + 0.0, line.word('key') + 0.05), a, ramp(a, 1.2, 1.55), true); hitS.at(-1); },
      notes: [note('Iron walls', V(1.35, 3.7, 0.2), (l) => l.word('walls') - 0.04, (l) => l.word('way') + 0.03), note('Gaps', () => W.worldToLocal(good.localToWorld(V(1.3, 0.2, 0.4))), (l) => l.word('gaps') - 0.05, 1, { kind: 'good' })],
      hits: () => [[0.93, 'chisel']] },
    wrong: { group: T.g, radius: 9, cam: move(V(5.6, 5.6, 12.4), V(0.2, 3.5, 0), V(4.4, 4.6, 10.0), V(0.6, 3.2, 0)),
      update(t, u, line, d) { const h = line.word('hits'), s = (u - h) * d, a = s < 0 ? lerp(-1.45, -0.98, ramp(u, h - 0.12, h)) : -0.98 - 0.1 * Math.exp(-s * 6) * Math.abs(Math.sin(s * 22)); wardM.emissive.set('#ff3a1a'); wardM.emissiveIntensity = s > 0 ? 0.9 : 0; lockShot(t, ramp(u, 0, h - 0.14), a, 0, false); hitS.at(s); },
      notes: [note('Stop!', V(1.0, 2.5, 0.4), (l) => l.word('hits') + 0.01, 1, { kind: 'bad', down: true })],
      hits: (l) => [[l.word('hits'), 'clang']] },
    three: { ...out, cam: move(V(0.4, 1.9, 7.2), V(0, 1.25, 0), V(0.2, 1.8, 6.3), V(0, 1.3, 0)),
      update(t, u, line, d) { light(false); hide(); const a = line.word('locks') - 0.02, kk = line.word('keys') - 0.03, tm = during(u, line.word('man') - 0.1, line.word('tempted') + 0.08, 0.05);
        people.forEach((P, i) => { const up = ramp(u, kk + 0.035 * i, kk + 0.035 * i + 0.05); keys[i].visible = up > 0; stand(P, i, t, { r: V(lerp(0.35, 0.22, up), lerp(0.9, 1.45, up), lerp(0.2, 0.42, up)), turn: i === 0 ? -0.0 : 0.0, look: i === 0 ? 0.45 * tm : 0.05, lean: i === 0 ? 0.35 * tm : 0, ...(i === 0 && tm > 0 ? { l: V(0.1, lerp(0.85, 0.8, tm), lerp(0.1, 0.6, tm)) } : {}) }); }); candle.visible = false;
        X.locks.forEach((l, i) => { l.p.scale.setScalar(1 + 0.45 * during(u, a + 0.02 * i, a + 0.1 + 0.02 * i, 0.03)); });
      },
      notes: [0, 1, 2].map((i) => note(['1', '2', '3'][i], V(KX[i], 0.52, CZ + 0.5), (l) => l.word('locks') - 0.02 + 0.02 * i, 1, { down: true })),
      hits: (l) => [0, 1, 2].map((i) => [l.word('keys') + 0.035 * i, 'coins']) },
    alone: { ...out, cam: move(V(-2.0, 1.9, 6.6), V(-0.2, 1.1, 0.2), V(-1.3, 1.5, 4.6), V(-0.1, 0.85, 0.3)),
      update(t, u, line, d) { light(true); hide(); X.locks.forEach((l) => l.p.scale.setScalar(1)); const ck = line.word('click'), at = ramp(u, 0, ck - 0.12), tug = ramp(u, line.word('other') - 0.04, line.word('other') + 0.03), sad = ramp(u, line.word('look') - 0.02, line.word('look') + 0.06), z = CZ + 1.0; X.lock(0, ramp(u, ck, ck + 0.04)); const lift = tug * (1 - sad) * (0.02 + 0.02 * Math.abs(Math.sin(t * 12))); X.lid.rotation.x = -lift; keys[1].visible = keys[2].visible = false; keys[0].visible = u < ck + 0.1;
        act(He, t, { at: [lerp(-2.4, -0.85, at), 0, lerp(2.0, 0.78, at) + 0.0], yaw: lerp(2.3, 2.0, at), ph: at * 14, amp: at < 1 ? 0.6 : 0, dip: lerp(0, 0.2, at), lean: 0.3 * at * (1 - 0.6 * sad), look: 0.2 * at, r: at > 0.9 ? V(0.18, lerp(0.62, 0.72, tug), 0.5) : V(0.3, 1.0, 0.3), l: V(-0.36, lerp(1.2, 1.32, at), 0.34) }); z;
        X.locks.forEach((l, i) => { if (i) l.p.rotation.z = tug * (1 - sad) * 0.25 * Math.sin(t * 12 + i); }); },
      notes: [note('Click!', V(KX[0], 0.55, CZ + 0.5), (l) => l.word('click'), (l) => l.word('other') - 0.08, { kind: 'good' }), note('Shut', V(KX[1], 0.3, CZ + 0.5), (l) => l.word('other') - 0.02, 1, { kind: 'bad', down: true }), note('Shut', V(KX[2] + 0.1, 0.55, CZ + 0.5), (l) => l.word('two') - 0.02, 1, { kind: 'bad' })],
      hits: (l) => [[l.word('click'), 'chisel'], [l.word('other'), 'thud']] },
    open: { ...out, cam: move(V(0.6, 2.6, 6.8), V(0, 1.0, 0.1), V(0.2, 2.5, 5.4), V(0, 0.95, 0)),
      update(t, u, line, d) { light(false); hide(); X.locks.forEach((l) => { l.p.scale.setScalar(1); l.p.rotation.z = 0; }); const o = line.word('three') - 0.02, k = ease(clamp01((u - o - 0.05) * d / 0.9)), w = ramp(u, line.word('everybody') - 0.04, line.word('everybody') + 0.06); [0, 1, 2].forEach((i) => X.lock(i, ramp(u, o - 0.14 + 0.05 * i, o - 0.11 + 0.05 * i))); X.open(k); candle.visible = false;
        people.forEach((P, i) => { const wob = Math.sin(t * 2.6 + i * 2.1); stand(P, i, t, { turn: w * 0.75 * wob, look: 0.25 * (1 - w), r: V(0.3, lerp(1.0, 0.9, k), 0.3), lean: 0.12 * (1 - w) * k }); keys[i].visible = u < o; }); },
      notes: [note('All three', V(0, 1.95, 0.2), (l) => l.word('three') + 0.03, (l) => l.word('everybody') - 0.02, { kind: 'good' })],
      hits: (l) => [[l.word('three') - 0.16, 'chisel'], [l.word('three') - 0.11, 'chisel'], [l.word('three') - 0.06, 'chisel'], [l.word('three') + 0.1, 'coins']] },
    joke: S.shot({ update(t, u, line) { // he pats himself all over
      small.g.scale.setScalar(0.3); small.g.position.set(-0.52, S.top, 0.55); small.open(0); small.lock(0, 1); small.lock(1, 0); small.lock(2, 1); myKey.visible = false; const k = ramp(u, line.word('one') - 0.05, line.word('one') + 0.03), s = Math.floor(t * 3.2), q = (n) => rand01('pat', s, n), f = Math.min(1, ((t * 3.2) % 1) * 3), q0 = (n) => rand01('pat', s - 1, n), at = (n, side) => V(side * lerp(0.1 + 0.2 * q0(n), 0.1 + 0.2 * q(n), f), lerp(0.95 + 0.45 * q0(n + 'y'), 0.95 + 0.45 * q(n + 'y'), f), 0.27); talk(S.P, t, { r: V(0.34, 1.2, 0.5).lerp(at('r', 1), k), l: V(-0.34, 1.2, 0.5).lerp(at('l', -1), k), turn: 0.22 * k * Math.sin(t * 3), lean: 0.1 * k });
    } }),
    end: S.end(() => { small.g.scale.setScalar(0.3); small.g.position.set(-0.45, S.top, 0.55); small.open(0); [0, 1, 2].forEach((i) => small.lock(i, 0)); myKey.visible = false; }),
  };
}
