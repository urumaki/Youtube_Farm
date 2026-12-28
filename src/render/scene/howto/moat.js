// "What was a castle moat really for?" (src/sim/howto.js, episode 'moat'): the ground under a castle wall cut open, a tunnel, its props on
// fire, the wall that comes down; the same tunnel under water; the siege tower that stops at the edge.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tellerSet, puffs, blaze, burst, makeTeller, talk, note } from './kit.js';
import { soldier, act, handIn, earth, blockWall, castle, pool, splash, dustCloud, hills } from './yard.js';

const WX = 4.2, TY = -3.6, TH = 1.95; // where the wall stands; the tunnel's floor when there is no moat, its height

export function buildMoat({ M, teller }) {
  const digger = std('#8a6a4a', { roughness: 1 }), dark = std('#3a281a', { roughness: 1 });
  /** The scene cut open. ditch: null, 'wet' or 'dry'. */
  const cut = (ditch, ty = TY) => {
    const g = new THREE.Group();
    const outline = ditch ? [[-34, 0], [-3.7, 0], [-2.7, -3.1], [0.8, -3.1], [1.9, 0], [34, 0]] : [[-34, 0], [WX - 2.3, 0], [WX - 2.3, ty + TH + 0.02], [WX + 2.3, ty + TH + 0.02], [WX + 2.3, 0], [34, 0]]; // without a moat: open under the wall, where the plug drops
    earth(M, g, { outline, hole: ditch === 'dry' ? null : [[-13, ty], [6.2, ty], [6.2, ty + TH], [-13, ty + TH]], key: `moat${ditch}`, bottom: -20 });
    hills(g, { y: -1 });
    const w = blockWall(M, g, { x: WX, z: -0.75, nx: 2, ny: 9, w: 0.95, h: 0.62, d: 1.5, key: 'mine', dir: -0.3, pit: 1.55 }); w.fall(0);
    castle(M, g, { x: WX, z: -7.6, w: 12, h: 5.58, d: 1.9, ry: Math.PI / 2 }); // the rest of the wall goes back from the cut
    castle(M, g, { x: WX + 7, z: -9, w: 9, h: 9, d: 5 });
    return { g, w, ty };
  };
  const prop = (parent, x, ty) => { const p = group(parent, x, ty, -0.9); for (const z of [-0.6, 0.55]) mesh(cylGeo(0.09, 0.1, TH - 0.12, 8), M.wood, p, 0, TH / 2 - 0.05, z); mesh(boxGeo(0.7, 0.13, 1.5), M.woodDark, p, 0, TH - 0.08, 0); return p; };
  const pick = (P) => { const k = group(P.r.hand); mesh(cylGeo(0.02, 0.024, 0.8, 8), M.wood, k, 0, 0, 0.12).rotation.x = Math.PI / 2; mesh(boxGeo(0.5, 0.05, 0.06), M.iron, k, 0, 0, 0.5).rotation.z = Math.PI / 2; return k; };

  const A = cut(null), B = cut('wet', -5.6), C = cut('dry');
  // ---- A: the tunnel, dug and burned
  const soil = std('#6b4c33', { roughness: 1 }), face = mesh(boxGeo(20, TH, 1.75), soil, A.g, 0, TY + TH / 2, -0.92); // the earth not dug yet
  const props = [-9.6, -7.4, -5.2, -3, -0.8, 1.4, 3.6, 5.2].map((x) => prop(A.g, x, TY)), D = [soldier(M, '#7c3b30'), soldier(M, '#6e4a2c')]; D.forEach((P) => A.g.add(P.root)); const pickD = pick(D[0]);
  const basket = group(D[1].body, 0, 0.42, 0.42); mesh(cylGeo(0.26, 0.19, 0.26, 14), M.hay, basket); mesh(new THREE.SphereGeometry(0.22, 10, 6).scale(1, 0.6, 1), digger, basket, 0, 0.13, 0);
  const crumbAt = V(0, 0, 0), crumbs = burst(A.g, { at: crumbAt, n: 10, color: '#8a6a4a', size: 0.09, speed: 1.6, dir: V(-1, 0.6, 0.2), key: 'crumb', life: 0.5 });
  const fire = blaze(A.g, { spots: [[1.4, -0.3, 1.0], [2.0, -1.2, 0.8], [3.6, -0.35, 1.15], [4.3, -1.1, 0.9], [5.2, -0.4, 1.0]], y: TY, power: 45, light: V(3.4, 1.0, 1.2), key: 'mine' }), first = blaze(A.g, { spots: [[3.55, -0.7, 0.7], [3.7, -0.3, 0.55]], y: TY, power: 22, light: V(3.5, 0.9, 0.8), key: 'mine1' }), smoke = puffs(A.g, { at: V(2.0, TY + 1.2, -0.6), n: 22, r: 1.6, size: 0.5, rise: 0.6, color: '#4a4541', opacity: 0.4, drift: -2.5, key: 'minesmoke' });
  const torchAt = V(2.9, TY + 0.8, -0.9), lamp = new THREE.PointLight('#ffb866', 22, 0, 2); A.g.add(lamp); const torch = group(A.g); mesh(cylGeo(0.045, 0.03, 0.62, 8), M.woodDark, torch); const tf = mesh(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1.8, 1), M.flame, torch, 0, 0.42, 0); tf.visible = false; const tfire = blaze(A.g, { spots: [[0, 0, 0.26]], power: 0, key: 'torch' }), torchBurns = (t) => { torch.updateWorldMatrix(true, false); tfire.at(t, 1); tfire.g.position.copy(A.g.worldToLocal(torch.localToWorld(V(0, 0.3, 0)))); };
  // the ground between the tunnel and the wall, which drops with it
  const plug = mesh(boxGeo(4.6, -TY - TH + 0.02, 1.82), std('#64472f', { roughness: 1 }), A.g, WX, (TY + TH) / 2, -0.88), turf = mesh(boxGeo(4.6, 0.24, 1.86), std('#6f8f42', { roughness: 1 }), A.g, WX, -0.08, -0.88);
  const PH = -TY - TH + 0.02, lumps = [[0, 0.8, 0.16, 0.10], [0.8, 1.15, -0.13, 0.0], [1.95, 0.7, 0.2, 0.16], [2.65, 1.1, -0.17, 0.05], [3.75, 0.85, 0.14, 0.13]].map(([x, w, a, late]) => { const g = group(A.g); mesh(boxGeo(w, PH, 1.8), plug.material, g, 0, 0, 0); mesh(boxGeo(w, 0.24, 1.84), turf.material, g, 0, PH / 2 - 0.09, 0); return { g, x: WX - 2.3 + x + w / 2, a, late }; });
  const clods = Array.from({ length: 64 }, (_, i) => { const r = (k) => rand01('clod', i, k), up = i % 3 === 0, m = mesh(new THREE.DodecahedronGeometry(0.12 + 0.24 * r('s') ** 2, 0).scale(1 + 0.5 * r('sx'), 0.75, 1), [plug.material, soil, plug.material, dark, digger][i % 5], A.g); return { m, x: WX - 2.35 + 4.7 * r('x'), y0: TY + TH + 0.1 + 1.4 * r('y'), y1: up ? -1.72 + 0.16 * r('e') : TY + 0.12 + 1.5 * r('e') ** 2, z: 0.02 + 0.1 * r('z'), o: 0.16 * r('o'), r: 5 * r('r') }; });
  mesh(boxGeo(4.6, -TY - TH, 60), std('#573d29', { roughness: 1 }), A.g, WX, (TY + TH) / 2, -31.8); mesh(boxGeo(4.6, 0.24, 60), turf.material, A.g, WX, -0.1, -31.8); // the ground behind it stays
  const boom = dustCloud(A.g, V(WX - 0.5, 0.4, 0.4), { size: 1.5, r: 2.4, rise: 3, last: 3 }), boom2 = dustCloud(A.g, V(0.5, TY + 0.7, -0.2), { size: 0.8, r: 1.4, rise: 0.6, last: 1.6, key: 'd2' });
  const top = soldier(M, '#2f4a7a'); A.g.add(top.root);
  // the lookout on the wall: he feels it, looks down, and rides the wall to the ground
  const setA = (t, dug, s, { burn = 0, lit = 0 } = {}) => {
    pickD.visible = dug < 6;
    face.position.x = dug + 10; face.visible = dug < 6; props.forEach((p, i) => { p.visible = dug > [-9.6, -7.4, -5.2, -3, -0.8, 1.4, 3.6, 5.2][i] + 0.8; const k = s > 0 ? clamp01(s * 5) : 0; p.rotation.z = i > 4 ? 1.3 * k : 0; p.scale.y = i > 4 ? 1 - 0.6 * k : 1; });
    const drop = s > 0 ? Math.min(TH - 0.25, 4.9 * s * s) : 0; plug.visible = turf.visible = false; lumps.forEach(({ g, x, a, late }) => { const q = Math.max(0, s - late), y = s > 0 ? Math.min(TH - 0.25 - late, 4.9 * q * q) : 0, k = y / TH; g.position.set(x, (TY + TH) / 2 - y, -0.88); g.rotation.z = a * k; }); clods.forEach(({ m, x, y0, y1, z, o, r }) => { const q = s - o; m.visible = q > 0; if (q > 0) { m.position.set(x, Math.max(y1, y0 - 4.9 * q * q), z); m.rotation.set(r * Math.min(q, 0.6), r, 0); } }); A.w.g.position.y = 0;
    A.w.fall(clamp01((s - 0.22) / 1.25)); { const o = s > 0 ? Math.max(0, 1 - s * 4) : 1; fire.at(t, burn * o); first.at(t, lit * o); } smoke.at(t, burn); boom(s - 0.25, t); boom2(s, t);
    const f = clamp01((s - 0.25) / 0.85), up = ramp(s, 1.35, 1.8), air = s > 0 && s < 1.1, look = ramp(s, 1.7, 2.1); act(top, t, { at: [lerp(WX - 0.1, 0.75, f), lerp(5.77 - drop * 0.75, 0, f * f), -0.7], yaw: lerp(-Math.PI / 2, 0.9, look), lean: s < 0.2 ? 0.25 * ramp(s, -1.2, -0.6) : 0.35 * ramp(s, 1.05, 1.12) * (1 - up), dip: 0.4 * ramp(s, 1.05, 1.12) * (1 - up), r: air ? V(0.4, 1.7 + 0.1 * Math.sin(t * 22), 0.2) : s > 0 ? V(0.4, 1.0, 0.3).lerp(V(0.24, 1.8, 0.12), up) : null, l: air ? V(-0.4, 1.7 - 0.1 * Math.sin(t * 22), 0.2) : s > 0 ? V(-0.4, 1.0, 0.3).lerp(V(-0.24, 1.8, 0.12), up) : null, look: s < 1 ? 0.35 * ramp(s, -1.4, -0.8) : 0.12 * look, turn: 0.12 * Math.sin(t * 7) * look, roll: 0.7 * Math.sin(Math.PI * f) });
  };
  // ---- B: the moat full of water, the tunnel under it
  const lake = pool(B.g, { x0: -3.7, x1: 1.9, y0: -3.1, y1: -0.45, z0: -18, z1: 0.0 }); lake.mat.opacity = 0.7;
  { // the pool is a box: earth wedges hide its corners
    for (const [a, b] of [[-3.7, -2.7], [1.9, 0.8]]) { const s = new THREE.Shape(); s.moveTo(a, 0); s.lineTo(b, -3.1); s.lineTo(a, -3.1); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), std('#6b4c33', { roughness: 1 }), B.g, 0, 0, -0.06); }
  }
  const bTy = -5.6, bRoof = bTy + TH, fill = mesh(boxGeo(19.4, TH, 1.78), soil, B.g, -3.3, bTy + TH / 2, -0.885), faceB = mesh(boxGeo(20, TH, 1.75), soil, B.g, 9.2, bTy + TH / 2, -0.92), propsB = [-10.4, -8.2, -6, -3.8].map((x) => prop(B.g, x, bTy)), E2 = [soldier(M, '#7c3b30'), soldier(M, '#6e4a2c')]; E2.forEach((P) => B.g.add(P.root)); pick(E2[0]);
  const crack = group(B.g, -1.6, bRoof, 0.03); [[0, 0, 0.25, 0.3], [0.05, 0.22, 0.2, -0.5], [-0.03, 0.4, 0.22, 0.4]].forEach(([x, y, l, a]) => { const m = mesh(boxGeo(0.09, l, 0.02), std('#8fd0e6', { roughness: 0.2, emissive: new THREE.Color('#2f7d99'), emissiveIntensity: 0.6 }), crack, x, y + 0.08, 0); m.rotation.z = a; m.castShadow = false; });
  const neck = mesh(new THREE.CylinderGeometry(0.95, 0.5, 1, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.04), std('#7fc3dc', { roughness: 0.15 }), B.g, -1.6, (bRoof - 3.05) / 2, 0.05); neck.castShadow = false;
  const flood = pool(B.g, { x0: -13, x1: -0.8, y0: bTy, y1: bTy + 1.5, z0: -1.75, z1: 0.02 }), wave = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 1); s.bezierCurveTo(-0.35, 1.0, -0.55, 0.75, -0.7, 0.4); s.bezierCurveTo(-0.8, 0.2, -0.9, 0.06, -1, 0); s.closePath(); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 1.77, bevelEnabled: false, curveSegments: 14 }), flood.mat, flood.g, 0, bTy, -1.75); m.castShadow = false; return m; })(), front = puffs(B.g, { at: V(0, bTy + 0.25, 0.05), n: 16, r: 0.5, size: 0.24, rise: 0.55, color: '#e6f5fa', opacity: 0.7, speed: 1.3, key: 'front' }), jet = mesh(cylGeo(0.42, 0.6, 1, 14), std('#a9d9ea', { transparent: true, opacity: 0.85, roughness: 0.1 }), B.g); const foam = puffs(B.g, { at: V(-1.6, bTy + 0.3, 0), n: 18, r: 0.45, size: 0.26, rise: 0.35, color: '#e6f5fa', opacity: 0.6, speed: 0.9, key: 'foam' });
  // up on the bank: a tower on wheels, a ladder, a ram; the lookout with an apple
  const siege = group(B.g, -11, 0, -4.2), sb = new Builder();
  for (const x of [-1.1, 1.1]) for (const z of [-1.0, 1.0]) sb.add('woodDark', boxGeo(0.2, 6.4, 0.2), x, 3.6, z);
  for (const y of [0.55, 2.5, 4.5, 6.4]) sb.add('wood', boxGeo(2.5, 0.14, 2.3), 0, y, 0);
  for (let i = 0; i < 8; i++) sb.add(i % 2 ? 'wood' : 'timber', boxGeo(0.1, 5.6, 0.27), 1.24, 3.6, -0.98 + i * 0.28);
  for (let i = 0; i < 9; i++) sb.add('woodDark', boxGeo(0.7, 0.07, 0.07), -0.3, 0.9 + i * 0.6, 1.16);
  for (const x of [-0.66, 0.06]) sb.add('wood', boxGeo(0.09, 5.6, 0.09), x, 3.3, 1.16); // the rungs' two rails
  sb.add('timber', boxGeo(2.3, 1.7, 0.08), 0, 5.4, 1.02);
  siege.add(sb.build(M)); const wheels = [-1, 1].flatMap((x) => [-1.2, 1.2].map((z) => { const w = group(siege, x * 0.85, 0.5, z); mesh(cylGeo(0.5, 0.5, 0.16, 20).rotateX(Math.PI / 2), M.woodDark, w); mesh(boxGeo(0.85, 0.1, 0.2), M.wood, w); return w; }));
  const crew = [soldier(M), soldier(M, '#6e4a2c'), soldier(M, '#5a5a3a'), soldier(M), soldier(M, '#7c3b30')]; crew.forEach((P) => B.g.add(P.root)); const mate = soldier(M, '#2f4a7a'); B.g.add(mate.root);
  const ladder = group(B.g); for (const s of [-0.22, 0.22]) mesh(boxGeo(0.07, 4.4, 0.07), M.wood, ladder, s, 2.2, 0); for (let i = 0; i < 9; i++) mesh(boxGeo(0.44, 0.05, 0.05), M.woodDark, ladder, 0, 0.35 + i * 0.46, 0);
  const ram = group(B.g); mesh(cylGeo(0.17, 0.19, 3.0, 12).rotateZ(Math.PI / 2), M.trunk, ram); mesh(new THREE.SphereGeometry(0.24, 14, 10).scale(1.3, 1, 1), M.iron, ram, 1.5, 0, 0);
  const plop = splash(B.g, V(-1.4, -0.4, -1.6)), plop2 = splash(B.g, V(WX - 4.2, -0.4, -1.3), { high: 5, wide: 1.3, key: 'pl2', color: '#c9d9b8' }), plop3 = splash(B.g, V(-2.4, -0.4, -0.4), { high: 5, wide: 1.8, key: 'pl3' });
  const T2 = makeTeller(M, teller); B.g.add(T2.root);
  const hut = group(B.g, WX - 2.2, 4.1, -1.7), hb = new Builder(); hb.add('stone', boxGeo(3.1, 1.7, 1.3), -0.3, 0, 0); hb.add('slate', boxGeo(3.1, 0.12, 1.5), -0.25, 1.05, 0, 0, 0, 0.09); hb.add('stoneDark', boxGeo(0.9, 0.3, 1.0), -1.15, -0.98, 0); hb.add('void', boxGeo(0.62, 0.04, 0.8), -1.15, -1.13, 0); for (const z of [-0.4, 0.4]) hb.add('stoneDark', boxGeo(0.6, 0.35, 0.22), 0.25, -1.0, z); hut.add(hb.build(M));
  const drip = mesh(new THREE.SphereGeometry(0.24, 12, 10).scale(1, 1.35, 1), std('#5a4027', { roughness: 0.7 }), B.g);
  const hideB = () => { [...crew, ...E2, mate, T2].forEach((P) => { P.root.visible = false; }); siege.visible = ladder.visible = ram.visible = drip.visible = false; [crack, jet, neck, flood.g, foam.g, front.g, faceB, ...propsB].forEach((o) => { o.visible = false; }); plop(-1); plop2(-1); plop3(-1); hut.visible = fill.visible = true; };
  // ---- C: the dry ditch
  const F = [soldier(M), soldier(M, '#6e4a2c')], G = soldier(M, '#2f4a7a'), G2 = soldier(M, '#2f4a7a'); [...F, G, G2].forEach((P) => C.g.add(P.root)); const rock = mesh(new THREE.DodecahedronGeometry(0.24, 0), std('#8d8171', { roughness: 1 }), C.g), ditchL = new THREE.PointLight('#fff1da', 60, 0, 2), chips = burst(C.g, { at: V(-0.6, -1.4, -0.9), n: 12, color: '#b7ab98', size: 0.07, speed: 2.4, key: 'chips' }); ditchL.position.set(-1.6, 0.2, 3.4); mesh(boxGeo(5.7, 3.4, 0.6), std('#5f4630', { roughness: 1 }), C.g, -0.9, -1.75, -17); C.g.add(ditchL);

  const S = tellerSet(M, teller, { dress(b, Z) { for (let i = 0; i < 3; i++) b.add('clothIvory', cylGeo(0.05, 0.05, 0.7, 10).rotateZ(1.2), -1.7 + i * 0.12, 0.35 + i * 0.1, Z + 0.4); } });
  // a little castle of wood on the counter
  const toy = group(S.g, -0.5, S.top, 0.5), tb = new Builder(); for (const [x, z] of [[-0.2, -0.12], [0.2, -0.12], [-0.2, 0.12], [0.2, 0.12]]) { tb.add('stone', cylGeo(0.06, 0.065, 0.3, 14), x, 0.15, z); tb.add('roofRed', new THREE.ConeGeometry(0.075, 0.12, 14), x, 0.36, z); } for (const z of [-0.12, 0.12]) tb.add('stone', boxGeo(0.4, 0.19, 0.04), 0, 0.095, z); for (const x of [-0.2, 0.2]) tb.add('stone', boxGeo(0.04, 0.19, 0.24), x, 0.095, 0); tb.exact = true; toy.add(tb.build(M)); toy.scale.setScalar(0.8);
  const water = mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 40).rotateX(Math.PI / 2).scale(1.12, 0.35, 0.92), std('#3f86a6', { roughness: 0.15 }), toy, 0, 0.012, 0); water.castShadow = false;

  const out = { indoor: 0, phase: 0.3, radius: 15 };
  const dig = (P, t, x, y, k) => { const s = (t * 1.1 + k) % 1, h = s < 0.6 ? ease(s / 0.6) : 1 - ease((s - 0.6) / 0.18); act(P, t, { at: [x, y, -0.8], yaw: Math.PI / 2, lean: 0.2 + 0.25 * (1 - h), dip: 0.06, r: V(0.26, 0.95 + 0.6 * h, 0.52), l: V(-0.05, 0.9 + 0.55 * h, 0.58) }); return s; };
  return {
    ask: { flash: [{ of: 'flood', at: (l) => l.word('water'), before: 0.35, lasts: 1.6 }, { of: 'fall', at: (l) => l.word('falls') + 0.02, before: 0.2 }] }, // the moat bursts into the tunnel; then the wall that had no moat,
    teller: S.shot({ update(t, u) { const p = ramp(u, 0.45, 0.6); talk(S.P, t, { r: V(lerp(0.34, 0.1, p), lerp(1.0, 1.2, p), lerp(0.42, 0.6, p)), lean: 0.12 * p, turn: -0.1 * p }); } }),
    tunnel: { ...out, group: A.g, cam: move(V(2.6, 4.6, 24), V(0.6, 0.6, 0), V(-0.8, -1.4, 14), V(0.3, -3.2, 0)),
      update(t, u) {
        const x = lerp(-2.0, 2.6, ease(u)); setA(t, x, -9); const s = dig(D[0], t, x - 0.75, TY, 0); crumbAt.set(x, TY + 0.95, -0.35); crumbs.at(((s - 0.75 + 1) % 1) / 1.1);
        const w = Math.abs((((t * 0.22) % 1) * 2) - 1), wx = lerp(x - 8, x - 1.9, w), back = (t * 0.22) % 1 < 0.5; act(D[1], t, { at: [wx, TY, -0.85], yaw: back ? -Math.PI / 2 : Math.PI / 2, ph: wx * 5, amp: 1, r: V(0.24, 1.05, 0.42), l: V(-0.24, 1.05, 0.42) });
        torch.position.set(x - 2.6, TY + 1.35, -1.6); torch.rotation.z = 0; torch.visible = true; lamp.position.set(x - 1.8, TY + 1.5, 0.1); lamp.intensity = 20 + 3 * Math.sin(t * 13); torchBurns(t);
      },
      notes: [note('The wall', V(WX - 0.2, 3.9, 0), 0.04, (l) => l.word('climb') - 0.02), note('Wooden props', V(-3, TY + TH - 0.05, 0.1), (l) => l.word('held') + 0.02, 1)],
      hits: (l, d) => Array.from({ length: Math.floor(d * 1.1) }, (_, i) => [(i + 0.75) / 1.1 / d, 'chisel']).filter(([x]) => x < 0.97) },
    fall: { ...out, group: A.g, cam: move(V(0.6, -0.4, 16), V(2.4, -1.8, 0), V(0.4, 3.2, 21), V(2.6, 0.6, 0)),
      update(t, u, line, d) {
        const runs = line.word('runs'), go = line.word('falls') + 0.02, s = (u - go) * d, lit = ramp(u, line.word('fire') - 0.02, line.word('fire') + 0.08); setA(t, 7, s, { lit, burn: ramp(u, runs + 0.04, runs + 0.16) }); /* one prop first; all of them once the men are gone */ crumbs.at(-1);
        const k = clamp01((u - runs + 0.05) * d / 1.9), low = ramp(u, 0.02, line.word('fire') - 0.03), a = [2.4, 1.0].map((x, i) => lerp(x - i * 0.6, -15 - i, k * k * 0.4 + k * 0.6));
        D.forEach((P, i) => { const run = u > runs - 0.05; act(P, t, { at: [a[i], TY, -0.85], yaw: run ? -Math.PI / 2 : i ? Math.PI / 2 : Math.PI / 2, ph: a[i] * 4.2, amp: run ? 1.5 : 0, lean: run ? 0.3 : (i ? 0.2 : 0.5) * during(u, 0.02, runs - 0.06, 0.06), dip: run || i ? 0 : 0.16 * low, r: run ? V(0.35, 1.1, 0.3 * Math.sin(a[i] * 4.2)) : i ? null : V(0.2, 1.05, 0.5).lerp(V(0.2, 0.42, 0.6), low), l: run ? V(-0.35, 1.1, -0.3 * Math.sin(a[i] * 4.2)) : null }); P.root.visible = a[i] > -12.8; });
        torch.visible = true; { const f = clamp01((u - runs + 0.05) * d / 0.35), at = handIn(D[0], 'r', A.g).add(V(0.2, 0.14, 0.06)); if (f <= 0) torchAt.copy(at); torch.position.copy(torchAt).lerp(V(torchAt.x + 0.7, TY + 0.1, torchAt.z + 0.3), f * f); torch.rotation.z = lerp(-0.4, -1.9, low) + 0.3 * f; } /* in his hand, then thrown down among the props */ lamp.position.set(1.5, TY + 1.5, 0.1); lamp.intensity = 14 * (1 - lit); torchBurns(t);
      },
      notes: [note('Fire', V(3.4, TY + 1.7, 0.1), (l) => l.word('props') + 0.03, (l) => l.word('falls') - 0.02, { kind: 'bad' })],
      hits: (l, d) => [[l.word('falls') + 0.02, 'crash'], [l.word('falls') + 0.02 + 0.8 / d, 'ram'], [l.word('falls') + 0.02 + 1.2 / d, 'crash']].map(([x, k]) => [Math.min(0.98, x), k]) },
    flood: { ...out, group: B.g, cam: move(V(-1.0, 1.6, 23), V(-0.6, -3.0, 0), V(-2.6, -1.8, 16), V(-2.6, -5.0, 0)),
      update(t, u, line, d) {
        hideB(); lake.at(t); fill.visible = false; faceB.visible = true; faceB.position.x = 9.2; propsB.forEach((p) => { p.visible = true; });
        const c = line.word('crack'), s = (u - line.word('water') + 0.02) * d, x = -1.65; crack.visible = u > c - 0.02 && s < 0.3; crack.scale.setScalar(1 + 0.12 * Math.sin(t * 20));
        jet.visible = neck.visible = s > 0; { const w = lerp(0.2, 1, ramp(s, 0, 0.6)); neck.scale.set(w * (1 + 0.05 * Math.sin(t * 25)), -3.05 - bRoof + 0.1, 1); } const jh = Math.min(TH, 5 * s * s + 0.1); { const w = lerp(0.22, 1, ramp(s, 0.05, 0.7)); jet.scale.set(w * (1 + 0.08 * Math.sin(t * 25)), jh, w); } jet.position.set(-1.6, bRoof - jh / 2, -0.7);
        const reachX = Math.max(-13, -1.6 - 7 * Math.max(0, s - 0.35)), lev = bTy + 0.35 + 1.35 * clamp01((s - 0.4) / 2.2); flood.g.visible = false; if (s > 0.4) flood.level(lev, t, reachX, -0.8); wave.position.x = reachX; wave.scale.set(1.5, lev - bTy, 1); front.g.position.x = reachX - 0.7; front.at(t, s > 0.4 && reachX > -11.5 ? 1 : 0); foam.at(t, s > 0.3 ? 1 : 0);
        E2.forEach((P, i) => {
          if (s < 0.25) { if (i === 0 && u < c - 0.02) dig(P, t, x, bTy, 0); else act(P, t, { at: [x - i * 1.7, bTy, -0.8], yaw: Math.PI / 2, look: -0.45 * ramp(u, c, c + 0.04), r: i ? V(0.24, 1.0, 0.4) : V(0.3, 1.0, 0.35) }); return; }
          const k = s - 0.25 - i * 0.05, px = x - i * 1.7 - 3.2 * k - 1.1 * k * k; act(P, t, { at: [px, lerp(bTy, Math.max(bTy, lev - 1.0), ramp(k, 0.08, 0.4)) + 0.05 + 0.05 * Math.sin(t * 5 + i), -0.8], yaw: lerp(Math.PI / 2, -Math.PI / 2, ramp(k, -0.02, 0.22)), pitch: 0.5 * ramp(k, 0.08, 0.42), roll: 0.3 * Math.sin(t * 4 + i * 2) * ramp(k, 0.1, 0.4), ph: t * 12, amp: 1.2, r: V(0.45, 1.6 + 0.2 * Math.sin(t * 13 + i), 0.3), l: V(-0.45, 1.6 - 0.2 * Math.sin(t * 13 + i), 0.3) }); P.root.visible = px > -12.6; // carried out, arms in the air
        });
      },
      notes: [note('The moat', V(-0.9, -0.4, 0.05), 0.06, (l) => l.word('crack') - 0.03), note('A crack', V(-1.6, bRoof + 0.5, 0.05), (l) => l.word('crack'), (l) => l.word('water') - 0.03, { kind: 'bad' })],
      hits: (l, d) => [[l.word('crack'), 'chisel'], [l.word('water'), 'splash'], [Math.min(0.97, l.word('water') + 0.9 / d), 'splash']] },
    tower: { ...out, group: B.g, cam: move(V(-3.4, 3.0, 17.5), V(-2.9, 0.6, -1), V(-3.6, 4.2, 20), V(-3.0, 1.7, -2)),
      update(t, u, line, d) {
        hideB(); lake.at(t); siege.visible = true; const stop = line.word('wheels') + 0.02, k = clamp01((u - 0.12) / (stop - 0.12)), x = lerp(-13.5, -4.35, 1 - (1 - k) ** 1.4), q2 = Math.max(0, (u - stop) * d); siege.position.x = x; siege.position.y = -0.12 * Math.min(1, q2 * 3); siege.rotation.z = u < stop ? 0 : -0.13 * Math.min(1, q2 * 3) - 0.05 * Math.sin(q2 * 5) * Math.exp(-q2 * 0.7); wheels.forEach((w) => { w.rotation.z = -x / 0.5; });
        crew.slice(0, 2).forEach((P, i) => act(P, t, { at: [x - 1.75, 0, -4.8 + i * 1.2], yaw: Math.PI / 2, ph: x * 6, amp: k < 1 ? 1 : 0, lean: k < 1 ? 0.35 : 0.05, r: V(0.25, 1.15, 0.5), l: V(-0.25, 1.15, 0.5) }));
        const goes = (e) => Math.max(0, (u - e) * d - 0.75); // a moment to look, then away to the left
        // the ladder is too short: it goes down flat into the water, its man looks at it
        const la = ramp(u, line.word('ladder') - 0.04, line.word('ladder') + 0.05), f = clamp01((u - line.word('ladder') - 0.05) * d / 0.55); ladder.visible = true; ladder.position.set(-3.8, 0.02, -1.6); ladder.rotation.set(0, Math.PI / 2, 0); ladder.rotation.z = -0.15 - 1.42 * f * f - 0.02 * la; ladder.rotation.order = 'YXZ'; ladder.rotation.y = 0; plop((u - line.word('ladder') - 0.05) * d - 0.55);
        const g2 = goes(line.word('ladder') + 0.05); act(crew[2], t, { at: [-4.45 - 3.4 * g2, 0, -1.6 + Math.min(1.4, g2 * 1.5)], yaw: g2 > 0 ? -Math.PI / 2 : Math.PI / 2, ph: g2 * 11, amp: g2 > 0 ? 1.1 : 0, r: f < 0.15 ? V(0.2, 1.3, 0.55) : V(0.33, 1.42, 0.1), l: f < 0.15 ? V(-0.2, 1.1, 0.6) : null, look: 0.25 * f, lean: 0.1 * f });
        { // two men run up with the ram: they stop, the ram does not
          const e = line.word('ram') + 0.05, q = clamp01(u / e), rx = lerp(-9.5, -5.0, q), v = (u - e) * d, T = 0.55, w = clamp01(v / T), g3 = goes(e); ram.visible = true;
          if (v < 0) { ram.position.set(rx, 1.0 + 0.03 * Math.sin(rx * 6), 0.15 - 0.6); ram.rotation.set(0, 0, 0); } else { ram.position.set(lerp(-5.0, -1.9, w), v < T ? 1.0 + 0.5 * v - 5.2 * v * v : -0.42 + 0.06 * Math.sin(t * 3) - 0.35 * Math.exp(-(v - T) * 3), -0.45); ram.rotation.set(0, 0, v < T ? -0.75 * w : -0.75 * Math.exp(-(v - T) * 2.5) + 0.05 * Math.sin(t * 2.3)); }
          plop3(v - T);
          [3, 4].forEach((n, i) => act(crew[n], t, { at: [rx - 0.95 + 1.5 * i - 3.6 * g3, 0, -0.75], yaw: g3 > 0 ? -Math.PI / 2 : Math.PI / 2, ph: rx * 5 + i + g3 * 11, amp: q < 1 ? 1.3 : g3 > 0 ? 1.1 : 0, lean: q < 1 ? 0.25 : g3 > 0 ? 0.1 : -0.16 * Math.exp(-v), r: v < 0 ? V(-0.14, 1.02, 0.48) : g3 > 0 ? null : V(0.4, 1.35, 0.4), l: v < 0 ? V(-0.36, 1.0, 0.1) : g3 > 0 ? null : V(-0.4, 1.35, 0.4), look: v < 0 ? 0 : 0.25 }));
        }
        act(mate, t, { at: [WX - 0.1, 5.62, -0.75], yaw: -1.1, r: V(0.36 + 0.1 * Math.sin(t * 7) * ramp(u, stop, stop + 0.05), lerp(1.0, 1.72, ramp(u, stop, stop + 0.06)), 0.2), look: 0.15 }); act(crew[1], t, { at: [x - 1.75, 0, -3.6], yaw: Math.PI / 2, ph: x * 6 + 1, amp: k < 1 ? 1 : 0, lean: k < 1 ? 0.35 : 0.05, r: V(0.25, 1.15, 0.5), l: V(-0.25, 1.15, 0.5) });
      },
      notes: [note('Stuck', V(-4.1, 7.0, -4.2), (l) => l.word('wheels') + 0.05, 1, { kind: 'good', free: true })],
      hits: (l, d) => [[l.word('ram') + 0.05 + 0.55 / d, 'splash'], [l.word('wheels') + 0.02, 'thud'], [Math.min(0.97, l.word('ladder') + 0.05 + 0.55 / d), 'splash']] },
    dry: { ...out, group: C.g, cam: move(V(-1.0, 4.4, 22.5), V(0.7, 0.4, 0), V(-0.4, 2.4, 19.5), V(0.7, 0.4, 0)),
      update(t, u, line, d) {
        const fall = line.word('bad'), s = (u - fall) * d, T0 = 0.95, k = clamp01(s / T0), hit = s > T0, hop = (u * d) % 1.15 / 1.15, jump = Math.max(0, Math.sin(Math.PI * clamp01(hop / 0.6)));
        F.forEach((P, i) => i && s < 0.1 ? act(P, t, { at: [-2.15, -3.1 + 0.62 * jump, -0.9], yaw: -Math.PI / 2, lean: 0.1, dip: 0.14 * (hop > 0.6 ? Math.sin(Math.PI * (hop - 0.6) / 0.4) : 0), ph: t * 14, amp: 0.7 * jump, r: V(0.2, 1.75 - 0.35 * (1 - jump), 0.42), l: V(-0.2, 1.6 + 0.2 * Math.sin(t * 12) * jump, 0.42), look: -0.4 }) : act(P, t, { at: [-0.6 - i * 1.5 - (hit && !i ? 0.35 * clamp01((s - T0) * 4) : 0), -3.1, -0.9], yaw: Math.PI / 2, look: -0.5, dip: hit && !i ? 0.42 * clamp01((s - T0) * 6) : 0, lean: hit && !i ? 0.4 * clamp01((s - T0) * 6) : 0, turn: 0, r: i ? V(0.3, 1.35, 0.35) : s > 0 ? V(0.16, 1.6, 0.18) : V(0.42, 0.95, 0.15), l: i ? null : s > 0 ? V(-0.16, 1.6, 0.18) : null }));
        act(G, t, { at: [WX - 0.15, 5.62, -0.75], yaw: -Math.PI / 2, lean: 0.35 * ramp(u, fall - 0.1, fall), r: s < 0 ? V(0.2, 1.2, 0.35) : V(0.3, 1.0, 0.7), l: s < 0 ? V(-0.16, 1.2, 0.35) : null, look: 0.3 });
        const p0 = V(WX - 0.62, 6.75, -0.8), p1 = V(-0.6, -1.35, -0.9); if (s < 0) rock.position.copy(p0); else if (!hit) rock.position.set(lerp(p0.x, p1.x, k), lerp(p0.y, p1.y, k * k), -0.85); else { const q = s - T0; rock.position.set(p1.x - 2.6 * q, Math.max(-2.9, p1.y + 2.7 * q - 4.9 * q * q), -0.4 + 1.5 * q); } rock.rotation.set(t * 3 * (k < 1 ? k : 1), 0, t * 2); chips.at(s - T0); G2.root.visible = false;
      },
      notes: [note('Too steep to climb', V(-1.0, -0.5, 0.2), (l) => l.word('deep') - 0.02, (l) => l.word('bad') - 0.05, { free: true })],
      hits: (l, d) => [[Math.min(0.97, l.word('bad') + 0.95 / d), 'clang']] },
    joke: { ...out, group: B.g, radius: 11, name: () => V(-3.75, 2.35, -1.0), cam: move(V(-1.9, 2.6, 16.4), V(-1.45, 1.35, -1), V(-1.5, 2.2, 15.2), V(-1.15, 1.45, -1)),
      update(t, u, line, d) { // the hole above, the water below: one, and then one more
        hideB(); lake.at(t); T2.root.visible = true; T2.root.position.set(-4.15, 0, -1.0); T2.root.rotation.set(0, 0.35, 0); T2.body.position.y = 0.62;
        const go = line.word('toilets'), s1 = (u - go) * d, T0 = Math.sqrt(3.25 / 4.9), again = T0 + 0.75, s = s1 > again ? s1 - again : s1, y = 2.85 - 4.9 * s * s, wet = s1 > T0; drip.visible = s > 0 && y > -0.4; drip.position.set(WX - 3.35 - 0.85 * clamp01(s / T0), y, -1.3); plop2(s - T0);
        talk(T2, t, { r: V(0.46, lerp(1.0, 1.25, ramp(u, 0.1, 0.25)), 0.35), l: wet ? V(-0.1, 1.72, 0.24) : null, lean: wet ? -0.12 : 0 });
      },
      hits: (l, d) => [[Math.min(0.94, l.word('toilets') + 0.82 / d), 'splash'], [Math.min(0.98, l.word('toilets') + 2.38 / d), 'splash']] },
    end: S.end(),
  };
}
