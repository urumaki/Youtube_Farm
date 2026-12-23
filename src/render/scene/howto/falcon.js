// "How does a falcon strike before its prey can escape?" (src/sim/howto.js, episode 'falcon'): a meadow with the falconer, then high in the air
// beside the falcon: the drop, the speed, the eye, the turn; and the hood.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { falcon, falconHead, dove } from './raptor.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, wood, streams, puffs, burst, featherGeo, makeTeller, talk, note } from './kit.js';

const STRIKE = 0.85; // the share of the shot `turn` at which the falcon hits

export function buildFalcon({ M, teller }) {
  const sky = new THREE.Group();
  const trees = Array.from({ length: 110 }, (_, i) => { const a = 6.28 * rand01('falc', 'a', i), r = 24 + 90 * Math.sqrt(rand01('falc', 'r', i)); return [Math.cos(a) * r, Math.sin(a) * r, 6 + 6 * rand01('falc', 'h', i), i % 3 ? 'oak' : 'fir']; }).filter(([x, z]) => !(z > 0 && Math.abs(x) < z * 0.7)).concat(Array.from({ length: 70 }, (_, i) => [-95 + 190 * rand01('falc', 'x2', i), -125 - 270 * rand01('falc', 'z2', i), 6 + 6 * rand01('falc', 'h2', i), i % 3 ? 'oak' : 'fir'])); // the last ones far off, for the chase to fly over
  const land = group(sky); // the ground, which the flights move past
  land.add(wood(M, { trees, r: 11, tufts: 520, key: 'falc', ground: '#6f8f42', clear: (x, z) => Math.hypot(x, z) > 0.7 }));
  const HI = 60; // where the flights are filmed, high over the meadow
  const field = [['#8fae4a', 40, -70, 60, 34], ['#c2a950', -38, -88, 50, 40], ['#5d7f38', 8, -150, 90, 50], ['#b7bb62', -80, -160, 70, 60], ['#7f9f45', 90, -170, 70, 70], ['#c2a950', 30, -225, 60, 34], ['#5d7f38', -50, -240, 70, 40], ['#8fae4a', -8, -285, 60, 36], ['#b7bb62', 60, -310, 70, 50], ['#c2a950', -55, -335, 60, 44], ['#7f9f45', 10, -370, 90, 40]]; // the land from above: strips of field
  field.forEach(([c, x, z, w, d], i) => { const m = mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), std(c, { roughness: 1 }), land, x, 0.1 + 0.16 * (i % 5), z); m.rotation.y = 0.3 * i; m.castShadow = false; });
  const F = falcon(sky), PG = dove(sky), P = makeTeller(M, teller); sky.add(P.root);
  const clouds = Array.from({ length: 5 }, (_, i) => puffs(sky, { at: V(0, 0, 0), n: 9, r: 2.6, size: 1.9, rise: 0.9, speed: 0.02, color: '#ffffff', opacity: 0.42, key: `cloud${i}` }));
  // the air along the drop: smooth round the body, closing behind
  const drop = group(sky, 0, HI, 0), smooth = streams(drop, { lanes: 12, n: 3, len: 0.24, width: 0.05, color: '#ffffff', opacity: 0.85, path: (k, l) => { const s = l % 2 ? 1 : -1, y = -4.6 + 9.2 * k, b = 0.62 * Math.exp(-(((y + 0.15) / 1.35) ** 2)), o = 0.12 + 0.2 * Math.floor(l / 2); return [s * (o * (1 - 0.25 * Math.exp(-(y * y) / 4)) + b), y, 0.55 - 0.1 * (l % 3)]; } });
  const rush = streams(drop, { lanes: 26, n: 3, len: 0.3, width: 0.045, color: '#ffffff', opacity: 0.6, path: (k, l) => [-3.4 + 6.8 * rand01('rush', l), -6 + 12 * k, -1.6 + 3 * rand01('rush', l, 'z')] });
  const side = group(sky, 0, HI, 0), wind = streams(side, { lanes: 18, n: 3, len: 0.22, width: 0.05, color: '#ffffff', opacity: 0.7, path: (k, l) => { const x = 5 - 10 * k, y0 = -2.6 + 5.2 * rand01('eyew', l), n = Math.exp(-(((x - 0.3) / 1.6) ** 2)); return [x, y0 + Math.sign(y0) * 1.0 * n * Math.exp(-Math.abs(y0) * 0.8), 1.9]; } });
  const EYE = group(sky, 0, HI, 0), big = falconHead(EYE, 1.9, 2); big.g.rotation.y = 0.95;
  const HIT = V(0, HI, 0), wake = group(sky), slip = streams(wake, { lanes: 16, n: 2, len: 0.35, width: 0.045, color: '#ffffff', opacity: 0.75, path: (k, l) => { const a = 6.28 * rand01('slip', l), r = 0.5 + 1.5 * rand01('slip', l, 'r'); return [Math.cos(a) * r, Math.sin(a) * r * 0.6 - 1.5 + 6 * k, 2 - 6 * k]; } }); // the air along the falcon in its chase
  let trail = () => V(); const trace = group(sky), bow = streams(trace, { lanes: 2, n: 5, len: 0.2, width: 0.075, color: '#ffffff', opacity: 0.9, path: (k, l) => { const p = trail(k); return [p.x + (l ? 0.55 : -0.55), p.y, p.z]; } }); // the curved way it has just come, one line from each wing
  const curl = (g) => { const p = g.attributes.position, l = g.boundingBox || (g.computeBoundingBox(), g.boundingBox); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.32 * l.max.x * (p.getX(i) / l.max.x) ** 2); g.computeVertexNormals(); return g; }; // a feather is bent
  const down = burst(sky, { at: HIT, n: 22, color: '#8f8c8a', size: 0.1, speed: 2.4, dir: V(-0.1, 0.5, 0.1), spread: 1.4, g: 1.1, life: 1.9, key: 'down', geo: curl(featherGeo(0.6, 0.11, { tip: 0.35 })), loose: true });
  const plume = burst(sky, { at: HIT, n: 40, color: '#e4e0da', size: 0.1, speed: 3.4, dir: V(0.1, 0.6, -0.2), spread: 1.3, g: 1.6, life: 1.7, key: 'plume', geo: curl(featherGeo(0.3, 0.07, { tip: 0.5 })), loose: true });

  // ---- the glove, the hood with its plume, a bit of meat; a perch in the grass
  const leather = std('#7a4a26', { roughness: 0.75 }), hood = group(sky), glove = group(sky);
  mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.113, 0.112, 0.105), std('#8e2f22', { roughness: 0.6 }), hood, 0, 0.004, -0.008); { const o = mesh(new THREE.TorusGeometry(0.03, 0.011, 8, 22), std('#5a1a14', { roughness: 0.7 }), hood, 0, -0.035, 0.088); o.rotation.x = 0.35; const d = mesh(new THREE.CircleGeometry(0.03, 20), std('#160a08', { roughness: 1 }), hood, 0, -0.034, 0.093); d.rotation.x = 0.35; } // the opening for the beak, bound in leather
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.03, 0.056, 0.062), std('#6d2219', { roughness: 0.65 }), hood, s * 0.09, 0.016, 0.03); // the round pieces over the eyes
  for (let i = -1; i <= 1; i++) mesh(featherGeo(0.13, 0.03, { tip: 0.4 }).rotateZ(1.3), M.clothIvory, hood, 0, 0.09, -0.01).rotation.y = i * 0.9; mesh(cylGeo(0.018, 0.022, 0.03, 8), leather, hood, 0, 0.1, 0);
  mesh(new THREE.SphereGeometry(1, 16, 12).scale(0.085, 0.07, 0.09), leather, glove); mesh(cylGeo(0.07, 0.105, 0.2, 14).rotateX(-Math.PI / 2), leather, glove, 0, -0.01, -0.13);
  const meat = mesh(new THREE.SphereGeometry(1, 12, 9).scale(0.02, 0.018, 0.05), std('#a5342a', { roughness: 0.4 }), sky);

  const all = [F.g, PG.g, P.root, drop, side, wake, trace, EYE, hood, glove, meat, ...clouds.map((c) => c.g)];
  const show = (...o) => { all.forEach((x) => { x.visible = o.includes(x); }); plume.at(-1); down.at(-1); land.position.set(0, 0, 0); };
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
  hood.scale.setScalar(0.89);
  const cap = (at) => { hood.position.copy(at).add(V(0, 0.008, 0.002)); hood.rotation.set(0, 0.35, 0); };
  // the way the pigeon goes, and the camera beside it
  const track = (w) => V(Math.sin((w - STRIKE - 0.02) * 13) * (0.8 * during(w, 0.04, 1.2, 0.1) + 0.95 * during(w, 0.42, 1.2, 0.14)), HI - 0.25 + 0.35 * Math.sin(w * 5.1), 2.2), chase = move(V(3.2, HI + 5.2, 12.8), V(0, HI + 0.55, 0), V(2.0, HI + 4.0, 11.4), V(0, HI + 0.6, 0), 44);
  const FIST = V(-0.42, 0.84, 0.42), out = { group: sky, indoor: 0, phase: 0.25, radius: 6 }, near = move(V(0.25, 1.6, 4.5), V(-0.05, 1.25, 0), V(0.1, 1.55, 3.95), V(-0.05, 1.27, 0), 40);
  const tag = () => V(0.05, 2.02, 0), base = (B) => { B.legs.visible = true; B.legs.rotation.x = 0; B.head.rotation.set(0, 0, 0); };
  // head down in the air, seen from the side `ry`; the wings sweep back and close as `fold` goes from 0 to 1
  const stoop = (t, fold, ry) => { base(F); F.tuck(1); fly(F, V(0.05 * Math.sin(t * 3), HI + 0.05 * Math.sin(t * 5), 0), 1.25, ry, Math.PI / 2 - 0.35 * (1 - fold), 0.05 * Math.sin(t * 2.2), 0, 0); F.close(lerp(0.15 + 0.12 * Math.sin(t * 6), -0.12, fold), fold); F.legs.visible = fold < 0.4; /* the feet lie hidden in the feathers under the tail */ };

  const beside = (u) => { const c = chase(u), x = 0.4 * track(Math.min(u, STRIKE + 0.02)).x; return { pos: c.pos.clone().add(V(x, 0, 0)), look: c.look.clone().add(V(x, -0.5, 0)), fov: c.fov }; };
  return {
    ask: { flash: { of: 'turn', at: () => STRIKE, before: 1.75, cam: (u) => { const c = beside(u); return { ...c, pos: c.pos.clone().add(V(0.6, 0.6, 5)), look: c.look.clone().add(V(0, 0.75, 0)) }; } } },
    teller: {
      ...out, name: tag, cam: (u) => { const c = near(u), k = ramp(u, 0.16, 0.5); return { pos: c.pos.clone().add(V(0.3 * k, -0.35 * k, 0.5 * k)), look: c.look.clone().add(V(0.1 * k, 1.0 * k, 0)), fov: lerp(40, 46, k) }; },
      update(t, u, line) {
        show(F.g, P.root, glove); base(F); F.tuck(1);
        const up = ramp(u, 0.2, 0.36);
        P.root.position.set(0, 0, 0); talk(P, t, { r: V(lerp(0.4, 0.34, up), lerp(0.85, 1.72, up), lerp(0.25, 0.3, up)), l: V(-0.4, 0.95, 0.3) }); P.head.rotation.x -= 0.3 * up; P.hat.rotation.x -= 0.3 * up;
        P.root.updateMatrixWorld(true); glove.position.copy(sky.worldToLocal(P.l.hand.getWorldPosition(V()))); glove.rotation.set(0.5, 0, 0);
        // up in rings, smaller and smaller, and then down like a stone
        const k = span(u, 0, line.word('lose') + 0.03), a = 1.2 + k * 9, r = 2.4 - 1.2 * k, y = 3.2 + 15 * k * k, z = -6 - 14 * k, d = span(u, line.word('falls') - 0.05, 1);
        F.g.visible = k < 1 || d > 0; if (d <= 0) fly(F, V(0.1 + r * Math.cos(a), y, z + r * Math.sin(a) * 0.6), 0.42 * (1 - 0.85 * ramp(k, 0.55, 1)), -a, -0.25, 0.35, 0.12 + 0.3 * Math.sin(t * 5), 0); else fly(F, V(1.6, 19 - 15 * d * d, -19), 0.5, 0.6, 1.45, 0, 0, 0.9);
      },
    },
    fold: {
      ...out, radius: 5, cam: move(V(2.6, HI + 1.1, 9.4), V(0, HI - 0.6, 0), V(1.0, HI, 8.0), V(0, HI - 0.6, 0), 42),
      update(t, u) { show(F.g, drop); const f = ramp(u, 0.06, 0.26); land.position.y = -90 + 30 * u; stoop(t, f, 2.45); smooth.at(t, 0.9, ramp(u, 0.36, 0.5)); rush.at(t, 0.8, 0); cloudsAt(t, [V(-7, HI - 14 + 34 * ((t * 0.32) % 1), -16), V(8, HI - 14 + 34 * ((t * 0.32 + 0.5) % 1), -20)]); },
      notes: [note('Wings folded', V(0.35, HI + 0.35, 0.5), 0.27, 0.6), note('A drop in the air', V(0, HI + 3.3, 0.3), 0.64, 1, { kind: 'good', free: true })],
    },
    speed: {
      ...out, radius: 5, cam: (u) => { const k = ease(u), j = 0.03; return { pos: V(lerp(-2.4, -1.6, k) + j * Math.sin(u * 190), HI + lerp(6.6, 5.8, k) + j * Math.sin(u * 230), lerp(6.6, 5.6, k)), look: V(0, HI - 0.6, 0), fov: 50 }; }, // from above: the land comes up to meet it
      update(t, u) { show(F.g, drop); land.position.set(4, -260 * (1 - u) ** 1.5 + 8, 30); stoop(t, 1, -1.75 + 0.1 * Math.sin(t * 1.4)); smooth.at(t, 1.6, 0.6); rush.at(t, lerp(1.0, 2.2, u), 1); cloudsAt(t, [V(-6, HI - 16 + 40 * ((t * 0.9) % 1), -13), V(7, HI - 16 + 40 * ((t * 0.9 + 0.35) % 1), -16), V(-1, HI - 16 + 40 * ((t * 0.9 + 0.7) % 1), -22)]); },
      notes: [note('100 km/h', V(0, HI + 2.6, 0.3), 0.02, 0.2, { free: true }), note('200 km/h', V(0, HI + 2.6, 0.3), 0.2, 0.38, { free: true }), note('Over 300 km/h!', V(0, HI + 2.6, 0.3), 0.38, 1, { kind: 'good', free: true })],
    },
    eye: {
      ...out, radius: 6, cam: move(V(0.6, HI + 0.9, 11.4), V(0.55, HI + 0.1, 0), V(0.9, HI + 0.6, 9.6), V(0.65, HI + 0.15, 0), 42),
      update(t, u) { show(EYE, side); EYE.rotation.z = 0.02 * Math.sin(t * 9); const k = Math.max(ramp(u, 0.46, 0.56) * (1 - ramp(u, 0.64, 0.7)), ramp(u, 0.76, 0.84)); big.lid(k); wind.at(t, 1.2, 1); cloudsAt(t, [V(9 - 30 * ((t * 0.5) % 1), HI + 3, -14), V(9 - 30 * ((t * 0.5 + 0.5) % 1), HI - 3, -18)]); },
      notes: [note('A third eyelid', V(0.55, HI + 0.62, 1.9), 0.52, 1, { kind: 'good' })],
    },
    turn: {
      ...out, radius: 12, cam: beside, // it swings a little with the pigeon, which breaks across the picture
      update(t, u, line, d) {
        // both fly toward us; the falcon comes down on the pigeon from far behind, takes the same bends, and its feet strike the pigeon's back
        show(F.g, PG.g, wake, trace); base(F); base(PG); PG.tuck(1);
        const path = track, bend = (w) => ((path(w + 0.01).x - path(w - 0.01).x) / 0.02) * 0.05;
        const last = span(u, STRIKE - 0.17, STRIKE) ** 1.6, level = 1 - ramp(u, STRIKE - 0.15, STRIKE - 0.07), swerve = (w) => (1.9 * Math.sin(0.5 + 4 * w + 12 * w * w) - 0.5) * (1 - ramp(w, 0.42, 0.66)); /* wide bends, each sharper than the one before */ const from = (w) => V(swerve(w), lerp(1.9, 1.35, ramp(w, 0, 0.7)), lerp(-10, -3.6, w / STRIKE)).lerp(V(0, 1.08, -0.3), span(w, STRIKE - 0.17, STRIKE) ** 1.6);
        const s = (u - STRIKE) * d * 0.6, hit = s > 0, k = Math.min(u, STRIKE), way = (w) => path(lerp(w - 0.03, w, span(w, STRIKE - 0.17, STRIKE) ** 1.6)).add(from(w)), fp = way(k), turn = level * Math.max(-0.85, Math.min(0.85, (way(k + 0.006).x - way(k - 0.006).x) / 0.012 * 0.035));
        trail = (q) => way(k - 0.02 - 0.2 * q).add(V(0, 0.4 * q, -13 * q)); bow.at(t, 0.8, hit ? 0 : 1 - ramp(u, 0.6, STRIKE - 0.1));
        land.position.z = 230 - 300 * u;
        if (!hit) fly(PG, path(u), 0.72, level * bend(u) * 0.9, 0.05, -level * bend(u) * 1.7, lerp(0.15 + 0.62 * Math.sin(t * 13), -0.4, ramp(u, STRIKE - 0.1, STRIKE - 0.05)), 0); // its wings are down when the feet arrive
        else { fly(PG, path(STRIKE).add(V(0.5 * s, -0.8 * s - 2.6 * s * s, 0.6 * s)), 0.72, 1.5 * s, 0.05 + 2.8 * s, 3.4 * s, lerp(-0.4, 0.95 + 0.12 * Math.sin(t * 9), ramp(s, 0, 0.3)), 0.3 * ramp(s, 0, 0.3)); PG.head.rotation.x = 0.7 * ramp(s, 0, 0.25); } // it tumbles, its wings limp
        const grab = ramp(u, STRIKE - 0.13, STRIKE - 0.05); F.tuck(1 - grab); F.legs.rotation.x = -0.55 * grab;
        fly(F, hit ? fp.clone().add(V(0.9 * s, 0.5 * s + 1.5 * s * s, 3.4 * s)) : fp, 0.8, turn, lerp(lerp(0.85, 0.5, ramp(u, 0, 0.7)), -0.12, grab) - 0.35 * ramp(Math.max(0, s), 0, 0.4), -turn * 1.9 * (1 - ramp(Math.max(0, s), 0, 0.4)), 0, 0); // it sweeps on over us with strong beats
        F.close(lerp(0.1, hit ? lerp(0.95, 0.25, ramp(s, 0.05, 0.35)) : 0.95, grab) + 0.05 * Math.sin(t * 9) - (hit ? 0.65 * Math.sin(s * 13) * ramp(s, 0.05, 0.3) : 0), 0.42 * (1 - grab));
        wake.position.copy(F.g.position); wake.rotation.z = -turn * 0.5; slip.at(t, 1.7, hit ? 0 : 1 - last);
        HIT.copy(path(STRIKE)).add(V(0, 0.3, -0.1)); plume.at(hit ? s : -1); down.at(hit ? s : -1);
        cloudsAt(t, [V(-10, HI + 6, -34 - 3 * t), V(10, HI + 4, -40 - 3 * t), V(2, HI + 12, -44 - 3 * t)]);
      },
      notes: [note('Hard turns', () => F.g.position.clone().add(V(0.4, 0.5, 0)), (l) => l.word('sharper') - 0.02, (l) => l.word('pigeon') - 0.03), note('It dodges', () => PG.g.position.clone().add(V(0, 0.6, 0)), (l) => l.word('pigeon'), (l) => l.word('falcon') - 0.02), note('It follows', () => F.g.position.clone().add(V(0, 0.6, 0)), (l) => l.word('falcon'), STRIKE, { kind: 'good' })],
      hits: () => [[STRIKE, 'thud']],
    },
    hood: {
      ...out, name: tag, cam: move(V(0.25, 1.65, 3.9), V(-0.12, 1.28, 0), V(-0.05, 1.6, 3.0), V(-0.2, 1.34, 0.1), 40),
      update(t, u) {
        show(F.g, P.root, glove, hood); P.root.position.set(0, 0, 0);
        const on = ramp(u, 0.3, 0.5), back = ramp(u, 0.56, 0.7);
        talk(P, t, { l: FIST, r: V(0.36, 1.0, 0.4), turn: 0 });
        const h = onFist(t, FIST, u < 0.4 ? 0.18 * Math.sin(t * 5) : 0.03 * Math.sin(t * 2)), rest = V(0.32, 1.02, 0.46), over = h.clone().add(V(0.03, 0.12, 0.03)), above = h.clone().add(V(0.09, 0.36, 0.14)), hand = rest.clone().lerp(above, ramp(on, 0, 0.6)).add(V(0.05, 0, 0.12 * Math.sin(Math.PI * span(on, 0, 0.6)))).lerp(over, ramp(on, 0.6, 1)).lerp(rest, back); // it comes down over the head from above
        reach(P, 'r', hand);
        if (on < 1) { hood.position.copy(hand).add(V(-0.03, -0.112, -0.028)); hood.rotation.set(0, 0.35, 0); } else cap(h);
      },
      notes: [note('Dark and calm', () => hood.position.clone().add(V(0, 0.18, 0)), 0.72, 1, { kind: 'good' })],
    },
    joke: {
      ...out, name: tag, cam: near,
      update(t, u, line) {
        show(F.g, P.root, glove, meat, hood); hood.position.set(0.3, 0.78, 0.27); hood.rotation.set(0.3, 0.5, 0); /* the hood hangs at the belt again */ P.root.position.set(0, 0, 0);
        const L = line.word('back') + 0.04, T = 0.5, give = ramp(u, L + 0.08, T - 0.05), back = ramp(u, T + 0.05, T + 0.17);
        talk(P, t, { l: FIST, r: V(0.36, 1.0, 0.4) });
        onFist(t, FIST, 0); const bill = () => { F.g.updateMatrixWorld(true); return sky.worldToLocal(F.head.localToWorld(V(0, -0.11, 0.5))); }, beak = bill(), sit = F.g.position.clone();
        if (u < L) { // it comes in low over the meadow, swings up to the glove with its feet out and the wings wide
          const k = u / L, e = 1 - (1 - k) ** 1.7, flare = ramp(k, 0.5, 0.95), rx = lerp(0.1, -1.05, flare);
          F.tuck(1 - ramp(k, 0.35, 0.8)); fly(F, V(-1.5, 2.35, -5.5).lerp(sit, e).setX(lerp(-1.5, sit.x, e ** 6)).add(V(0, -0.55 * Math.sin(Math.PI * e), 0)) /* clear of the shoulder */, 0.27, 0.35, rx, 0, lerp(0.2 + 0.55 * Math.sin(t * 15), 0.7 + 0.35 * Math.sin(t * 17), flare), 0); F.head.rotation.x = -rx; F.legs.rotation.x = -rx * flare - 0.4 * during(k, 0.6, 1, 0.2);
        } else { const shut = ramp(u, L, L + 0.09); F.pose(lerp(0.7, -0.35, shut), shut); }
        const dip = during(u, T - 0.08, T + 0.03, 0.04), gulp = during(u, T + 0.04, T + 0.18, 0.05); F.head.rotation.x += 0.42 * dip - 0.5 * gulp; /* it takes the strip, tips its head back and it is gone */
        const hand = V(0.34, 1.02, 0.46).lerp(beak.clone().add(V(0.115, -0.06, 0.03)), give).lerp(V(0.36, 1.16, 0.44), back), gone = ramp(u, T + 0.04, T + 0.11);
        reach(P, 'r', hand); meat.visible = gone < 0.98; meat.position.copy(u > T ? bill() : hand.clone().add(V(-0.07, 0.018, 0))); meat.rotation.set(0, Math.PI / 2, u > T ? 0 : 0.2); /* across the beak */ meat.scale.setScalar(1 - gone);
      },
    },
    end: { ...out, name: null, cam: (u) => { const c = near(u); return { ...c, look: c.look.clone().add(V(0, -0.35, 0)) }; }, // the pair above the card
      update(t) { show(F.g, P.root, glove); P.root.position.set(0, 0, 0); talk(P, t, { l: FIST, r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22) }); onFist(t, FIST, 0.1 * Math.sin(t * 2)); } },
  };
}
