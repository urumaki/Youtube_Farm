// "How does a falcon strike before its prey can escape?" (src/sim/howto.js, episode 'falcon'): a meadow with the falconer, then high in the air
// beside the falcon: the drop, the speed, the eye, the turn; and the hood.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { bird, pigeon } from './owl.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, wood, streams, puffs, burst, featherGeo, makeTeller, talk, note } from './kit.js';

const SLATE = '#56616e', BUFF = '#e6d8bd', DARK = '#2c333c';
/** The falcon's head about its own middle (radius r), the beak toward +z: slate cap, pale cheeks, the dark moustache, yellow round the eye; lid(k) draws the third eyelid across. */
function falconHead(parent, r, fine = 1) {
  const g = group(parent), cap = std(SLATE, { roughness: 0.9 }), pale = std(BUFF, { roughness: 0.95 }), dark = std(DARK, { roughness: 0.9 }), yel = std('#e7b52c', { roughness: 0.45 }), horn = std('#6f7f8e', { roughness: 0.3 }), S = Math.round(40 * fine);
  // one ball coloured by where it is: cap above, throat and cheek pale, a dark stripe under the eye
  const geo = new THREE.SphereGeometry(r, S * 2, S), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), CAP = new THREE.Color(SLATE), PALE = new THREE.Color(BUFF), DK = new THREE.Color(DARK);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / r, y = p.getY(i) / r, z = p.getZ(i) / r, wob = 0.05 * Math.sin(z * 9) * Math.sin(x * 11); const st = Math.exp(-(((z - 0.42 + 0.25 * (y + 0.2)) / 0.16) ** 2)) * clamp01((x - 0.25) * 4) * clamp01((y + 0.75) * 4); c.copy(PALE).lerp(CAP, clamp01((y - 0.12 + wob + 0.3 * (z < -0.2 ? 1 : 0)) * 9)); c.lerp(DK, clamp01(st * 1.6) * (y < 0.3 ? 1 : 0)); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), g);
  // the beak: short, hooked, yellow at its root with the round nostril
  mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.27 * r, 0.25 * r, 0.28 * r), yel, g, 0, -0.08 * r, 0.9 * r);
  const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0.95), V(0, 0.0, 1.2), V(0, -0.14, 1.36), V(0, -0.34, 1.36)].map((v) => v.multiplyScalar(r))), 20, 1, 12), hp = hook.attributes.position;
  { const cv = new THREE.CatmullRomCurve3([V(0, 0, 0.95), V(0, 0.0, 1.2), V(0, -0.14, 1.36), V(0, -0.34, 1.36)].map((v) => v.multiplyScalar(r))), q = V(); for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / 13) / 20; cv.getPointAt(k, q); const w = r * 0.2 * (1 - 0.9 * k ** 1.3); hp.setXYZ(i, q.x + (hp.getX(i) - q.x) * w, q.y + (hp.getY(i) - q.y) * w, q.z + (hp.getZ(i) - q.z) * w); } hook.computeVertexNormals(); }
  mesh(hook, horn, g, 0, -0.04 * r, 0);
  const lids = [];
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.03 * r, 10, 8), dark, g, s * 0.13 * r, 0.02 * r, 1.13 * r);
    const e = group(g, s * 0.74 * r, 0.2 * r, 0.5 * r); e.rotation.y = s * 0.98; // looks along its own +z
    mesh(new THREE.TorusGeometry(0.25 * r, 0.055 * r, 10, 32), yel, e, 0, 0, 0.07 * r).castShadow = false;
    mesh(new THREE.SphereGeometry(0.25 * r, 32, 24), std('#1c0f08', { roughness: 0.04, envMapIntensity: 3 }), e, 0, 0, 0.0).castShadow = false;
    const brow = mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.36 * r, 0.08 * r, 0.16 * r), cap, e, 0, 0.27 * r, 0.05 * r); brow.rotation.z = s * 0.14;
    // the third eyelid: a thin milky shell that slides from the beak's side backwards
    const lidM = new THREE.MeshStandardMaterial({ color: '#dfe9f2', transparent: true, opacity: 0.55, roughness: 0.15, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false });
    const l = mesh(new THREE.SphereGeometry(0.262 * r, 32, 24, 0, Math.PI), lidM, group(e), 0, 0, 0); l.castShadow = false; l.renderOrder = 3; lids.push({ l, s });
  }
  return { g, lid(k) { lids.forEach(({ l, s }) => { l.visible = k > 0.01; l.rotation.y = -s * (1 - k) * Math.PI * 0.62; l.material.opacity = 0.5 * Math.min(1, k * 4); }); } };
}
/** The falcon, like the kingdom's other birds (owl.js `bird`), with long pointed wings. */
function falcon(parent) {
  const B = bird(parent, { back: SLATE, belly: BUFF, wing: '#4a545f', tipCol: '#363e47', dots: null, headR: 0.02, inner: 0.8, chord: 0.72, outer: 1.95, round: 0 });
  B.head.position.set(0, 0.2, 1.0);
  const bar = std('#5b5348', { roughness: 1 });
  for (let r = 0; r < 6; r++) for (let i = -2; i <= 2; i++) { const z = 0.55 - 0.23 * r, x = i * 0.13, k = 1 - (x / 0.41) ** 2 - ((z - 0.04) / 0.9) ** 2; if (k > 0.05) mesh(new THREE.SphereGeometry(1, 6, 4).scale(0.045, 0.02, 0.03), bar, B.g, x, -0.06 - 0.425 * Math.sqrt(k), z).castShadow = false; } // the bars on its chest
  const H = falconHead(B.head, 0.36); H.lid(0);
  const yel = std('#e0ad2e', { roughness: 0.5 }), black = std('#15120f', { roughness: 0.4 }), feet = [-1, 1].map((s) => { const l = group(B.legs, s * 0.17, 0, 0); mesh(cylGeo(0.13, 0.07, 0.34, 10), std(BUFF, { roughness: 1 }), l, 0, -0.1, 0); mesh(cylGeo(0.05, 0.05, 0.3, 8), yel, l, 0, -0.36, 0); for (let i = -1; i <= 1; i++) { mesh(cylGeo(0.022, 0.035, 0.24, 6).rotateX(Math.PI / 2), yel, l, 0.07 * i, -0.5, 0.11).rotation.y = 0.45 * i; mesh(new THREE.ConeGeometry(0.02, 0.1, 6).rotateX(Math.PI / 2 + 0.7), black, l, 0.13 * i, -0.53, 0.25); } return l; });
  return { ...B, H, feet, tuck(k) { feet.forEach((f) => { f.rotation.x = 1.35 * k; f.position.y = 0.1 * k; }); } };
}

