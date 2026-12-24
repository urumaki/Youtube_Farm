// "Why does this helmet have a pig's face?" (src/sim/howto.js, episode 'pigface'): the same spear against a flat helmet and against the long
// nose, the holes on one side only, the face that opens and comes off, the hound it was named after, and the pig.
import * as THREE from 'three';
import { cylGeo } from '../kit.js';
import { hound, pig } from '../beasts.js';
import { V, lerp, clamp01, ease, ramp, during, mesh, group, std, move, tableSet, tellerSet, burst, puffs, talk, note } from './kit.js';
import { bascinet, knight, field, act, sit } from './arms.js';

export function buildPigface({ M, teller }) {
  const T = tableSet(M, { power: 130 }), iron = new THREE.MeshStandardMaterial({ color: '#8b9299', roughness: 0.3, metalness: 0.85, envMapIntensity: 1.5 });
  const set = (name, visor) => { const s = T.set(name), g = group(s, -1.1, 3.0, 0), h = bascinet(M, g, { visor }), sp = group(s), fx = burst(s, { at: V(), n: 34, speed: 6, spread: 1.3, size: 0.08, key: name, life: 0.45 }); g.scale.setScalar(1.25); h.traverse((o) => { if (o.material?.metalness > 0.8) o.material.roughness = 0.44; }); const l = new THREE.PointLight('#ffe6c4', 26, 0, 2); l.position.set(-1, 6.5, 6.5); s.add(l);
    mesh(new THREE.ConeGeometry(0.3, 1.5, 4).rotateZ(Math.PI / 2).translate(0.75, 0, 0), iron, sp); mesh(cylGeo(0.24, 0.2, 0.7, 18).rotateZ(Math.PI / 2).translate(1.8, 0, 0), iron, sp); mesh(cylGeo(0.19, 0.19, 12, 18).rotateZ(Math.PI / 2).translate(8, 0, 0), M.wood, sp); return { s, g, h, sp, fx }; };
  const A = set('flat', 'flat'), B = set('slope', 'pig'), C = set('holes', 'pig'); C.sp.visible = false; C.g.position.set(0, 3.0, 0);
  const breath = puffs(C.s, { n: 16, r: 0.16, size: 0.34, rise: 0.8, color: '#eef3f6', opacity: 0.45, speed: 0.6, key: 'pfb' });
  const bangs = Array.from({ length: 3 }, (_, i) => mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 36), new THREE.MeshBasicMaterial({ color: '#ff6a4a', transparent: true, depthTest: false }), C.s)); bangs.forEach((m) => { m.castShadow = false; m.renderOrder = 4; });
  // the side of the nose toward us, seen from above: where the point is at its share a
  const Y = -0.2, prof = Array.from({ length: 41 }, (_, i) => { const p = B.h.face(-0.02 - (1.1 * i) / 40, Y); return { x: p.z * 1.25 - 1.1, z: -p.x * 1.25 }; }), sideAt = (x) => { if (x >= prof[0].x) return prof[0].z; for (let i = 1; i < prof.length; i++) if (x >= prof[i].x) return lerp(prof[i].z, prof[i - 1].z, (x - prof[i].x) / (prof[i - 1].x - prof[i].x || 1)); return prof.at(-1).z; };
  // ---- the knight's room: the helmet on the table, then on his head
  const S = tellerSet(M, teller), onTable = bascinet(M, S.g, { neck: false }), worn = bascinet(M, S.P.body); onTable.scale.setScalar(0.17); worn.scale.setScalar(0.19); worn.position.set(0, 1.06, 0.0);
  const laid = [-1, 1].map((q) => { const g = group(S.g, q * 0.34, S.top + 0.02, 0.8); g.rotation.y = 0.5 * q; mesh(cylGeo(0.014, 0.014, 0.1, 12).rotateZ(Math.PI / 2), M.gold, g); mesh(new THREE.SphereGeometry(0.022, 12, 10), M.gold, g, 0.05, 0.004, 0); return g; });
  const face = (k) => { laid.forEach((g) => { g.visible = false; }); onTable.visible = !k; worn.visible = k; S.P.hat.visible = !k; onTable.position.set(-0.4, 1.17, 0.68); onTable.rotation.set(0, 0.75, 0); worn.visorG.position.set(0, 0.42, 0); worn.visorG.visible = true; worn.lift(0); worn.pins.forEach((p) => { p.position.x = 0; p.visible = true; }); };
  // ---- the meadow: the hound, the pig
  const F = field(M, { key: 'pf', castleAt: [5, -20], clear: (x, z) => Math.hypot(x, z) > 1.7 }), dog = hound({ coat: '#8a5a32' }), P = pig(), K = knight(M, '#2f4f9a'), post = group(F, 0.52, 0, 0), onPost = bascinet(M, post); dog.g.scale.setScalar(1.45); P.g.scale.setScalar(1.15); F.add(dog.g, P.g, K.root);
  mesh(cylGeo(0.34, 0.38, 0.62, 20), M.woodDark, post, 0, 0.31, 0); onPost.scale.setScalar(0.2); onPost.position.set(0, 1.06, 0);
  const steps = (b, ph, a) => b.legs?.forEach?.((l, i) => { (l.hip || l.g || l).rotation.x = a * Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)); });
  const out = { group: F, indoor: 0, phase: 0.3, radius: 5 }, meadow = (n) => { dog.g.visible = post.visible = n === 'dog'; P.g.visible = K.root.visible = n === 'pig'; };
  const strike = (X, u, h, d) => { const s = (u - h) * d; return { s, x: s < -0.35 ? 1.5 + 0.9 * ramp(s, -1.3, -0.4) : 2.4 * (1 - clamp01(1 + s / 0.35) ** 1.8) }; };
  const VIEW = move(V(1.4, 7.0, 14), V(0.75, 2.9, 0), V(1.3, 7.4, 12.6), V(0.75, 2.75, 0));
  return {
    ask: { flash: { of: 'slope', at: (l) => l.word('slides'), before: 1.0, tilt: 1.0 } },
    teller: S.shot({ update(t, u, line) { face(false); const k = during(u, line.word('my') - 0.06, 1.2, 0.05), p = during(u, 0.02, line.word('my') - 0.04, 0.05); onTable.rotation.y = 0.75 - 0.5 * ramp(u, 0.1, 0.5); talk(S.P, t, { r: V(lerp(0.36, 0.09, k), lerp(1.0, 1.62, k), lerp(0.42, 0.3, k)), l: V(-0.42, lerp(1.0, 1.38, p), lerp(0.42, 0.62, p)) }); } }),
    flat: { group: T.g, radius: 9, cam: VIEW,
      update(t, u, line, d) { T.show('flat', t); const h = line.word('straight', 0), { s, x } = strike(A, u, h, d), N = A.h.face(-0.0, Y).z * 1.25 - 1.1, k = s > 0 ? Math.exp(-s * 1.7) : 0; A.g.rotation.set(0, Math.PI / 2, 0.16 * k * Math.min(1, s * 12)); A.g.position.x = -1.1 - 0.35 * k * Math.min(1, s * 14); A.h.dent(V(0, Y, 1.15), 0.3 * clamp01(s / 0.05), 0.35); const back = 0.9 * ramp(s, 1.2, 2.2); A.sp.position.set(N - 0.33 + x + (A.g.position.x + 1.1) * (s < 1.2 ? 1 : 0) + back, 3 + Y * 1.25, 0); A.sp.rotation.set(0, 0, 0); if (s > 0 && s < 0.5) A.fx.at(s); else A.fx.at(-1); },
      notes: [note('Straight in', () => V(0.45, 3.4, 0.2), (l) => l.word('straight') + 0.06, 1, { kind: 'bad' })], hits: (l) => [[l.word('straight'), 'clang']] },
    slope: { group: T.g, radius: 9, cam: VIEW,
      update(t, u, line, d) { T.show('slope', t); const h = line.word('slides') - 0.02, s = (u - h) * d, tip = prof[0].x + 0.02, x = s < -0.35 ? tip + 1.1 + 0.9 * ramp(s, -1.3, -0.4) : s < 0 ? tip + 2.0 * (1 - clamp01(1 + s / 0.35) ** 1.8) : tip - 3.1 * ease(s / 0.85) - 2.6 * Math.max(0, s - 0.5), z = s < 0 ? 0.03 : sideAt(x) + 0.12 + 1.5 * clamp01((s - 0.12) / 0.5), on = clamp01(s / 0.35); B.sp.position.set(x, 3 + Y * 1.25 - 5.5 * Math.max(0, s - 0.4) ** 2, z); B.sp.rotation.set(0, -0.34 * on, -0.12 * Math.max(0, s - 0.4)); B.sp.visible = s < 1.6; B.g.rotation.set(0, Math.PI / 2 + 0.16 * (s > 0 ? Math.exp(-s * 1.6) * Math.min(1, s * 8) : 0), 0); if (s > 0 && s < 0.45) B.fx.at(s); else B.fx.at(-1); },
      notes: [note('It slides off', () => V(1.0, 3.7, 1.2), (l) => l.word('slides') + 0.03, 1, { kind: 'good' })], hits: (l) => [[l.word('slides'), 'clang'], [Math.min(0.96, l.word('slides') + 0.06), 'chisel']] },
    holes: { group: T.g, radius: 9, cam: move(V(0, 4.0, 13), V(0, 3.0, 0), V(0, 3.9, 10.5), V(0, 2.95, 0)),
      update(t, u, line, d) { T.show('holes', t); const l0 = line.word('left'), k = ramp(u, line.word('right') + 0.05, l0 + 0.02), s = (u - line.word('enemy')) * d; C.g.rotation.y = lerp(lerp(0.2, 0.75, ramp(u, 0, 0.2)), -0.8, k); { const p = C.s.worldToLocal(C.h.localToWorld(C.h.face(-0.42, -0.35))); breath.g.position.copy(p).add(V(0.12, 0, 0.22)); } breath.at(t, during(u, 0.12, line.word('right') + 0.06, 0.06)); bangs.forEach((m, i) => { const q = s - 0.22 * i; m.visible = q > 0; const p = C.h.localToWorld(C.h.face(0.62, 0.05 - 0.35 * i)); C.s.worldToLocal(p); m.position.copy(p).add(V(0, 0, 0.12)); m.scale.setScalar(0.4 + 0.5 * Math.min(1, q * 3)); m.material.opacity = Math.max(0.35, 1 - q); }); },
      notes: [note('To breathe', () => C.s.worldToLocal(C.h.localToWorld(C.h.face(-0.4, 0.1))), (l) => l.word('breathe') - 0.03, (l) => l.word('right'), { kind: 'good' }), note('No holes here', () => C.s.worldToLocal(C.h.localToWorld(C.h.face(0.5, 0.35))), (l) => l.word('left'), 1, { kind: 'bad' })],
      hits: (l, d) => [0, 0.22, 0.44].map((x) => [Math.min(0.97, l.word('enemy') + x / d), 'clang']) },
    lift: S.shot({ name: null, cam: move(V(0.4, 1.55, 3.3), V(0, 1.4, 0), V(0.25, 1.5, 2.7), V(0, 1.38, 0)),
      update(t, u, line) { face(true); const o = ramp(u, line.word('lifts') - 0.05, line.word('lifts') + 0.07), p = ramp(u, line.word('pins') - 0.12, line.word('pins')), f = ramp(u, line.word('face') - 0.05, line.word('face') + 0.1), sh = 1 - ramp(u, line.word('pull') - 0.12, line.word('pull') - 0.03), L = o * Math.max(sh, 0); worn.lift(L); worn.pins.forEach((q, i) => { q.position.x = (i ? 1 : -1) * 1.1 * p; q.visible = p < 0.98; laid[i].visible = p >= 0.98; }); worn.visorG.position.set(0, 0.42 - 1.75 * f, 2.3 * f);
        const up = during(u, line.word('lifts') - 0.12, line.word('pull') - 0.03, 0.05), pin = during(u, line.word('pull') - 0.05, line.word('face') - 0.04, 0.05), hold = ramp(u, line.word('face') - 0.1, line.word('face') - 0.02); S.P.root.updateWorldMatrix(true, true); const edge = S.P.root.worldToLocal(worn.visorG.localToWorld(worn.face(0.72, -0.62).add(V(0.1, -0.42, 0.1)))); const R = V(0.36, 1.0, 0.42).lerp(edge, up).lerp(V(0.4, 1.74, 0.02), pin).lerp(V(0.25, lerp(1.62, 1.3, f), lerp(0.2, 0.55, f)), hold); talk(S.P, t, { r: R, l: V(-0.36, 1.0, 0.42).lerp(V(-0.4, 1.74, 0.02), pin).lerp(V(-0.25, lerp(1.62, 1.3, f), lerp(0.2, 0.55, f)), hold), on: 0 }); S.P.head.rotation.x = 0; },
      hits: (l) => [[l.word('lifts'), 'clang'], [l.word('pins'), 'coins'], [l.word('face') + 0.05, 'clang']] }),
    dog: { ...out, cam: move(V(-0.1, 1.55, 5.6), V(0, 0.95, 0), V(-0.05, 1.45, 4.8), V(0.02, 0.92, 0)),
      update(t, u, line, d) { meadow('dog'); dog.g.position.set(-0.62, 0, 0); const k = ramp(u, line.word('hood') - 0.15, line.word('hood')); dog.g.rotation.y = 0.75 + 0.35 * k; dog.head.rotation.x = 0.06 * Math.sin(t * 2.3) - 0.05; dog.head.rotation.y = 0.12 * Math.sin(t * 1.3); if (dog.tail) dog.tail.rotation.y = 0.5 * Math.sin(t * 11); onPost.rotation.y = 0.85 + 0.12 * Math.sin(t * 0.9); },
      notes: [note('The hound\'s hood', () => V(0.6, 1.5, 0.1), (l) => l.word('hood') - 0.12, 1, { kind: 'good' })] },
    joke: { ...out, cam: move(V(0.4, 1.5, 5.6), V(0.08, 0.8, 0), V(0.35, 1.35, 4.9), V(0.1, 0.78, 0)),
      update(t, u, line, d) { meadow('pig'); const w = clamp01(u / 0.42), x = lerp(-2.1, -0.72, ease(w)), rub = ramp(u, 0.44, 0.5) * Math.sin(t * 7); P.g.position.set(x, 0, 0.0); P.g.rotation.y = Math.PI / 2; steps(P, w * 22, 0.4 * (w < 1 ? 1 : 0)); P.head.rotation.x = -0.32 * ramp(u, 0.3, 0.46) + 0.05 * rub; P.head.rotation.z = 0.12 * rub; act(K, t, { at: [0.78, 0, 0], yaw: -Math.PI / 2 + 0.15, dip: 0.42, lean: 0.2, r: V(0.3, 0.72 + 0.04 * rub, 0.42), l: V(-0.26, 0.66, 0.36), look: 0.1, turn: 0.05 * rub }); sit(K, 1); },
      hits: () => [[0.46, 'thud']] },
    end: S.end(() => face(false)),
  };
}
