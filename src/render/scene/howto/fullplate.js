// "What could stop a man in full armour?" (src/sim/howto.js, episode 'fullplate'): the sword that slides off a round shoulder, the hammer that
// bends a helmet, the three gaps, the sword held by its blade, the wrestlers.
import * as THREE from 'three';
import { V, lerp, clamp01, ease, ramp, during, mesh, group, std, move, bigFist, tableSet, tellerSet, burst, talk, note } from './kit.js';
import { steel, sword, dagger, polearm, lay, wield, poses, bascinet, knight, theirs, ours, field, act } from './arms.js';

export function buildFullplate({ M, teller }) {
  const F = field(M, { key: 'fp', clear: (x, z) => Math.hypot(x, z) > 1.6 }), K = knight(M, '#2f4f9a'), A = ours(M), B = theirs(M);
  F.add(K.root, A.root, B.root);
  const sw = sword(M, A.root, { l: 0.86 }), kn = dagger(M, A.root), grip = mesh(new THREE.SphereGeometry(0.062, 16, 12).scale(1, 1, 0.85), M.skin, sw, 0, 0, 0.44), spark = burst(F, { at: V(), n: 26, speed: 3, spread: 1.2, size: 0.035, key: 'fps', life: 0.4 }), at0 = V(); kn.scale.setScalar(1.5);
  const sparkAt = (p, s) => { if (s > 0 && s < 0.5) at0.copy(p); spark.at(s); };
  const rest = () => { K.root.visible = A.root.visible = B.root.visible = false; sw.visible = kn.visible = grip.visible = false; sw.userData.held = kn.userData.held = null; spark.at(-1); K.helm.lift(0); K.head.visible = false; rings.forEach((r) => { r.visible = false; }); };
  const rings = Array.from({ length: 3 }, () => { const m = mesh(new THREE.TorusGeometry(0.13, 0.016, 10, 40), new THREE.MeshBasicMaterial({ color: '#ffd23c', depthTest: false, transparent: true }), F); m.renderOrder = 5; m.castShadow = false; return m; });
  const out = { group: F, indoor: 0, phase: 0.3, radius: 6 };
  const cut = poses([ // over the shoulder, on the steel, off it to the outside, down
    [0, { at: V(-0.24, 1.42, 0.05), dir: V(0, 0.9, -0.45) }], [0.38, { at: V(-0.24, 1.5, 0.0), dir: V(0, 0.8, -0.75) }], [0.52, { at: V(-0.26, 1.46, 0.42), dir: V(0, 0.1, 1) }, 2], [0.72, { at: V(-0.56, 1.38, 0.32), dir: V(-0.12, -0.02, 1) }], [0.88, { at: V(-0.56, 0.95, 0.3), dir: V(-0.35, -0.85, 0.38) }, 2], [1, { at: V(-0.5, 0.95, 0.3), dir: V(-0.35, -0.84, 0.36) }]]);
  // ---- the helmet as large as a barrel
  const T = tableSet(M, { power: 120 }), hm = T.set('hammer'), big = group(hm, 0, 2.9, 0), H = bascinet(M, big, { visor: 'round' }), W = polearm(M, hm, { L: 9, kind: 'hammer', k: 7.5 }); big.scale.setScalar(1.35); bigFist(M, '#7c2320', W, V(0, 0, 6.7), V(0.35, -0.55, -0.75)); // (somebody swings it)
  big.traverse((o) => { if (o.material?.metalness > 0.8) o.material.roughness = 0.45; }); { const l = new THREE.PointLight('#ffe6c4', 22, 0, 2); l.position.set(-3, 5.5, 6); hm.add(l); }
  const gong = Array.from({ length: 4 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.03, 8, 60), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, depthWrite: false }), hm, 0, 3.2, 0.2); m.castShadow = false; return m; }), hs = burst(hm, { at: V(0.1, 5.3, 0.6), n: 34, speed: 6, spread: 1.4, size: 0.09, key: 'fph', life: 0.5 });
  const DENT = V(0.08, 1.75, 0.0);
  // ---- the smithy
  const S = tellerSet(M, teller), onTable = bascinet(M, S.g, { neck: false }); onTable.scale.setScalar(0.17);
  const shown = () => { onTable.position.set(-0.42, 1.17, 0.68); onTable.rotation.set(0, 0.55, 0); };
  return {
    ask: { flash: { of: 'hammer', at: (l) => l.word('bends'), before: 1.1, tilt: 0.9 } },
    teller: S.shot({ update(t, u, line) { shown(); const h = during(u, line.word('do') - 0.04, 1.2, 0.05); talk(S.P, t, { r: V(lerp(0.36, 0.25, h), lerp(1.0, 1.56, h), lerp(0.42, 0.3, h)), l: V(-0.42, 1.36, 0.6), lean: 0.2 * h }); } }),
    slide: { ...out, cam: move(V(0.3, 1.75, 5.2), V(-0.05, 1.15, 0), V(0.45, 1.75, 4.3), V(0.02, 1.2, 0)),
      update(t, u, line, d) { rest(); sw.visible = true; const n = 2, a = line.word('first'), q = u < line.word('no') ? clamp01((u - 0.02) / (line.word('no') + 0.08 - 0.02)) : clamp01((u - line.word('every')) / (0.98 - line.word('every'))), i = u < line.word('no') + 0.08 ? 0 : 1, k = i ? clamp01((u - line.word('no') - 0.08) / (0.97 - line.word('no') - 0.08)) : clamp01(u / (line.word('no') + 0.08)), P = cut(k);
        wield(A, t, sw, { at: P.at, dir: P.dir, kl: 0, yaw: Math.PI / 2, lean: 0.12 * ramp(k, 0.38, 0.52), l: null, r: V(0.3, 1.1, 0.25) }); A.root.position.set(-0.62, 0, 0);
        const s = (k - 0.52) * d * (i ? 0.97 - line.word('no') - 0.08 : line.word('no') + 0.08); act(K, t, { at: [0.55, 0, 0], yaw: -Math.PI / 2 + 0.25, r: V(0.2, 1.0, 0.33), l: V(-0.2, 1.0, 0.33), roll: 0.03 * Math.exp(-Math.max(0, s) * 5) * (s > 0 ? 1 : 0) }); sparkAt(V(0.5, 1.5, 0.3), s); },
      notes: [note('It slides off', () => V(0.55, 1.36, 0.4), (l) => l.word('nothing'), 1, { kind: 'bad', down: true })],
      hits: (l) => { const e = l.word('no') + 0.08; return [[0.52 * e, 'clang'], [e + 0.52 * (0.97 - e), 'clang']]; } },
    hammer: { group: T.g, radius: 9, cam: move(V(1.6, 4.2, 13.5), V(0.1, 3.7, 0), V(1.0, 4.3, 11.2), V(0.1, 3.5, 0)),
      update(t, u, line, d) { T.show('hammer', t); const h = line.word('bends'), s = (u - h) * d, up = ramp(u, 0.35 * h, h - 0.6 / d), dn = clamp01(1 + s / 0.28) ** 2, off = ramp(s, 0.5, 1.2), hit = s > 0, shake = hit ? Math.exp(-s * 2.2) * Math.sin(s * 42) : 0;
        const a = hit ? 0.13 * off : lerp(lerp(0.05, 0.2, up), 0, dn), G = V(9.2, 6.55 - 0.85 * clamp01(s / 0.06) * (hit ? 1 - off : 0), 0.3), dir = V(-Math.cos(a), Math.sin(a), 0); W.position.copy(G); lay(W, G, dir, V(Math.sin(a), Math.cos(a), 0)); H.dent(DENT, 0.8 * clamp01(s / 0.06) * (hit ? 1 : 0), 0.62); big.rotation.set(0, -0.35 + 0.02 * shake, 0.09 * shake); big.position.y = 2.9 - 0.12 * (hit ? Math.exp(-s * 6) : 0); hs.at(s);
        const b = (u - line.word('rings')) * d; gong.forEach((m, i) => { const q = b * 1.1 - i * 0.28; m.visible = q > 0 && q < 1; m.scale.setScalar(1.7 + 2.4 * Math.max(0, q)); m.material.opacity = 0.75 * (1 - q); }); big.rotation.z += b > 0 ? 0.03 * Math.sin(b * 38) * Math.exp(-b * 1.2) : 0; },
      notes: [note('Bent, not cut', () => hm.worldToLocal(H.localToWorld(V(0.35, 1.2, 0.75))), (l) => l.word('bends') + 0.06, (l) => l.word('rings'), { kind: 'good', down: true })],
      hits: (l) => [[l.word('bends'), 'clang'], [l.word('rings'), 'clang']] },
    gaps: { ...out, cam(u) { const l = this.line, w = ['under', 'behind', 'here'].map((x) => l.word(x) + 0.03), C = [[V(1.1, 1.6, 4.4), V(0.05, 1.05, 0)], [V(0.75, 1.35, 1.9), V(0.22, 1.28, 0)], [V(0.4, 0.75, 1.9), V(0.05, 0.5, 0)], [V(0.25, 1.8, 1.75), V(0.02, 1.64, 0)]], a = ramp(u, w[0] - 0.17, w[0] - 0.05), b = ramp(u, w[1] - 0.05, w[1] + 0.015), c = ramp(u, w[2] - 0.05, w[2] + 0.03); const g = (j) => C[0][j].clone().lerp(C[1][j], a).lerp(C[2][j], b).lerp(C[3][j], c); return { pos: g(0), look: g(1), fov: 42 }; },
      update(t, u, line, d) { rest(); const a = ramp(u, line.word('gaps') - 0.1, line.word('gaps') + 0.02), kb = during(u, line.word('behind') - 0.02, line.word('here') + 0.035, 0.055); act(K, t, { at: [0, 0, 0], yaw: lerp(0.1, -2.6, kb), dip: 0.1 * kb + 0.14 * during(u, line.word('bend') - 0.08, line.word('bend') + 0.07, 0.05), r: V(lerp(0.4, 0.5, a), lerp(0.95, 1.95, a), 0.1), l: V(-0.4, 0.95, 0.12) }); K.legs2[0].knee.rotation.x += 1.0 * kb; /* (one foot up behind him) */ F.updateWorldMatrix(true, true);
        const at = (o, v) => F.worldToLocal(o.localToWorld(v)), spots = [at(K.body, V(0.29, 0.7, 0.13)), at(K.legs2[0].knee, V(0, -0.15, -0.12)).add(V(0, -0.1, 0.05)), at(K.helm, V(0, 0.24, 1.35))], w = ['under', 'behind', 'here'].map((x) => line.word(x) + 0.02); rings.forEach((r, i) => { const s = (u - w[i] + 0.02) * d; r.visible = s > 0 && (i === 2 || u < w[i + 1] - 0.04); r.position.copy(spots[i]); r.scale.setScalar([0.75, 0.75, 1][i] * (1 + 1.6 * Math.exp(-s * 7)) * (1 + 0.05 * Math.sin(t * 7))); this.where = spots; }); },
      notes: [note('Under the arm', () => rings[0].position.clone().add(V(0, -0.16, 0)), (l) => l.word('under') + 0.01, (l) => l.word('behind') - 0.02, { kind: 'good', down: true }), note('Behind the knee', () => rings[1].position.clone().add(V(0, 0.2, 0)), (l) => l.word('behind') + 0.01, (l) => l.word('here') - 0.02, { kind: 'good' }), note('The eyes', () => rings[2].position.clone().add(V(0, 0.16, 0)), (l) => l.word('here') + 0.05, 1, { kind: 'good' })],
      hits: (l) => ['arm', 'knee', 'eyes'].map((w) => [l.word(w), 'coins']) },
    half: { ...out, cam: move(V(0.1, 1.7, 4.9), V(-0.12, 1.12, 0), V(0.1, 1.6, 4.0), V(-0.05, 1.2, 0)),
      update(t, u, line, d) { rest(); sw.visible = true; const g = ramp(u, line.word('hold'), line.word('blade') - 0.02), none = (grip.visible = g > 0.95), rd = ramp(u, line.word('blade', 1), line.word('short') - 0.03), go = clamp01((u - line.word('goes')) / 0.05) ** 2, P = { at: V(lerp(-0.2, -0.16, rd), lerp(lerp(1.0, 1.08, g), 1.02, rd), lerp(0.36, 0.1, rd) + 0.36 * go), dir: V(lerp(0.1, -0.12, rd), lerp(lerp(1, 0.75, g), 0.4, rd), lerp(lerp(0.15, 0.4, g), 1, rd)) };
        wield(A, t, sw, { ...P, kl: 0, kr: g > 0.95 ? 0.44 : null, r: V(0.32, 1.0, 0.25).lerp(V(0, 0, 0.44).applyMatrix4(sw.matrix), g), yaw: Math.PI / 2, lean: 0.1 * rd + 0.12 * go }); A.root.position.set(-0.86 + 0.1 * go, 0, 0);
        act(K, t, { at: [0.55, 0, 0], yaw: -Math.PI / 2 + 0.1, r: V(0.36, 1.78, 0.5), l: V(-0.4, 1.12, 0.36), lean: -0.2 * go, roll: -0.1 * go, look: -0.1 * go + 0.12 * go * Math.sin(t * 9) }); sparkAt(V(0.42, 1.38, 0.24), (u - line.word('goes') - 0.05) * d); },
      notes: [note('By the blade', () => F.worldToLocal(sw.localToWorld(V(0, 0, 0.44))), (l) => l.word('blade') - 0.02, (l) => l.word('now') - 0.02), note('Into the gap', () => V(0.44, 1.42, 0.26), (l) => l.word('goes') + 0.04, 1, { kind: 'good' })],
      hits: (l) => [[l.word('goes') + 0.05, 'clang']] },
    wrestle: { ...out, /* the throw, then near the dagger */ cam(u) { const k = ramp(u, this.line.word('back'), this.line.word('dagger') + 0.05), a = move(V(0.6, 1.9, 5.0), V(0.55, 1.0, 0), V(0.8, 1.85, 4.5), V(0.65, 0.75, 0))(u), b = move(V(1.0, 1.7, 3.3), V(1.05, 0.66, -0.1), V(1.0, 1.65, 2.8), V(1.08, 0.62, -0.1))(u); return { pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k) }; },
      update(t, u, line, d) { rest(); const f = clamp01((u - line.word('over') + 0.03) / 0.085) ** 1.8, dn = ramp(u, line.word('over') + 0.05, line.word('dagger') - 0.04), pol = ramp(u, line.word('polite') - 0.2, line.word('polite') - 0.1), bump = Math.max(0, Math.sin(Math.PI * clamp01((u - line.word('over') - 0.055) / 0.04))) * 0.05;
        act(K, t, { at: [0.45 - 1.0 * f, 0.34 * f + bump, 0], yaw: -Math.PI / 2, pitch: -1.54 * f - (f > 0 ? 0 : 0.05 * Math.max(0, Math.sin(t * 7)) * clamp01(u * 8)), r: V(0.3, lerp(1.1, 1.15, f), 0.3).lerp(V(0.36, 1.5, 0.42), pol), l: V(-0.3, lerp(1.1, 1.15, f), 0.3).lerp(V(-0.36, 1.5, 0.42), pol), look: 0.12 * pol * Math.sin(t * 6) }); K.helm.lift(ramp(u, line.word('dagger') - 0.12, line.word('dagger') - 0.02)); K.head.visible = f > 0.9;
        const grab = 1 - dn; kn.visible = dn > 0.4; const X = lerp(1.02 + 0.2 * f, 1.12, dn); // from behind he pulls him back by the shoulders, steps aside as he falls, and bends over the helmet
        const z = lerp(0, -0.72, clamp01(f * 1.3)), yaw = lerp(-Math.PI / 2, 0.1, clamp01(0.5 * f + dn)), tug = during(u, 0.1, line.word('over') - 0.04, 0.05) * Math.sin(t * 7), o = { yaw, dip: 0.2 * dn, lean: lerp(-0.12 - 0.1 * f + 0.05 * tug, 0.62, dn), r: V(0.24, lerp(1.45, 1.2, f), 0.42), l: V(-0.24, lerp(1.45, 1.2, f), 0.42) };
        if (dn > 0.4) { A.root.position.set(X, 0, z); A.root.rotation.set(0, yaw, 0); F.updateWorldMatrix(true, true); const Y = V(0, 1, 0), dir = V(0.1, -1, 0.3).normalize(), tip = A.root.worldToLocal(K.helm.localToWorld(V(0, 0.05, 1.3))), dl = dir.clone().applyAxisAngle(Y, -yaw), hold = tip.addScaledVector(dl, -0.5); wield(A, t, kn, { ...o, at: hold, dir: dl, kl: 0, r: V(0.32, 0.8, 0.35) }); } else act(A, t, { ...o }); A.root.position.set(X, 0, z); },
      notes: [note('Very polite', () => V(0.35, 1.05, 0.1), (l) => l.word('polite') - 0.1, 1, { kind: 'good' })],
      hits: (l) => [[l.word('over') + 0.055, 'crash']] },
    joke: S.shot({ update(t, u, line) { shown(); const k = during(u, line.word('hope') - 0.05, 1.3, 0.06); talk(S.P, t, { r: V(lerp(0.36, 0.6, k), lerp(1.0, 1.28, k), 0.36), l: V(-0.42, 1.36, 0.6), turn: 0.1 * Math.sin(t * 1.3), on: 1 - k }); } }),
    end: S.end(shown),
  };
}
