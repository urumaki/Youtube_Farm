// "How did a windmill turn to face the wind?" (src/sim/howto.js, episode 'mill'): a post mill in its meadow, the miller at the tail pole, the
// gears and the stones on the table, a thumb in the flour.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { legIK } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, wood, streams, rod, makeTeller, talk, note } from './kit.js';

/** The four sails, their axle along z: a whip, laths and cloth each, `r` long. */
function sailCross(M, parent, r) {
  const g = group(parent), cloth = std('#e9dfc6', { roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const s = group(g); s.rotation.z = (i * Math.PI) / 2;
    mesh(boxGeo(0.14, r, 0.12), M.wood, s, 0, r / 2, 0);
    const f = group(s, 0.42, r * 0.58, 0.02); f.rotation.y = 0.22; // the sail is set a little aslant to the wind
    for (let k = 0; k <= 7; k++) mesh(boxGeo(0.86, 0.045, 0.05), M.woodDark, f, 0, (k / 7 - 0.5) * r * 0.76, 0);
    for (const x of [-0.42, 0, 0.42]) mesh(boxGeo(0.045, r * 0.76, 0.05), M.woodDark, f, x, 0, 0);
    mesh(new THREE.PlaneGeometry(0.8, r * 0.73), cloth, f, 0.02, 0, 0.035);
  }
  mesh(cylGeo(0.24, 0.24, 0.4, 16).rotateX(Math.PI / 2), M.woodDark, g);
  return g;
}

const FL = 2.35, W = 2.5, H = 2.9, D = 3.4, TAIL = 6.2; // the body's floor, its width, height and length; how far behind the post one pushes
export function buildMill({ M, teller }) {
  // ---- the meadow
  const field = new THREE.Group();
  const trees = Array.from({ length: 60 }, (_, i) => { const a = 6.28 * rand01('mill', 'a', i), r = 26 + 46 * rand01('mill', 'r', i); return [Math.cos(a) * r, Math.sin(a) * r, 5 + 5 * rand01('mill', 'h', i), i % 4 ? 'oak' : 'fir']; }).filter(([x, z]) => !(z > 5 && Math.abs(x) < z));
  field.add(wood(M, { trees, r: 14, tufts: 620, key: 'mill', ground: '#6f8f42', clear: (x, z) => Math.hypot(x, z) > 2.2 && Math.abs(Math.hypot(x, z) - TAIL) > 0.7 }));
  const path = mesh(new THREE.RingGeometry(TAIL - 0.5, TAIL + 0.5, 72).rotateX(-Math.PI / 2), std('#a58a5c', { roughness: 1 }), field, 0, 0.015, 0); path.castShadow = false; // worn by the miller's feet
  // the trestle stands still: two beams crossed, four braces, the post
  const b = new Builder();
  for (const a of [Math.PI / 4, -Math.PI / 4]) b.add('woodDark', boxGeo(4.2, 0.28, 0.3), 0, 0.42, 0, a);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; b.add('stone', boxGeo(0.6, 0.3, 0.6), 1.95 * Math.cos(a), 0.14, 1.95 * Math.sin(a), 0.4); }
  field.add(b.build(M));
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; rod(field, M.woodDark, 0.13, 8).set(V(1.75 * Math.cos(a), 0.5, 1.75 * Math.sin(a)), V(0.2 * Math.cos(a), 2.05, 0.2 * Math.sin(a))); }
  const post = mesh(cylGeo(0.3, 0.36, 3.9, 16), std('#8a5a30', { roughness: 0.85 }), field, 0, 2.35, 0); post.castShadow = true;
  // what turns: the body, its roof, the sails in front (+z), the ladder and the tail pole behind
  const turn = group(field), body = group(turn, 0, FL, 0), hb = new Builder();
  for (let i = 0; i < 9; i++) for (const s of [1]) hb.add(i % 2 ? 'wood' : 'timber', boxGeo(0.09, H, D / 9 - 0.015), (s * W) / 2, H / 2, -D / 2 + (i + 0.5) * (D / 9));
  for (let i = 0; i < 7; i++) { const x = -W / 2 + (i + 0.5) * (W / 7), top = H + 1.05 * (1 - Math.abs(x) / (W / 2)); hb.add(i % 2 ? 'wood' : 'timber', boxGeo(W / 7 - 0.015, top, 0.09), x, top / 2, D / 2); if (Math.abs(x) > 0.45) hb.add(i % 2 ? 'wood' : 'timber', boxGeo(W / 7 - 0.015, top, 0.09), x, top / 2, -D / 2); else hb.add('wood', boxGeo(W / 7 - 0.015, top - 2, 0.09), x, 2 + (top - 2) / 2, -D / 2); }
  hb.add('woodDark', boxGeo(1.1, 1.95, 0.05), 0, 0.98, -D / 2 + 0.03);
  for (const s of [-1, 1]) { hb.add('woodDark', boxGeo(0.2, 0.22, D + 0.1), s * (W / 2 - 0.05), 0.08, 0); hb.add('thatch', boxGeo(1.85, 0.14, D + 0.5), s * 0.72, H + 0.55, 0, 0, 0, -s * 0.7); if (s > 0) hb.add('woodDark', boxGeo(0.05, 0.55, 0.5), s * (W / 2 + 0.05), 1.75, 0.5); }
  for (const z of [-D / 2, D / 2]) hb.add('woodDark', boxGeo(W, 0.22, 0.16), 0, 0.08, z);
  body.add(hb.build(M));
  // the wall on the other side can fade: behind it the stones, their hopper and the sacks of flour
  const side = group(body), sideM = [M.wood, M.timber].map((m) => { const c = m.clone(); c.transparent = true; return c; });
  for (let i = 0; i < 9; i++) mesh(boxGeo(0.09, H, D / 9 - 0.015), sideM[i % 2 ? 0 : 1], side, -W / 2, H / 2, -D / 2 + (i + 0.5) * (D / 9));
  const room = group(body), rs = [0.3, 0.62].map((y, i) => mesh(cylGeo(0.62, 0.62, 0.26, 28), std(i ? '#a39a8a' : '#857e72', { roughness: 0.95 }), room, -0.35, y, 0.95));
  mesh(boxGeo(0.12, 0.05, 1.1), M.iron, rs[1], 0, 0.15, 0); mesh(cylGeo(0.05, 0.05, 1.5, 8), M.iron, room, -0.35, 1.5, 0.95); mesh(cylGeo(0.5, 0.14, 0.5, 4), M.wood, room, -0.35, 1.5, 0.95).rotation.y = Math.PI / 4;
  for (const [x, z, h] of [[-0.75, -0.75, 0.85], [-0.7, -1.25, 0.75], [-0.2, -1.0, 0.9]]) { mesh(cylGeo(0.2, 0.27, h, 12), M.clothIvory, room, x, 0.15 + h / 2, z); mesh(cylGeo(0.1, 0.06, 0.12, 10), M.clothIvory, room, x, 0.2 + h, z); }
  const roomL = new THREE.PointLight('#ffdcae', 0, 0, 2); roomL.position.set(-1.0, 2.1, 0); room.add(roomL);
  const open = (k) => { side.visible = k < 0.99; sideM.forEach((m) => { m.opacity = 1 - k; m.depthWrite = k < 0.5; }); room.visible = k > 0.01; roomL.intensity = 16 * k; };
  // a soft light from behind, for the shots that look at the mill's back
  const soft = new THREE.PointLight('#fff1da', 0, 0, 0); soft.position.set(-9, 7, -14); field.add(soft);
  const shaft = mesh(cylGeo(0.15, 0.15, 0.7, 12).rotateX(Math.PI / 2), M.woodDark, body, 0, H - 0.25, D / 2 + 0.3), sails = sailCross(M, body, 4.0); sails.position.set(0, H - 0.25, D / 2 + 0.62); shaft.castShadow = true;
  const tail = group(turn), HAND = V(0, 1.12, -TAIL); // where the pole ends: a cross bar at chest height
  const pole = rod(tail, M.wood, 0.1, 10); pole.set(V(0, FL + 0.1, -D / 2 + 0.2), HAND);
  mesh(cylGeo(0.045, 0.045, 1.5, 10).rotateZ(Math.PI / 2), M.wood, tail, 0, 1.12, -TAIL);
  for (const s of [-1, 1]) rod(tail, M.woodDark, 0.06, 8).set(V(s * 0.45, FL + 0.05, -D / 2 - 0.08), V(s * 0.45, 0.25, -D / 2 - 1.75));
  for (let i = 0; i < 8; i++) { const k = (i + 0.5) / 8; mesh(boxGeo(0.95, 0.05, 0.2), M.wood, tail, 0, lerp(FL, 0.28, k), lerp(-D / 2 - 0.12, -D / 2 - 1.72, k)); }
  const P = makeTeller(M, teller); field.add(P.root);
  // the wind, always along +x to -x or as `dir` says
  let from = 0; // the angle the wind blows from: 0 = from +z
  const air = streams(field, { lanes: 16, n: 3, len: 0.16, width: 0.07, color: '#ffffff', opacity: 0.75, path: (k, l) => { const s = 17 - 34 * k, o = -7 + 14 * rand01('wind', l), y = 1.6 + 8.4 * rand01('wind', l, 'y') + 0.25 * Math.sin(s * 0.7 + l); return [Math.sin(from) * s + Math.cos(from) * o, y, Math.cos(from) * s - Math.sin(from) * o]; } });
  let spin = 0;
  /** The mill at angle `a` (0: the sails toward +z); `s` how far the sails have gone round; push: the miller at the bar, `ph` their steps. */
  const setMill = (a, s, { push = false, ph = 0, dir = 1, lift = 0 } = {}) => {
    turn.rotation.y = a; body.position.y = FL + lift; tail.position.y = lift; sails.rotation.z = s; open(0); soft.intensity = 0;
    if (!push) return;
    // beside the bar, chest to it, walking round the ring: dir +1 turns the mill the way its angle grows
    const side = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), a), bar = V(0, 0, -TAIL).applyAxisAngle(V(0, 1, 0), a);
    P.root.position.copy(bar).addScaledVector(side, 0.62 * dir); P.root.rotation.set(0, a - (dir * Math.PI) / 2, 0);
    P.body.rotation.set(0.34, 0, 0.03 * Math.sin(ph)); P.head.rotation.x = -0.2; P.hat.rotation.x = -0.2;
    P.body.position.y = 0.6 + 0.02 * Math.abs(Math.sin(ph));
    legIK(P, [[-0.09, -0.12 + 0.24 * Math.sin(ph)], [0.09, -0.12 - 0.24 * Math.sin(ph)]]);
    const grip = (o) => P.root.worldToLocal(field.localToWorld(bar.clone().add(V(0, 1.12, 0)).addScaledVector(V(0, 0, 1).applyAxisAngle(V(0, 1, 0), a), o)));
    reach(P, 'r', grip(0.24)); reach(P, 'l', grip(-0.06 - 0.12));
  };
  const stand = (x, z, ry) => { P.root.position.set(x, 0, z); P.root.rotation.set(0, ry, 0); P.body.position.y = 0.62; P.hat.rotation.x = P.head.rotation.x = 0; legIK(P, [[-0.09, 0], [0.09, 0]]); };

  // ---- the gears: the great wheel on the sails' shaft, the lantern it turns, the stone below
  const T = tableSet(M, { power: 330, candles: false }), ge = T.set('gears'), RW = 1.92, RL = 0.55, NP = 28, NL = 8, WY = 5.4;
  const wheel = group(ge, 0, WY, 0), oakW = std('#a06a38', { roughness: 0.7 }), pale = std('#d9b57c', { roughness: 0.6 });
  mesh(new THREE.TorusGeometry(RW, 0.17, 8, 64).scale(1, 1, 1.1), oakW, wheel); mesh(cylGeo(0.3, 0.3, 0.5, 20).rotateX(Math.PI / 2), oakW, wheel);
  for (let i = 0; i < 4; i++) mesh(boxGeo(2 * RW, 0.24, 0.16), oakW, wheel).rotation.z = (i * Math.PI) / 4;
  for (let i = 0; i < NP; i++) { const a = ((i + 0.5) / NP) * Math.PI * 2; mesh(cylGeo(0.07, 0.085, 0.42, 8).rotateX(Math.PI / 2), pale, wheel, RW * Math.cos(a), RW * Math.sin(a), 0.36); }
  mesh(cylGeo(0.2, 0.2, 4.4, 14).rotateX(Math.PI / 2), oakW, ge, 0, WY, -2.3); mesh(boxGeo(0.5, WY - 0.1, 0.45), M.woodDark, ge, 0, (WY - 0.1) / 2, -1.5); mesh(boxGeo(0.9, 0.5, 0.5), M.woodDark, ge, 0, WY - 0.2, -1.5);
  const far = sailCross(M, ge, 4.6); far.position.set(0, WY, -4.5); for (const q of [0, 1]) mesh(boxGeo(9.2, 0.2, 0.14), oakW, far, 0, 0, 0.1).rotation.z = (q * Math.PI) / 2; mesh(cylGeo(0.42, 0.42, 0.3, 20).rotateX(Math.PI / 2), oakW, far, 0, 0, 0.2);
  const gust = streams(ge, { lanes: 14, n: 3, len: 0.2, width: 0.06, color: '#dfeaf2', opacity: 0.8, path: (k, l) => { const s = 7 - 14 * k; return [s, 1.8 + 7.4 * rand01('gust', l) + 0.3 * Math.sin(s * 0.8 + l), -3.4 + 1.2 * rand01('gust', l, 'z')]; } }); // the wind on the sails
  const LZ = 0.42 + RL, lant = group(ge, 0, WY - RW, LZ); // the lantern: two discs and eight staves
  for (const y of [-0.36, 0.36]) mesh(cylGeo(RL + 0.16, RL + 0.16, 0.12, 28), oakW, lant, 0, y, 0);
  for (let i = 0; i < NL; i++) { const a = (i / NL) * Math.PI * 2; mesh(cylGeo(0.06, 0.06, 0.7, 8), pale, lant, RL * Math.cos(a), 0, RL * Math.sin(a)); }
  const spindle = mesh(cylGeo(0.11, 0.11, 2.2, 12), M.iron, ge, 0, 2.05, LZ);
  const millstone = (parent, r, h, furrows) => { // a stone of granite, its edge rough; the furrows are cut in the face that grinds: the runner (furrows false) shows only its bare back, with the two holes it is lifted by
    const g = group(parent), st = std('#857e72', { roughness: 0.95 }), dk = std('#6d675d', { roughness: 1 });
    mesh(new THREE.LatheGeometry([[0.26, 0], [r - 0.05, 0], [r - 0.015, 0.012 * r], [r, 0.03 * r], [r * 1.01, h * 0.5], [r, h - 0.03 * r], [r - 0.04, h], [0.26, h], [0.26, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 56), st, g);
    if (furrows) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, m = mesh(boxGeo(r * 0.7, 0.03, 0.09), dk, g, r * 0.62 * Math.cos(a), h + 0.002, r * 0.62 * Math.sin(a)); m.rotation.y = -a + 0.45; }
    else for (const s of [-1, 1]) mesh(cylGeo(r * 0.055, r * 0.055, 0.012, 16), std('#1f1b17', { roughness: 1 }), g, 0, h + 0.002, s * r * 0.68);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2 * rand01('chip', i); mesh(boxGeo(0.05, h * (0.4 + 0.4 * rand01('chip', i, 'h')), 0.05), dk, g, r * 1.0 * Math.cos(a), h * 0.5, r * 1.0 * Math.sin(a)).rotation.y = -a; }
    return g;
  };
  const under = millstone(ge, 1.5, 0.42, true), over = millstone(ge, 1.5, 0.42, false); under.position.set(0, 0.35, LZ); over.position.set(0, 0.83, LZ);
  mesh(cylGeo(1.75, 1.85, 0.35, 32), M.woodDark, ge, 0, 0.17, LZ);

  // ---- the stones alone, near: the gap, the flour that comes out all round
  const sn = T.set('stones'), lowS = millstone(sn, 2.6, 0.95, true), topS = millstone(sn, 2.6, 0.95, false), flour = std('#b3a88f', { roughness: 1 });
  lowS.position.y = 0.5; mesh(cylGeo(3.1, 3.25, 0.5, 40), M.woodDark, sn, 0, 0.25, 0);
  mesh(cylGeo(0.13, 0.13, 3.2, 12), M.iron, sn, 0, 3.4, 0); mesh(boxGeo(1.3, 0.12, 0.28), M.iron, topS, 0, 0.98, 0);
  { const hop = mesh(cylGeo(1.15, 0.3, 1.3, 4, 1, true), std('#8a6238', { roughness: 0.85, side: THREE.DoubleSide }), sn, 0, 5.0, 0); hop.rotation.y = Math.PI / 4; for (const s of [-1, 1]) mesh(boxGeo(0.14, 0.14, 2.4), M.woodDark, sn, s * 0.86, 5.55, 0); mesh(boxGeo(1.55, 0.05, 1.55), std('#c99a45', { roughness: 0.9 }), sn, 0, 5.5, 0); } // the grain waits in a hopper
  const grain = Array.from({ length: 26 }, (_, i) => mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.7, 1), std('#d8a94a', { roughness: 0.6 }), sn)), dust = Array.from({ length: 320 }, (_, i) => mesh(new THREE.SphereGeometry(0.01 + 0.012 * rand01('fd', i), 6, 5), flour, sn));
  const paper = mesh(boxGeo(0.95, 0.014, 1.5), std('#7a6f54', { roughness: 0.9 }), sn, 1.0, 1.47, 3.0); // for the scale: a sheet as thick as the gap
  const heap = mesh(new THREE.TorusGeometry(2.86, 0.17, 10, 72).rotateX(Math.PI / 2).scale(1, 0.7, 1), flour, sn, 0, 0.5, 0);

  // ---- inside: the flour under the thumb, the screw that brings the stones closer
  const S = tellerSet(M, teller, { dress(bb, Z) { for (const [x, y, z, h] of [[-1.6, 0.35, 0.5, 0.7], [-1.05, 0.32, 0.45, 0.62], [-1.4, 0.9, 0.45, 0.45]]) bb.add('clothIvory', cylGeo(0.2, 0.3, h, 12), x, y, Z + z); } });
  // the miller's white clothes, close to the lamp: a greyer cloth, or they burn out
  const cloths = new Map(); S.P.root.traverse((o) => { const m = o.material; if (!o.isMesh || !m?.color) return; const { r, g, b } = m.color; if (Math.min(r, g, b) < 0.45) return; if (!cloths.has(m)) { const c = m.clone(); c.color.multiplyScalar(0.5); cloths.set(m, c); } o.material = cloths.get(m); });
  const mound = mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.24, 0.11, 0.17), flour, S.g, 0.4, S.top, 0.7), tray = mesh(boxGeo(0.62, 0.03, 0.44), M.woodDark, S.g, 0.4, S.top + 0.012, 0.7);
  tray.receiveShadow = true; mound.receiveShadow = true;
  const SX = -0.33, SZ = 0.54, screw = group(S.g, SX, S.top, SZ); mesh(cylGeo(0.035, 0.035, 0.42, 12), M.iron, screw, 0, 0.21, 0); for (let i = 0; i < 9; i++) mesh(new THREE.TorusGeometry(0.037, 0.008, 5, 16).rotateX(Math.PI / 2 + 0.15), M.gear, screw, 0, 0.05 + i * 0.035, 0); mesh(boxGeo(0.34, 0.05, 0.06), M.wood, screw, 0, 0.43, 0); mesh(boxGeo(0.2, 0.1, 0.18), M.woodDark, S.g, SX, S.top + 0.05, SZ);
  const pair = [0, 1].map((i) => { const m = millstone(S.g, 1.5, 0.42, !i); m.scale.setScalar(0.1); m.position.set(-0.1, S.top, 0.8); return m; }), thumb = mesh(new THREE.SphereGeometry(0.026, 12, 10).scale(1, 1.8, 1), M.skin, S.g);
  const pinch = Array.from({ length: 34 }, () => mesh(new THREE.SphereGeometry(0.008, 6, 5), flour, S.g));

  const out = { group: field, indoor: 0, phase: 0.3, radius: 15 }, A0 = 0.55;
  const tag = () => P.root.position.clone().add(V(0, 1.98, 0));
  const nearF = move(V(3.2, 1.75, 11.6), V(1.0, 1.75, 5), V(2.7, 1.65, 11.0), V(1.0, 1.7, 5), 42);
  return {
    ask: {
      ...out, cam: move(V(1.6, 2.4, -20.6), V(0.35, 5.0, 0), V(1.0, 2.2, -18.8), V(0.1, 4.9, 0), 50), // the whole house and the one who pushes it; the camera stands, the house swings
      update(t, u, line, d) { // dead sails, a miller at the beam; the house comes round to the wind, and they start
        from = 0.42; const w = Math.max(0, u - 0.55) * d; setMill(lerp(-0.6, 0.4, u), 0.35 + 0.55 * w * w, { push: true, ph: t * 7 }); soft.intensity = 3.2; air.at(t, 0.22, 0);
      },
    },
    teller: {
      ...out, radius: 9, name: tag, cam: nearF,
      update(t, u) { from = 0.5; setMill(0.5, t * 1.3); stand(0.75, 6.6, 0.3); const k = during(u, 0.5, 1.1, 0.1); talk(P, t, { r: V(lerp(0.4, 0.34, k), lerp(0.85, 1.05, k), lerp(0.25, 0.5, k)), l: V(lerp(-0.4, -0.34, k), lerp(0.85, 1.05, k), lerp(0.25, 0.5, k)) }); air.at(t, 0.25, 0.8); },
    },
    post: {
      ...out, cam: move(V(6.4, 3.4, 11.4), V(0, 4.2, 0), V(5.6, 3.0, 10.6), V(0, 4.4, 0), 48),
      update(t, u) { from = A0; setMill(A0, 0.4, { lift: 3.3 * during(u, 0.1, 0.8, 0.2) }); stand(-2.9, 2.6, 0.7); talk(P, t, { r: V(0.36, 1.1 + 0.4 * during(u, 0.2, 0.95, 0.12), 0.36), l: V(-0.4, 0.85, 0.2), on: 0.5 }); air.at(t, 0.2, 0); },
      notes: [note('One giant post', V(0.1, 3.4, 0.3), 0.34, 0.62, { kind: 'good' })],
      hits: () => [[0.8, 'ram']],
    },
    pole: {
      ...out, cam: (u) => { const k = ramp(u, 0.12, 0.44), c = Math.PI + 1.02, r = lerp(9.5, 20.5, k), o = lerp(5.0, 1.7, k), s = c - Math.PI / 2; return { pos: V(Math.sin(c) * r + Math.sin(s) * o, lerp(2.2, 3.4, k), Math.cos(c) * r + Math.cos(s) * o), look: V(Math.sin(s) * o, lerp(1.7, 4.1, k), Math.cos(s) * o), fov: 50 }; }, // the camera stands still: the house swings across the trees
      update(t, u, line) { from = 0.5; setMill(lerp(-0.75, 0.42, u), t * 0.4 + 2.2 * u * u, { push: true, ph: t * 7.5 }); open(ramp(u, line.word('sails') + 0.02, line.word('stones'))); soft.intensity = 3.2; rs[1].rotation.y = -t * 2; air.at(t, 0.22, 0.8); },
      notes: [note('My lever', () => V(0, 1.75, -4.2).applyAxisAngle(V(0, 1, 0), turn.rotation.y), 0.1, 0.42), note('Everything turns', V(0, 9.4, 0), 0.8, 1, { kind: 'good', free: true })],
      hits: () => [[0.12, 'ram'], [0.5, 'ram']],
    },
    gears: { // the sails outside first, in the wind; then the wheel on their shaft
      flash: [{ of: 'teller', at: () => 0.4, before: 0, lasts: (l) => l.word('big') - 0.03, cam: move(V(10.2, 4.4, 12.2), V(1.1, 4.7, 1.6), V(8.2, 4.8, 10.6), V(1.1, 5.0, 1.6), 46) }, {}],
      group: T.g, radius: 9, cam: (u) => { const k = ramp(u, 0.25, 0.95); return { pos: V(lerp(1.0, 4.6, k), lerp(6.0, 4.6, k), lerp(15.4, 11.4, k)), look: V(0, lerp(4.4, 2.7, k), lerp(0, 0.5, k)), fov: 42 }; },
      update(t, u) {
        T.show('gears', t);
        gust.at(t, 0.35, 1 - ramp(u, 0.24, 0.34)); const a = t * 0.85, pitch = (Math.PI * 2) / NL, L0 = -Math.PI / 2; // at the bottom the pegs fall between the staves
        wheel.rotation.z = a; far.rotation.z = a;
        const off = ((a + ((0.5) / NP) * Math.PI * 2 + Math.PI / 2) * NP) / NL; // how far the pegs are along, in the lantern's angle
        lant.rotation.y = -(off) + pitch / 2 + L0 + Math.PI; over.rotation.y = lant.rotation.y; spindle.rotation.y = lant.rotation.y;
      },
      notes: [note('The big wheel', V(-1.3, WY + 1.5, 0.3), 0.26, 0.48), note('The small one', V(0.6, WY - RW + 0.2, LZ + 0.4), 0.5, 0.74), note('The stone', V(1.0, 1.2, LZ + 0.6), 0.78, 1, { kind: 'good' })],
    },
    stones: {
      group: T.g, radius: 9, cam: (u) => { const k = ramp(u, 0.3, 0.62); return { pos: V(lerp(2.4, 1.6, k), lerp(6.6, 1.78, k), lerp(12.6, 7.4, k)), look: V(lerp(0, 0.5, k), lerp(1.4, 1.35, k), 0), fov: 42 }; },
      update(t, u) {
        T.show('stones', t);
        const gap = lerp(0.5, 0.028, ramp(u, 0.34, 0.6)), y = 1.45 + gap + 0.03;
        topS.position.y = y; topS.rotation.y = -t * 2.1;
        grain.forEach((m, i) => { const f = (t * 1.1 + i / 26) % 1; m.position.set(0.2 * Math.cos(i * 2.4), lerp(4.4, y + 0.7, f * f), 0.2 * Math.sin(i * 2.4)); m.rotation.set(f * 9, i, 0); });
        dust.forEach((m, i) => { const f = (t * 0.9 + rand01('fd', i, 'o')) % 1, a = 6.28 * rand01('fd', i, 'a') - t * 0.7, r = 2.62 + 0.3 * Math.sqrt(f); m.position.set(r * Math.cos(a), lerp(1.5, 0.62, f * f), r * Math.sin(a)); });
        heap.scale.y = 0.6 + 0.5 * u;
        const pin = ramp(u, 0.52, 0.62), pout = ramp(u, 0.8, 0.9); paper.visible = pin > 0 && pout < 1; paper.position.set(1.0 + 3.6 * pout, 1.44, lerp(5.2, 3.15, pin)); /* drawn out to the side, never at the camera */ paper.rotation.set(0.12, 0.12, 0);
      },
      notes: [note('It turns', () => V(1.2, topS.position.y + 1.0, 1.0), 0.06, 0.22), note('It never moves', V(-0.9, 0.95, 2.5), 0.2, 0.36, { down: true }), note('Thin as paper', V(1.0, 1.2, 3.6), 0.58, 0.8, { down: true }), note('They must not touch!', V(0.6, 1.25, 2.7), 0.87, 1, { kind: 'bad', down: true })],
    },
    thumb: S.shot({
      cam: move(V(0.3, 1.6, 3.9), V(0, 1.14, 0), V(0.25, 1.55, 3.4), V(0.02, 1.14, 0), 40),
      update(t, u) {
        const up = ramp(u, 0.1, 0.28), sc = ramp(u, 0.6, 0.72), turnK = ramp(u, 0.73, 0.98), th = 0.5 - 5.6 * turnK, sink = 0.07 * turnK, rub = Math.sin(t * 9) * during(u, 0.26, 0.66, 0.05);
        talk(S.P, t, { r: V(lerp(0.3, 0.2, up), lerp(1.07, 1.36, up), lerp(0.62, 0.56, up) + 0.012 * rub), l: V(-0.36, 1.05, 0.4).lerp(V(SX + 0.13 * Math.cos(th), S.top + 0.455 - sink, SZ + 0.13 * Math.sin(th)), sc), lean: 0.08 * sc });
        screw.rotation.y = -th; screw.position.y = S.top - sink; pair[1].position.y = S.top + 0.042 + lerp(0.05, 0.005, turnK); pair[1].rotation.y = -t * 2; // the hand goes round with the handle, and the gap closes
        thumb.position.copy(S.hand('r', V(-0.045, 0.045, 0.03))); thumb.rotation.set(0, 0, 0.5 + 0.25 * rub);
        const h = S.hand('r'); pinch.forEach((m, i) => { const f = (t * 1.3 + i / 34) % 1; m.visible = up > 0.6 && u < 0.7; m.position.set(h.x + 0.03 * Math.sin(i * 2.4), lerp(h.y - 0.03, S.top + 0.09, f * f), h.z + 0.05 + 0.03 * Math.cos(i * 2.4)); });
      },
      notes: [note('Too coarse?', V(0.38, S.top + 0.0, 0.92), (l) => l.word('coarse') - 0.04, (l) => l.word('bring') + 0.02, { down: true }), note('Closer', () => V(-0.1, pair[1].position.y + 0.05, 0.85), 0.76, 1, { kind: 'good' })],
    }),
    joke: {
      ...out, radius: 9, name: tag, cam: nearF,
      update(t, u) {
        // the wind goes round; the sails run out and stop; the miller looks at the long pole again
        const w = ramp(u, 0.36, 0.56), sag = ramp(u, 0.62, 0.78);
        from = 0.5 + 1.9 * w; spin = 1.3 * t * (1 - w) + w * 2.4; setMill(0.5, 1.3 * Math.min(t, 2.0) + 0.5 * (1 - Math.exp(-Math.max(0, t - 2.0) * 1.5))); stand(1.0, 6.4, 0.3 + 0.15 * w);
        talk(P, t, { r: V(lerp(0.36, 0.33, w), lerp(lerp(1.25, 0.95, ramp(u, 0.3, 0.42)), 0.62, sag), lerp(0.42, 0.12, sag)), l: V(-lerp(0.4, 0.33, sag), lerp(0.85, 0.62, sag), lerp(0.25, 0.12, sag)), lean: 0.2 * sag, turn: 0.5 * during(u, 0.44, 0.66, 0.08) });
        P.head.rotation.x += 0.18 * sag; P.hat.rotation.x += 0.18 * sag;
        air.at(t, 0.3, 1);
      },
      notes: [note('New wind', V(-0.6, 4.4, 5), 0.56, 1, { kind: 'bad', free: true })],
    },
    end: { ...out, radius: 9, name: null, cam: move(V(1.6, 1.6, 10.6), V(1.0, 1.15, 6.4), V(1.4, 1.55, 10.2), V(1.0, 1.15, 6.4), 40), update(t) { from = 2.4; setMill(0.5, 3.1 + Math.PI / 4); stand(1.0, 6.4, 0.3); /* the wind has moved: the sails stay still */ talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22), l: V(-0.4, 0.8, 0.24) }); air.at(t, 0.25, 0.8); } },
  };
}