export function buildFalcon({ M, teller }) {
  const sky = new THREE.Group();
  const trees = Array.from({ length: 110 }, (_, i) => { const a = 6.28 * rand01('falc', 'a', i), r = 24 + 90 * Math.sqrt(rand01('falc', 'r', i)); return [Math.cos(a) * r, Math.sin(a) * r, 6 + 6 * rand01('falc', 'h', i), i % 3 ? 'oak' : 'fir']; }).filter(([x, z]) => !(z > 0 && Math.abs(x) < z * 0.7));
  sky.add(wood(M, { trees, r: 11, tufts: 520, key: 'falc', ground: '#6f8f42', clear: (x, z) => Math.hypot(x, z) > 0.7 }));
  const HI = 60; // where the flights are filmed, high over the meadow
  const field = [['#8fae4a', 40, -70, 60, 34], ['#c2a950', -38, -88, 50, 40], ['#5d7f38', 8, -150, 90, 50], ['#b7bb62', -80, -160, 70, 60], ['#7f9f45', 90, -170, 70, 70]]; // the land from above: strips of field
  field.forEach(([c, x, z, w, d], i) => { const m = mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), std(c, { roughness: 1 }), sky, x, 0.05 + 0.01 * i, z); m.rotation.y = 0.3 * i; m.castShadow = false; });
  const F = falcon(sky), PG = pigeon(sky), P = makeTeller(M, teller); sky.add(P.root);
  const clouds = Array.from({ length: 5 }, (_, i) => puffs(sky, { at: V(0, 0, 0), n: 9, r: 2.6, size: 1.9, rise: 0.9, speed: 0.02, color: '#ffffff', opacity: 0.42, key: `cloud${i}` }));
  // the air along the drop: smooth round the body, closing behind
  const drop = group(sky, 0, HI, 0), smooth = streams(drop, { lanes: 12, n: 3, len: 0.24, width: 0.05, color: '#ffffff', opacity: 0.85, path: (k, l) => { const s = l % 2 ? 1 : -1, y = -4.6 + 9.2 * k, b = 0.62 * Math.exp(-(((y + 0.15) / 1.35) ** 2)), o = 0.12 + 0.2 * Math.floor(l / 2); return [s * (o * (1 - 0.25 * Math.exp(-(y * y) / 4)) + b), y, 0.55 - 0.1 * (l % 3)]; } });
  const rush = streams(drop, { lanes: 26, n: 3, len: 0.3, width: 0.045, color: '#ffffff', opacity: 0.6, path: (k, l) => [-3.4 + 6.8 * rand01('rush', l), -6 + 12 * k, -1.6 + 3 * rand01('rush', l, 'z')] });
  const side = group(sky, 0, HI, 0), wind = streams(side, { lanes: 18, n: 3, len: 0.22, width: 0.05, color: '#ffffff', opacity: 0.7, path: (k, l) => { const x = 5 - 10 * k, y0 = -2.6 + 5.2 * rand01('eyew', l), n = Math.exp(-(((x - 0.3) / 1.6) ** 2)); return [x, y0 + Math.sign(y0) * 1.0 * n * Math.exp(-Math.abs(y0) * 0.8), 1.9]; } });
  const EYE = group(sky, 0, HI, 0), big = falconHead(EYE, 1.9, 2); big.g.rotation.y = 0.95;
  const plume = burst(sky, { at: V(0, HI, 0), n: 26, color: '#f1eee8', size: 0.1, speed: 3.6, dir: V(0.3, 0.4, 0.4), spread: 1.1, g: 1.4, life: 1.6, key: 'plume', geo: featherGeo(0.32, 0.1, { tip: 0.6 }) });

  // ---- the glove, the hood with its plume, a bit of meat; a perch in the grass
  const leather = std('#7a4a26', { roughness: 0.75 }), hood = group(sky), glove = group(sky);
  mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.119, 0.112, 0.112), std('#8e2f22', { roughness: 0.6 }), hood); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.02, 0.05, 0.05), leather, hood, s * 0.11, 0.012, 0.045); // the round pieces over the eyes
  for (let i = -1; i <= 1; i++) mesh(featherGeo(0.13, 0.03, { tip: 0.4 }).rotateZ(1.3), M.clothIvory, hood, 0, 0.09, -0.01).rotation.y = i * 0.9; mesh(cylGeo(0.018, 0.022, 0.03, 8), leather, hood, 0, 0.1, 0);
  mesh(new THREE.SphereGeometry(1, 16, 12).scale(0.085, 0.07, 0.09), leather, glove); mesh(cylGeo(0.07, 0.105, 0.2, 14).rotateX(-Math.PI / 2), leather, glove, 0, -0.01, -0.13);
  const meat = mesh(new THREE.SphereGeometry(1, 12, 9).scale(0.028, 0.022, 0.045), std('#a5342a', { roughness: 0.4 }), sky);

  const all = [F.g, PG.g, P.root, drop, side, EYE, hood, glove, meat, ...clouds.map((c) => c.g)];
  const show = (...o) => { all.forEach((x) => { x.visible = o.includes(x); }); plume.at(-1); };
  const fly = (B, at, s, ry, rx, rz, flap, fold) => { B.g.position.copy(at); B.g.scale.setScalar(s); B.g.rotation.order = 'YXZ'; B.g.rotation.set(rx, ry, rz); B.pose(flap, fold); };
  const cloudsAt = (t, list) => clouds.forEach((c, i) => { if (!list[i]) { c.g.visible = false; return; } c.g.position.copy(list[i]); c.at(t + i * 7, 1); });
  // on the fist: the hand held out on its left side, the falcon upright on the glove; returns where its head is
  const onFist = (t, l, look = 0) => {
    reach(P, 'l', l); P.root.updateMatrixWorld(true);
    const h = sky.worldToLocal(P.l.hand.getWorldPosition(V()));
    glove.position.copy(h); glove.rotation.set(0, -0.5, 0);
    const s = 0.27; F.tuck(0); fly(F, h.clone().add(V(0, 0.29, 0.02)), s, 0.35, -1.05, 0, -0.35, 1); F.head.rotation.set(1.05, 0, look); F.legs.rotation.x = 1.05;
    F.g.updateMatrixWorld(true);
    return sky.worldToLocal(F.head.getWorldPosition(V()));
  };
  const cap = (at) => { hood.position.copy(at).add(V(0, 0.008, 0.002)); hood.rotation.set(0, 0.35, 0); };
  const FIST = V(-0.4, 1.02, 0.4), out = { group: sky, indoor: 0, phase: 0.25, radius: 6 }, near = move(V(0.25, 1.6, 4.5), V(-0.05, 1.25, 0), V(0.1, 1.55, 3.95), V(-0.05, 1.27, 0), 40);
  const tag = () => V(0.05, 2.02, 0), base = (B) => { B.legs.rotation.x = 0; B.head.rotation.set(0, 0, 0); };
  const stoop = (t, u, fold) => { base(F); F.tuck(1); fly(F, V(0.05 * Math.sin(t * 3), HI + 0.05 * Math.sin(t * 5), 0), 1.25, 0.5, Math.PI / 2 - 0.12 * (1 - fold), 0.05 * Math.sin(t * 2.2), lerp(0.15, -0.05, fold), fold); };

  return {
    ask: {
      ...out, radius: 14, cam: move(V(6.5, HI + 2.6, 11.5), V(0.4, HI + 1.4, 0), V(5.6, HI + 1.6, 10.2), V(0.2, HI + 0.6, 0), 46),
      update(t, u) {
        show(F.g, PG.g); base(F); F.tuck(1);
        // the pigeon has not seen it: out of the sky, behind and above, straight at it
        fly(PG, V(0.5, HI - 0.6 + 0.12 * Math.sin(t * 11), 1.6), 0.85, Math.PI / 2 - 0.3, 0, 0, 0.15 + 0.6 * Math.sin(t * 11), 0);
        const k = Math.pow(u, 1.5), p = V(-6.5, HI + 12, -7).lerp(V(-0.9, HI + 0.75, 0.7), k); fly(F, p, 0.95, 0.75, 0.95, 0, 0.1, 0.9);
        cloudsAt(t, [V(-11, HI + 3, -20), V(9, HI - 3, -24), V(3, HI + 10, -30)]);
      },
    },
    teller: {
      ...out, name: tag, cam: (u) => { const c = near(u), k = ramp(u, 0.3, 0.62); return { pos: c.pos.clone().add(V(0.3 * k, -0.35 * k, 0.5 * k)), look: c.look.clone().add(V(0.1 * k, 1.0 * k, 0)), fov: lerp(40, 46, k) }; },
      update(t, u) {
        show(F.g, P.root, glove); base(F); F.tuck(1);
        const up = ramp(u, 0.2, 0.36);
        P.root.position.set(0, 0, 0); talk(P, t, { r: V(lerp(0.4, 0.34, up), lerp(0.85, 1.72, up), lerp(0.25, 0.3, up)), l: V(-0.4, 0.95, 0.3) }); P.head.rotation.x -= 0.3 * up; P.hat.rotation.x -= 0.3 * up;
        P.root.updateMatrixWorld(true); glove.position.copy(sky.worldToLocal(P.l.hand.getWorldPosition(V()))); glove.rotation.set(0.5, 0, 0);
        // up in rings, smaller and smaller, and then down like a stone
        const k = span(u, 0, 0.8), a = 1.2 + k * 9, r = 3.2 - 1.2 * k, y = 3.0 + 15 * k * k, z = -5 - 14 * k, d = span(u, 0.84, 1);
        if (d <= 0) fly(F, V(0.4 + r * Math.cos(a), y, z + r * Math.sin(a) * 0.6), 0.42, -a, -0.25, 0.35, 0.12 + 0.3 * Math.sin(t * 5), 0); else fly(F, V(2.0, 18 - 13 * d * d, -19), 0.5, 0.6, 1.35, 0, 0, 0.9);
      },
    },
    fold: {
      ...out, radius: 5, cam: move(V(2.6, HI + 1.6, 9.4), V(0, HI, 0), V(1.0, HI + 0.5, 8.0), V(0, HI, 0), 42),
      update(t, u) { show(F.g, drop); const f = ramp(u, 0.1, 0.34); stoop(t, u, f); smooth.at(t, 0.9, ramp(u, 0.36, 0.5)); rush.at(t, 0.8, 0); cloudsAt(t, [V(-7, HI - 14 + 34 * ((t * 0.32) % 1), -16), V(8, HI - 14 + 34 * ((t * 0.32 + 0.5) % 1), -20)]); },
      notes: [note('Wings shut', V(0.55, HI + 0.9, 0.3), 0.32, 0.6), note('A drop in the air', V(-0.3, HI + 2.7, 0.3), 0.64, 1, { kind: 'good', free: true })],
    },
    speed: {
      ...out, radius: 5, cam: (u) => { const k = ease(u), j = 0.03; return { pos: V(lerp(-2.0, -1.2, k) + j * Math.sin(u * 190), HI + lerp(2.4, 1.6, k) + j * Math.sin(u * 230), lerp(8.6, 7.4, k)), look: V(0, HI, 0), fov: 46 }; },
      update(t, u) { show(F.g, drop); stoop(t, u, 1); F.g.rotation.y = -0.5 + 0.1 * Math.sin(t * 1.4); smooth.at(t, 1.6, 0.6); rush.at(t, lerp(1.0, 2.2, u), 1); cloudsAt(t, [V(-6, HI - 16 + 40 * ((t * 0.9) % 1), -13), V(7, HI - 16 + 40 * ((t * 0.9 + 0.35) % 1), -16), V(-1, HI - 16 + 40 * ((t * 0.9 + 0.7) % 1), -22)]); },
      notes: [note('100 km/h', V(0, HI + 2.6, 0.3), 0.02, 0.2, { free: true }), note('200 km/h', V(0, HI + 2.6, 0.3), 0.2, 0.38, { free: true }), note('Over 300 km/h!', V(0, HI + 2.6, 0.3), 0.38, 1, { kind: 'good', free: true })],
    },
    eye: {
      ...out, radius: 6, cam: move(V(0.4, HI + 0.9, 10.4), V(0.3, HI + 0.1, 0), V(0.9, HI + 0.6, 7.2), V(0.55, HI + 0.3, 0), 42),
      update(t, u) { show(EYE, side); EYE.rotation.z = 0.02 * Math.sin(t * 9); const k = Math.max(ramp(u, 0.46, 0.56) * (1 - ramp(u, 0.64, 0.7)), ramp(u, 0.76, 0.84)); big.lid(k); wind.at(t, 1.2, 1); cloudsAt(t, [V(9 - 30 * ((t * 0.5) % 1), HI + 3, -14), V(9 - 30 * ((t * 0.5 + 0.5) % 1), HI - 3, -18)]); },
      notes: [note('A third eyelid', V(0.4, HI + 1.35, 1.9), 0.52, 1, { kind: 'good' })],
    },
    turn: {
      ...out, radius: 12, cam: move(V(3.2, HI + 5.4, 12.6), V(0, HI, 0), V(2.0, HI + 4.2, 11.0), V(0, HI, 0), 44),
      update(t, u, line, d) {
        // both cross the sky toward us and to the right; the pigeon swerves, the falcon leans and takes the same bend
        show(F.g, PG.g); base(F);
        const at = 0.93, path = (w) => V(1.25 * Math.sin(w * 7.2) * during(w, 0.12, 1.2, 0.2), HI - 0.3 + 0.7 * Math.sin(w * 5.1), 0), head = (w) => (path(w + 0.01).x - path(w - 0.01).x) / 0.02 * 0.055, w = u;
        const hit = u > at, s = (u - at) * d, pg = path(w).add(V(0.4, 0, 2.2)), gap = lerp(5.2, 1.7, ramp(u, 0, at)), fp = path(w - 0.05 * (1 - u)).add(V(0.1, 0.75 + 0.18 * gap, 2.2 - gap));
        PG.g.visible = true; fly(PG, hit ? pg.clone().add(V(0.9 * s, -1.6 * s - 1.5 * s * s, 1.5 * s)) : pg, 0.72, head(w) * 1.1, 0.1 + (hit ? 0.5 : 0), -head(w) * 1.5, 0.15 + 0.62 * Math.sin(t * 12), 0);
        F.tuck(1 - ramp(u, 0.8, 0.92)); fly(F, hit ? fp.clone().add(V(0.4 * s, 1.0 * s, 0.6 * s)) : fp, 0.8, head(w - 0.05) * 1.1, 0.18, -head(w - 0.05) * 2.6, 0.08 + 0.1 * Math.sin(t * 7), hit ? 0.1 : 0.42);
        plume.at(-1); if (hit) { plume.at(s); }
        cloudsAt(t, [V(-10, HI + 1 + 0 * t, -34 + 6 * t), V(10, HI - 4, -40 + 6 * t), V(2, HI + 9, -44 + 6 * t)]);
      },
      notes: [note('It dodges', () => PG.g.position.clone().add(V(0, 0.6, 0)), (l) => l.word('pigeon'), (l) => l.word('falcon') - 0.02), note('It follows', () => F.g.position.clone().add(V(0, 0.6, 0)), (l) => l.word('falcon'), 0.96, { kind: 'good' })],
      hits: () => [[0.93, 'thud']],
    },
    hood: {
      ...out, name: tag, cam: move(V(0.25, 1.65, 3.9), V(-0.12, 1.28, 0), V(-0.05, 1.6, 3.0), V(-0.2, 1.34, 0.1), 40),
      update(t, u) {
        show(F.g, P.root, glove, hood); P.root.position.set(0, 0, 0);
        const on = ramp(u, 0.3, 0.5), back = ramp(u, 0.56, 0.7);
        talk(P, t, { l: FIST, r: V(0.36, 1.0, 0.4), turn: 0 });
        const h = onFist(t, FIST, u < 0.4 ? 0.18 * Math.sin(t * 5) : 0.03 * Math.sin(t * 2)), rest = V(0.32, 1.02, 0.46), over = h.clone().add(V(0.03, 0.12, 0.03)), hand = rest.clone().lerp(over, on).add(V(0, 0.16 * Math.sin(Math.PI * on), 0)).lerp(rest, back);
        reach(P, 'r', hand);
        if (on < 1) { hood.position.copy(hand).add(V(-0.02, -0.11, 0)); hood.rotation.set(0, 0.35, 0); } else cap(h);
      },
      notes: [note('Dark and calm', () => hood.position.clone().add(V(0, 0.18, 0)), 0.72, 1, { kind: 'good' })],
    },
    joke: {
      ...out, name: tag, cam: near,
      update(t, u) {
        show(F.g, P.root, glove, meat); P.root.position.set(0, 0, 0);
        const give = ramp(u, 0.28, 0.44), eat = u > 0.5, back = ramp(u, 0.54, 0.66);
        talk(P, t, { l: FIST, r: V(0.36, 1.0, 0.4) });
        const h = onFist(t, FIST, 0); F.head.rotation.x = 1.05 + 0.35 * during(u, 0.44, 0.54, 0.03) + (eat ? 0.12 * Math.max(0, Math.sin(t * 12)) * (1 - ramp(u, 0.8, 0.9)) : 0);
        const hand = V(0.34, 1.02, 0.46).lerp(h.clone().add(V(0.13, -0.05, 0.16)), give).lerp(V(0.36, 1.16, 0.44), back);
        reach(P, 'r', hand); meat.visible = !eat; meat.position.copy(hand).add(V(-0.06, 0.03, 0.02));
      },
    },
    end: { ...out, name: null, cam: near, update(t) { show(F.g, P.root, glove); P.root.position.set(0, 0, 0); talk(P, t, { l: FIST, r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22) }); onFist(t, FIST, 0.1 * Math.sin(t * 2)); } },
  };
}
