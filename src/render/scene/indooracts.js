// What goes on in the tavern and in the church on the days they close the video. Owner 2026-12-24: "la scena della taverna e della
// chiesa si ripetono spesso crea delle scene alternative [...] cosi se ri escono ruotano tra piu scene". The quiet evening and the quiet
// prayer (tavern.js, church.js) are one turn of the round; the others are here. Which one comes: src/sim/scenes.js (TAVERN_ACTS,
// CHURCH_ACTS: the one out of sight the longest). Each act: { skip | seats, cast, build(ctx) -> { cam(u), hits, update(t, u, T) } }; the
// first `cast` named villagers play it, the others stay at the tables or in the pews. Room frame (tavern.js, church.js); pure functions of t.
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { boxGeo, cylGeo } from './kit.js';
import { rig, nod, stride, legPose, toolGeo, zSprite } from './work.js';
import { reach } from './stories/masterpiece.js';
import { softCloud, softFlames } from './stories/soft.js';
import { fish } from './beasts.js';
import { smallBird } from './fowl.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp01 = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const span = (u, a, b) => clamp01((u - a) / (b - a)), arc = (u, a, b) => Math.sin(Math.PI * span(u, a, b)); // 0 at a and at b, 1 between
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
const EXTRA = ['#7b3b2a', '#3f5a7a', '#5d6b35', '#8a6a3a', '#6a4a6e', '#4a6a64'];

/** The people of an act: named ones from `cast`, then nameless ones; walking legs, a tag that follows them. */
function company(ctx, n) {
  return Array.from({ length: n }, (_, i) => {
    const c = ctx.cast[i] || null, P = rig(ctx.M, c ? JOBS[c.job]?.color || '#7a6a55' : EXTRA[i % EXTRA.length], { walk: true }); ctx.group.add(P.root); P.i = i;
    if (c) ctx.labels.push({ pos: V(0, 0, 0), title: c.name, sub: JOBS[c.job]?.label || c.job, P, h: 1.95 });
    return P;
  });
}
const put = (P, x, y, z, yaw) => { P.root.position.set(x, y, z); P.root.rotation.set(0, yaw, 0); P.body.rotation.set(0, 0, 0); nod(P, 0); };
const legs = (P, a, b = a, k = 0) => { legPose(P, 0, a, k); legPose(P, 1, b, k); };
const mesh = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
/** They cheer: arms up and down out of step, small jumps. */
const cheer = (P, t, k = 1) => { const b = Math.sin(t * 10 + P.i * 1.9); hands(P, V(0.36, 1.75 + 0.14 * b, 0.12), V(-0.36, 1.75 - 0.14 * b, 0.12)); P.root.position.y += 0.12 * k * Math.max(0, b); };
/** A pint of ale thrown up: drops from `from`, each its own way. */
function drops(group, n, color, size = 0.035) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.25 }), list = Array.from({ length: n }, () => mesh(group, new THREE.SphereGeometry(size, 10, 8), m, 0, -9, 0));
  return (at, s, up = 2.2, out = 1.0) => list.forEach((d, i) => { const a = i * 2.4, v = out * (0.35 + 0.65 * ((i * 0.618) % 1)); if (s <= 0 || s > 1.3) d.position.y = -9; else d.position.set(at.x + Math.cos(a) * v * s, at.y + up * (0.6 + 0.4 * ((i * 0.37) % 1)) * s - 4.9 * s * s, at.z + Math.sin(a) * v * s); });
}

export const TAVERN = {
  // two arm-wrestle over a barrel: one is nearly down, holds, and slams the other's hand on the wood: he goes over backwards, his mug on his head
  wrestle: { skip: [0, 1], cast: 7, build(ctx) {
    const { M, F, group } = ctx, C = V(-0.1, F, -0.2), TOP = F + 0.98, SLAM = 0.58, g = new THREE.Group(); group.add(g);
    mesh(g, cylGeo(0.3, 0.3, 0.96, 22), M.wood, C.x, F + 0.48, C.z); for (const y of [0.14, 0.48, 0.82]) mesh(g, new THREE.TorusGeometry(0.305, 0.02, 6, 30).rotateX(Math.PI / 2), M.iron, C.x, F + y, C.z);
    const [A, B, ...crowd] = company(ctx, 7), mugs = [V(-0.12, 0, 0.17), V(0.14, 0, 0.17)].map((p) => { const m = toolGeo('tankard', M); m.userData.at = V(C.x + p.x, TOP + 0.1, C.z + p.z); g.add(m); return m; }), ale = drops(g, 22, '#e8a93a');
    const spots = [[-1.45, 0.75], [-0.78, 1.12], [-0.05, 1.2], [0.7, 1.12], [1.4, 0.8]];
    return {
      cam: (u) => ({ pos: V(lerp(0.6, 0.35, ease(u)), F + 1.75, lerp(-3.7, -4.1, ease(span(u, SLAM - 0.02, SLAM + 0.1)))), look: V(lerp(-0.08, 0.24, ease(span(u, SLAM - 0.02, SLAM + 0.1))), F + lerp(1.08, 0.92, u), -0.1), fov: 54 - 6 * ease(span(u, 0.1, 0.5)) + 17 * ease(span(u, SLAM - 0.02, SLAM + 0.08)) }),
      hits: [[SLAM, 'chop'], [SLAM + 0.07, 'thud'], [SLAM + 0.1, 'splash']],
      update(t, u, T) {
        const s = (u - SLAM) * T, q = 0.05 * Math.sin(t * 17) + 0.03 * Math.sin(t * 29), th = u < SLAM - 0.05 ? lerp(0.95 * Math.sin((u - 0.02) * 24), 1.12, ease(span(u, 0.42, 0.5))) + q : lerp(1.12, -1.5, span(u, SLAM - 0.05, SLAM) ** 2), over = ease(span(s, 0, 0.45));
        const grip = V(C.x - 0.24 * Math.sin(th), TOP + 0.05 + 0.33 * Math.cos(th), C.z - 0.24), own = (P, w) => P.root.worldToLocal(group.localToWorld(w.clone()));
        // the one on the left: red with the strain, foot up against the barrel; then he jumps
        const win = span(s, 0.25, 0.45); put(A, C.x - 0.62, F - 0.13 * (1 - win), C.z, Math.PI / 2 + 1.35 * win); A.body.rotation.set(0.17 * (1 - win), 0.25 * (1 - win), (0.3 * th / 1.5) * (1 - win) + 0.02 * Math.sin(t * 31)); legPose(A, 0, -0.75 * (1 - win), 1.0 * (1 - win)); legPose(A, 1, 0.2 * (1 - win), 0.5 * (1 - win)); nod(A, 0.2 * Math.sin(t * 13) * (1 - win));
        if (win < 0.5) { A.root.updateWorldMatrix(true, true); hands(A, own(A, grip), V(-0.3, 1.0, 0.42)); } else cheer(A, t, 1.6);
        // the one on the right: sure of it, waves to the crowd; then over backwards, a tankard on his head
        put(B, C.x + 0.62 + 0.35 * over, F - 0.13 - 0.31 * over + 0.4 * arc(s, 0, 0.45) + 0.09 * arc(s, 0.45, 0.62), C.z - 0.35 * over, -Math.PI / 2 - 1.15 * over); B.body.rotation.set(lerp(0.17, -0.14, over), -0.25 * (1 - over), (-0.3 * th / 1.5) * (1 - over) + 0.02 * Math.sin(t * 27)); legPose(B, 0, lerp(-0.75, -1.5 + 0.12 * Math.sin(t * 11), over), lerp(1.0, 0.1, over)); legPose(B, 1, lerp(0.2, -1.45 - 0.12 * Math.sin(t * 11), over), lerp(0.5, 0.1, over));
        B.root.updateWorldMatrix(true, true); if (s < 0.04) hands(B, u > 0.36 && u < SLAM - 0.06 ? V(0.42, 1.8 + 0.12 * Math.sin(t * 14), 0.1) : V(0.3, 1.0, 0.42), own(B, grip)); else hands(B, V(0.5, 0.75, -0.28), V(-0.5, 0.75, -0.28));
        mugs.forEach((m, i) => { const j = 0.02 * Math.abs(Math.sin(t * 19 + i)) * (u < SLAM ? 1 : 0); m.position.copy(m.userData.at); m.position.y += j + (i ? 0 : 0.35 * arc(s, 0, 0.4)); m.rotation.set(0, i * 2, 0); });
        if (s > 0) { const f = clamp01(s / 0.55), top = group.worldToLocal(B.body.localToWorld(V(0, 1.36, 0.02))), p = mugs[1].userData.at.clone().lerp(top, f); p.y += 0.75 * Math.sin(Math.PI * f) * (f < 1 ? 1 : 0); mugs[1].position.copy(p); mugs[1].rotation.set(Math.PI * f, 0, 0.2 * f); mugs[1].scale.setScalar(1 + 0.5 * f); } else mugs[1].scale.setScalar(1);
        ale(V(C.x + 0.2, TOP + 0.15, C.z + 0.2), s, 2.6, 1.1);
        crowd.forEach((P, i) => { const [x, z] = spots[i]; put(P, C.x + x, F, C.z + z, Math.atan2(-x, -z)); legs(P, 0); if (s > 0) cheer(P, t); else { const b = Math.sin(t * 9 + i * 2.1); P.body.rotation.set(0.22 + 0.1 * b, 0, 0.05 * b); hands(P, V(0.28, 1.45 + 0.25 * b, 0.4), V(-0.28, 1.45 - 0.25 * b, 0.4)); } });
      },
    };
  } },
  // the bard on a table, the others in a row, arms on shoulders, kicking higher and higher; one slips, and down they go one after the other
  // (a ring at first: from the camera only the backs of the nearest)
  dance: { skip: [0, 1], cast: 7, bardAt: [-1.0, 0.82, 2.05], build(ctx) {
    const { F, group } = ctx, all = company(ctx, 7), row = all.slice(0, 4), back = all.slice(4), lamp = new THREE.PointLight('#ffd09a', 7, 6, 1.4), dust = softCloud(group, 14, '#c9b28c', 0.4), p = V(0, 0, 0), SLIP = 0.56, GAP = 0.53, Z = -0.1; lamp.position.set(0.3, F + 2.2, -3.8); group.add(lamp);
    return {
      cam: (u) => ({ pos: V(lerp(-0.7, 0.1, u), F + lerp(1.5, 1.85, ease(span(u, SLIP, SLIP + 0.2))), -4.08), look: V(0, F + lerp(1.0, 0.42, ease(span(u, SLIP, SLIP + 0.15))), Z), fov: 64 }), hits: [0, 1, 2, 3].map((i) => [SLIP + 0.045 * i + 0.06, 'thud']),
      update(t, u, T) {
        lamp.intensity = lerp(7, 0.4, ease(span(u, SLIP - 0.04, SLIP + 0.02))); const beat = t * 8.6, wild = 0.7 + 0.5 * u / SLIP, side = 0.12 * Math.sin(t * 4.3) * (1 - span(u, SLIP - 0.05, SLIP));
        row.forEach((P, i) => {
          const d = ease(span((u - SLIP - 0.045 * i) * T, 0, 0.28)), slip = i === 0 ? span(u, SLIP - 0.03, SLIP + 0.04) : 0, k = Math.sin(beat), hop = Math.abs(Math.sin(beat)), up = 1 - d, end = d >= 1 ? 1 : 0; put(P, (1.5 - i) * GAP + side, F + 0.28 * hop * up + 0.2 * d, Z, Math.PI); P.root.rotation.x = -1.42 * d;
          P.body.rotation.set((-0.14 - 0.1 * hop) * up - 0.12 * d, 0, (0.2 * Math.sin(beat / 2)) * up + 0.03 * Math.sin(t * 11 + i) * end); legPose(P, 0, lerp(-1.95 * wild * Math.max(0, k) - 1.2 * slip, 0, d), lerp(0.45 * Math.max(0, -k), 1.0 + 0.9 * Math.sin(t * 10 + i), d)); legPose(P, 1, lerp(-1.95 * wild * Math.max(0, -k), 0, d), lerp(0.45 * Math.max(0, k), 1.0 - 0.9 * Math.sin(t * 10 + i), d)); nod(P, (-0.95 + 0.12 * Math.sin(t * 11 + i)) * end);
          { const h = (u - SLIP - 0.045 * i) * T; if (h > 0) { P.hat.position.y += 1.1 * h; P.hat.position.z -= 1.5 * h; P.hat.visible = h < 0.14; } else P.hat.visible = true; } // (the hats fly off)
          if (d < 0.6) hands(P, i === 3 ? V(0.5, 1.7 + 0.1 * k, 0.1) : V(0.56, 1.42, -0.12), i === 0 ? V(-0.5, 1.7 - 0.1 * k, 0.1) : V(-0.56, 1.42, -0.12)); else { const q = Math.sin(t * 11 + i * 2); hands(P, V(0.34, 1.72, 0.16 + 0.12 * Math.max(0, q)), V(-0.34, 1.72, 0.16 + 0.12 * Math.max(0, -q))); } /* (the fists drum on the floor) */
        });
        back.forEach((P, i) => { const q = Math.sin(beat); put(P, [-1.75, 1.75, 0.55][i], F, [0.62, 0.66, 0.95][i], Math.PI + [-0.5, 0.5, 0.1][i]); legs(P, 0); if (u < SLIP) { P.root.position.y += 0.06 * Math.abs(q); P.body.rotation.z = 0.08 * Math.sin(beat / 2 + i); const c = 0.04 + 0.2 * Math.abs(q); hands(P, V(c, 1.35, 0.42), V(-c, 1.35, 0.42)); } else { P.body.rotation.x = 0.25 * Math.abs(Math.sin(t * 9 + i)); hands(P, V(0.12, 1.15, 0.6), V(-0.13, 0.98, 0.32)); } });
        for (let i = 0; i < 14; i++) { const q = (t * 1.3 + i * 0.37) % 1, k = u > SLIP ? 1.6 : 1; dust.put(i, p.set((i / 13 - 0.5) * 3.1, F + 0.05 + 0.25 * q * k, Z - 0.1 - 0.35 * q), (0.07 + 0.16 * q) * k, 0.7 * (1 - q)); } dust.end();
      },
    };
  } },
  // a new keg: three blows of the mallet and the tap flies out; everybody under the jet with what they have; the keeper plugs it, for a moment
  keg: { skip: [0, 1], cast: 5, build(ctx) {
    const { M, F, group } = ctx, g = new THREE.Group(), K = V(1.45, F + 1.0, -0.35), HOLE = V(0.84, F + 0.96, -0.35), BLOWS = [0.07, 0.17, 0.27], PLUG = [0.6, 0.76]; group.add(g);
    mesh(g, cylGeo(0.5, 0.5, 0.5, 26).rotateZ(Math.PI / 2), M.wood, K.x + 0.05, K.y, K.z); for (const s of [-1, 1]) mesh(g, cylGeo(0.42, 0.5, 0.32, 26).rotateZ(s * Math.PI / 2), M.wood, K.x + 0.05 - s * 0.4, K.y, K.z); for (const x of [-0.46, -0.2, 0.3, 0.56]) mesh(g, new THREE.TorusGeometry(Math.abs(x - 0.05) > 0.4 ? 0.45 : 0.5, 0.022, 6, 34).rotateY(Math.PI / 2), M.iron, K.x + x, K.y, K.z);
    for (const x of [-0.35, 0.45]) mesh(g, boxGeo(0.12, 0.55, 0.9), M.woodDark, K.x + x, F + 0.28, K.z);
    const tap = new THREE.Group(); mesh(tap, cylGeo(0.035, 0.05, 0.26, 10).rotateZ(Math.PI / 2), M.gold); mesh(tap, cylGeo(0.02, 0.02, 0.16, 8), M.gold, -0.06, 0.1); g.add(tap);
    const [H, X, Y, Z, W] = company(ctx, 5); const mal = toolGeo('mallet', M); H.r.hand.add(mal); [X, Y].forEach((P) => { P.mug = toolGeo('tankard', M); P.r.hand.add(P.mug); });
    const pail = mesh(g, new THREE.CylinderGeometry(0.24, 0.18, 0.32, 20, 1, true), Object.assign(M.wood.clone(), { side: THREE.DoubleSide }));
    const ale = new THREE.MeshStandardMaterial({ color: '#f0ad35', roughness: 0.2, emissive: '#7a4a08', emissiveIntensity: 0.5 }), N = 130, Y1 = V(0, 1, 0), dir = V(0, 0, 0), jet = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), ale, N), mx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = V(1, 1, 1), p = V(0, 0, 0); jet.frustumCulled = false; g.add(jet); const pipe = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#f3b23c', roughness: 0.08, emissive: '#7a4a08', emissiveIntensity: 0.45, transparent: true, opacity: 0.88 })); g.add(pipe); const way = (w) => V(HOLE.x + 0.06 - 2.75 * w, HOLE.y + 2.6 * w - 4.9 * w * w, HOLE.z - 0.12 * w);
    const puddle = mesh(g, cylGeo(1, 1, 0.012, 34), ale, -0.75, F + 0.012, -0.45);
    return {
      cam: (u) => ({ pos: V(lerp(-0.35, -0.1, u), F + 1.85, -4.08), look: V(lerp(0.75, 0.05, ease(span(u, 0.24, 0.4))) - 0.22 * ease(span(u, PLUG[1], PLUG[1] + 0.07)), F + 1.0, -0.2), fov: 54 + 9 * ease(span(u, 0.24, 0.4)) }),
      hits: [...BLOWS.map((b) => [b, 'chop']), [BLOWS[2] + 0.02, 'splash'], [PLUG[1], 'splash'], [PLUG[1] + 0.06, 'thud']],
      update(t, u, T) {
        const s = (u - BLOWS[2]) * T, stop = u > PLUG[0] && u < PLUG[1], back = (u - PLUG[1]) * T, on = s > 0 && !stop, power = 1;
        // the tap: a little further in at each blow, then through the air at the camera
        tap.position.copy(HOLE); tap.position.x -= 0.1 - 0.03 * BLOWS.filter((b) => u >= b).length; tap.rotation.set(0, 0, 0); if (s > 0) { tap.position.x -= 2.2 * s; tap.position.y += 2.6 * s - 4.9 * s * s; tap.position.z -= 1.4 * s; tap.rotation.set(t * 13, 0, t * 17); tap.visible = s < 0.9; } else tap.visible = true;
        for (let i = 0; i < N; i++) { const two = back > 0 && i % 3 === 0, f = (t * 1.7 + i / N) % 1, w = f * (back > 0 ? 0.62 : 0.5), a = i * 2.4; p.set(HOLE.x - (two ? 1.4 : 2.75) * power * w, HOLE.y + (two ? 3.9 : 2.6) * w - 4.9 * w * w, HOLE.z - (two ? 1.1 : 0.12) * w).add(V(0.16 * Math.sin(a) * f, 0.14 * Math.cos(a) * f, 0.2 * Math.sin(a * 1.7) * f)); if (stop) p.set(HOLE.x - 0.06 - 0.35 * f, HOLE.y + 0.3 * Math.sin(a) * f, HOLE.z + 0.5 * Math.cos(a) * f); const r = s > f * 0.62 && p.y > F ? (stop ? 0.014 : i % 3 === 1 && !two ? 1e-4 : 0.012 + 0.014 * f) : 1e-4; q0.setFromUnitVectors(Y1, dir.set(-(two ? 1.4 : 2.75) * power, (two ? 3.9 : 2.6) - 9.8 * w, -(two ? 1.1 : 0.12)).normalize()); jet.setMatrixAt(i, mx.compose(p, q0, sc.set(r, stop ? r : r * 1.6, r))); } jet.instanceMatrix.needsUpdate = true;
        pipe.visible = on && s > 0.03; if (pipe.visible) { const end = Math.min(0.45, s, back > 0 ? back : 9), geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => way(Math.max(0.02, end) * i / 8))), 32, 1, 10), at = geo.attributes.position, c = V(0, 0, 0); for (let i = 0; i <= 32; i++) { const f = i / 32, r = 0.034 - 0.012 * f + 0.007 * Math.sin(f * 26 - t * 30); c.set(0, 0, 0); for (let j = 0; j < 10; j++) c.add(p.fromBufferAttribute(at, i * 11 + j)); c.multiplyScalar(0.1); for (let j = 0; j <= 10; j++) { p.fromBufferAttribute(at, i * 11 + j).sub(c).multiplyScalar(r).add(c); at.setXYZ(i * 11 + j, p.x, p.y, p.z); } } pipe.geometry.dispose(); pipe.geometry = geo; }
        puddle.scale.set(0.15 + 0.75 * span(u, 0.35, 1), 1, 0.1 + 0.42 * span(u, 0.35, 1)); puddle.visible = u > 0.35;
        // the keeper: swings; wide arms; throws himself on the hole; and is blown off it
        mal.visible = s < 0.2; const swing = Math.max(...BLOWS.map((b) => { const d = (u - b) * T; return d < 0 ? span(d, -0.13, 0) ** 2 : 1 - ease(d / 0.3); })), fly = ease(back / 0.45);
        if (u < PLUG[0] - 0.05) { put(H, HOLE.x - 0.16, F, HOLE.z + 0.75, Math.PI - 0.15); legs(H, 0.12, -0.12); H.body.rotation.x = 0.15 * swing; if (s < 0) hands(H, V(0.12, lerp(1.95, 1.28, swing), lerp(0.05, 0.4, swing)), V(-0.25, 1.05, 0.5)); else { const b = Math.sin(t * 13); hands(H, V(0.22, 1.7 + 0.05 * b, 0.12), V(-0.22, 1.7 - 0.05 * b, 0.12)); H.body.rotation.x = -0.1; } }
        else { const go = ease(span(u, PLUG[0] - 0.05, PLUG[0])); put(H, lerp(HOLE.x - 0.16, HOLE.x - 0.52, go) - 1.1 * fly, F + 0.8 * arc(back, 0, 0.45) + 0.12 * arc(back, 0.45, 0.65) - 0.43 * fly, HOLE.z + 0.75 * (1 - go) - 0.75 * fly, lerp(Math.PI - 0.15, Math.PI / 2, go) + 1.3 * fly); H.body.rotation.x = lerp(0.32 * go + 0.03 * Math.sin(t * 40), -0.12, fly); legs(H, lerp(0.5 * go, -1.48 + 0.08 * Math.sin(t * 12), fly), lerp(-0.1, -1.45 - 0.08 * Math.sin(t * 12), fly), 0.15); if (back < 0.05) hands(H, V(0.07, 0.96, 0.5), V(-0.07, 0.98, 0.5)); else hands(H, V(0.45, 0.9, -0.15), V(-0.45, 0.9, -0.15)); }
        // the drinkers: they turn, run, and hold out what they have; one kneels under it with his mouth open
        const run = ease(span(u, BLOWS[2] + 0.02, 0.4)), b = Math.sin(t * 11), wet = on ? 1 : 0;
        put(X, lerp(-2.7, -0.62, run), F, lerp(0.1, 0.34, run), lerp(Math.PI / 2, 2.2, run)); put(Y, lerp(-3.4, -1.32, run), F, lerp(0.1, 0.05, run), Math.PI / 2 + 0.5 * run); put(Z, lerp(-2.6, -0.5, run), F - 0.42 * run, lerp(-0.9, -0.4, run), lerp(1.2, Math.PI / 2 + 0.35, run)); put(W, lerp(-3.8, -1.75, run), F, lerp(1.0, 0.75, run), lerp(1.4, 2.0, run));
        for (const P of [X, Y, Z, W]) stride(P, t * 12 + P.i, run > 0 && run < 1 ? 0.7 : 0, { arms: false }); if (run > 0.6) { legs(Z, -1.35, -1.2, 1.5); }
        const wait = run <= 0; for (const P of [X, Y]) hands(P, wait ? V(0.2, 1.15 + 0.05 * b, 0.45) : V(0.1, 1.38 + 0.05 * b, 0.55), wait ? V(-0.3, 1.0, 0.3) : V(-0.34, 1.72 + 0.12 * b, 0.1));
        hands(Z, wait ? null : V(0.3, 1.75, 0.2), wait ? null : V(-0.3, 1.75, 0.2)); if (!wait) { nod(Z, -0.5); Z.body.rotation.x = -0.12 + 0.05 * b * wet; }
        pail.position.copy(group.worldToLocal(W.root.localToWorld(V(0, 1.02 + 0.03 * b, 0.5)))); pail.visible = u > 0.27; hands(W, V(0.24, 1.0 + 0.03 * b, 0.5), V(-0.24, 1.0 + 0.03 * b, 0.5)); for (const P of [X, Y, W]) if (back > 0) P.root.position.y += 0.12 * Math.max(0, Math.sin(t * 10 + P.i * 2));
      },
    };
  } },
  // a fisherman's tale: the fish over his head grows with his arms, until a friend brings the real one, on a plate
  tale: { skip: [0, 1], cast: 7, build(ctx) {
    const { M, F, group } = ctx, g = new THREE.Group(), C = V(0, F + 0.26, -0.5), CUT = 0.64, [A, B, ...hear] = company(ctx, 7), GROW = [0.0, 0.2, 0.42]; group.add(g);
    mesh(g, boxGeo(0.8, 0.26, 0.62), M.wood, C.x, F + 0.13, C.z); for (const x of [-0.36, 0.36]) mesh(g, boxGeo(0.07, 0.27, 0.65), M.woodDark, C.x + x, F + 0.13, C.z);
    const white = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.95, emissive: '#d8d5cb', emissiveIntensity: 0.45 }), cloud = new THREE.Group(); g.add(cloud);
    for (const [x, y, r] of [[0, 0, 0.42], [-0.45, 0, 0.32], [0.45, 0, 0.32], [-0.24, 0.16, 0.32], [0.24, 0.16, 0.34], [0, -0.14, 0.34], [-0.72, 0, 0.2], [0.72, 0, 0.2]]) mesh(cloud, new THREE.SphereGeometry(r, 20, 14).scale(1, 0.72, 0.3), white, x, y, 0.16); cloud.children.forEach((m) => { m.castShadow = false; });
    const big = fish(), small = fish(), plate = mesh(g, cylGeo(0.2, 0.15, 0.03, 24), M.wood); g.add(big.g, small.g); small.g.scale.setScalar(0.25); const pop = softCloud(group, 16, '#fbfaf6', 0.9), pp = V(0, 0, 0);
    const spots = [[-0.98, -0.18], [0.98, -0.2], [-1.0, 0.62], [1.0, 0.62], [0.05, 1.0]];
    return {
      cam: (u) => (u < CUT ? { pos: V(lerp(0.5, 0.15, ease(u / CUT)), F + 1.65, -4.08), look: V(0, F + lerp(1.4, 1.62, ease(u / CUT)), C.z), fov: lerp(52, 60, ease(u / CUT)) } : { pos: V(0.45, F + 1.6, -4.08 + 0.35 * ease(span(u, CUT + 0.12, 0.95))), look: V(0.36, F + lerp(1.72, 1.45, ease(span(u, CUT + 0.12, 0.95))), C.z), fov: 57 }),
      hits: [[0.2, 'thud'], [0.42, 'thud'], [CUT + 0.15, 'splat']],
      update(t, u, T) {
        const b = Math.sin(t * 9), step = GROW.reduce((v, a, i) => v + (i ? ease(span(u, a, a + 0.05)) : 1), 0), size = [0, 0.2, 0.42, 0.8][Math.floor(step)] + ([0, 0.2, 0.42, 0.8][Math.min(3, Math.floor(step) + 1)] - [0, 0.2, 0.42, 0.8][Math.floor(step)]) * (step % 1), real = ease(span(u, CUT, CUT + 0.05)), laugh = span(u, CUT + 0.06, CUT + 0.08);
        const POP = CUT + 0.15, burst = span(u, POP, POP + 0.025), k = burst < 1 ? (0.55 + 0.75 * size) * (1 + 0.35 * burst) : 0; cloud.position.set(C.x, F + 2.5, C.z + 0.12); cloud.scale.setScalar(Math.max(1e-3, k)); big.g.position.set(C.x, F + 2.5 + 0.02 * b, C.z + 0.02); big.g.scale.setScalar(Math.max(1e-3, size * 0.92 * (1 - burst))); big.g.rotation.set(0, 0.25 * Math.sin(t * 5), 0.1 * Math.sin(t * 7));
        // the teller: a leap at each new size, arms wider and wider; then he hides behind his hands
        const hop = GROW.slice(1).reduce((v, a) => v + arc(u, a - 0.02, a + 0.05), 0), w = lerp(0.12, 0.64, clamp01(size / 0.8)); put(A, C.x, C.y + 0.22 * hop - 0.06 * laugh, C.z, Math.PI); legs(A, 0.05); if (u < CUT) { A.body.rotation.set(-0.05, 0.2 * Math.sin(t * 3), 0.05 * b); hands(A, V(w, 1.38 + 0.05 * b, 0.42 - 0.3 * w), V(-w, 1.38 - 0.05 * b, 0.42 - 0.3 * w)); } else { const d = ease(span(u, CUT + 0.15, CUT + 0.23)); A.body.rotation.set(0.06 * d, -0.35 * d, 0.05 * Math.sin(t * 14) * d); legs(A, -0.35 * d, -0.35 * d, 0.7 * d); A.root.position.y -= 0.08 * d; hands(A, V(0.55, 1.3, 0.2).lerp(V(0.2, 1.72, 0.12), d), V(-0.55, 1.3, 0.2).lerp(V(-0.2, 1.72, 0.12), d)); }
        // the friend with the plate steps in front, lifts the little fish by its tail
        const inn = ease(span(u, CUT - 0.1, CUT + 0.03)); put(B, lerp(3.0, 0.86, inn), F, lerp(-1.9, C.z - 0.32, inn), lerp(-Math.PI / 2, Math.PI + 0.25, ease(span(u, CUT - 0.02, CUT + 0.04)))); stride(B, t * 9, inn > 0 && inn < 1 ? 0.5 : 0, { arms: false }); B.root.visible = u > CUT - 0.1; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = span(u, POP, POP + 0.12), R = 0.25 + 0.9 * q; pop.put(i, pp.set(C.x + Math.cos(a) * R, F + 2.4 + 0.6 * Math.sin(a) * R, C.z - 0.1), 0.2 * (1 - 0.6 * q), q > 0 && q < 1 ? 1 - q : 0); } pop.end(); const at = V(0.3, 1.2 + 0.72 * real, 0.34); hands(B, at, V(-0.22, 1.05, 0.45)); plate.position.copy(group.worldToLocal(B.root.localToWorld(V(-0.2, 1.1, 0.5)))); plate.visible = small.g.visible = B.root.visible; small.g.position.copy(group.worldToLocal(B.root.localToWorld(at.clone().add(V(0, -0.2, 0.04))))); small.g.rotation.set(0, 0.5, -Math.PI / 2 + 0.4 * Math.sin(t * 6));
        hear.forEach((P, i) => { const [x, z] = spots[i]; put(P, x * (1 + 0.08 * hop) + (i === 1 ? 0.85 * inn : 0) /* (room for the friend) */, F + 0.1 * hop, C.z + z, Math.atan2(-x, -z) + (laugh ? 0.35 * Math.sign(x) : 0)); legs(P, 0); if (u < CUT) { P.body.rotation.x = -0.1 * hop + 0.04; nod(P, -0.25); hands(P, V(0.3, 1.2 + 0.45 * hop, 0.32), V(-0.3, 1.2 + 0.45 * hop, 0.32)); } else { const q = Math.abs(Math.sin(t * 9 + i * 1.7)); P.body.rotation.x = 0.3 * q * laugh; hands(P, i % 2 ? V(0.14, 0.98, 0.32) : V(0.16, 1.2, 0.66), V(-0.14, 0.98, 0.32)); } });
      },
    };
  } },
};

// ------------------------------------------------------------------ the church
// ctx: { group, M, K, floor, edge (the z where the sanctuary's steps begin), aw (the altar's width), lead (the cleric's rig), people, flames, dark(k) }
export const CHURCH = {
  // four sing, the master beats time; he cuts them off, one sings on, louder and louder, until he notices
  choir: { cast: 5, soft: 0.6, build(ctx) {
    const { M, group, edge } = ctx, [A, B, L, D, X] = company(ctx, 5), row = [A, B, L, D], STOP = 0.4, SEES = 0.76, mouth = new THREE.MeshStandardMaterial({ color: '#3a1512', roughness: 0.9 }), rod = mesh(X.r.hand, cylGeo(0.012, 0.016, 0.5, 8).translate(0, -0.12, 0).rotateX(-1.1), M.clothIvory);
    for (const P of row) { P.mouth = mesh(P.head, new THREE.SphereGeometry(0.052, 16, 12).scale(1, 1, 0.4), mouth, 0, 0.98, 0.158); P.book = new THREE.Group(); for (const s of [-1, 1]) mesh(P.book, boxGeo(0.2, 0.02, 0.27), M.clothIvory, s * 0.1, 0, 0).rotation.z = s * 0.25; mesh(P.book, boxGeo(0.42, 0.015, 0.29), M.clothRed, 0, -0.03, 0); group.add(P.book); }
    return {
      cam: (u) => (u < STOP + 0.06 ? { pos: V(lerp(0.5, 0.35, u), 2.25, edge + 4.2), look: V(0, 1.2, edge + 0.3), fov: 56 } : { pos: V(0.5, 1.9, edge + lerp(3.9, 3.3, ease(span(u, STOP, 1)))), look: V(0.2, 1.34, edge + 0.2), fov: 54 }), hits: [[STOP, 'thud'], [SEES, 'thud']], leadStill: true,
      update(t, u, T) {
        const solo = u > STOP && u < SEES, end = span(u, SEES + 0.05, SEES + 0.08), blow = solo ? 1 : 0;
        row.forEach((P, i) => {
          const me = P === L, sing = u < STOP ? 1 : 0, o = me && solo ? 1.25 + 0.2 * Math.sin(t * 23) + 0.5 * span(u, STOP, SEES) : sing ? 0.35 + 0.65 * Math.abs(Math.sin(t * 5 + i * 0.3)) : 0.12; P.mouth.scale.set(0.8 + 0.3 * o, o, 1);
          put(P, (i - 1.5) * 0.72, 0, edge + 0.34 + 0.05 * (i % 3), 0); legs(P, 0); const sway = Math.sin(t * 2.5); P.body.rotation.set(0, 0, 0.07 * sway * sing); let r = V(0.14, 1.12, 0.42), l = V(-0.14, 1.12, 0.42);
          if (me && solo) { const k = ease(span(u, STOP + 0.02, STOP + 0.12)); P.body.rotation.set(-0.16 * k, 0, 0.04 * Math.sin(t * 23) * k); nod(P, -0.3 * k); r = V(lerp(0.14, 0.62, k), lerp(1.12, 1.62 + 0.03 * Math.sin(t * 23), k), 0.25); P.root.position.y = 0.07 * k; } else if (me && u >= SEES) { const pk = 0.16 * arc(u, 0.87, 0.96); r = V(0.19, 1.5 - pk, 0.36); l = V(-0.19, 1.5 - pk, 0.36); P.root.position.y = -0.1 * end; legs(P, -0.4 * end, -0.4 * end, 0.8 * end); } // (behind his book; one look over it)
          else if (!sing) { const s = i < 2 ? 1 : -1, near = i === 1 || i === 3, k = ease(span(u, STOP + 0.06, STOP + 0.14)); P.root.rotation.y = 0.75 * s * k; if (solo && near) { P.body.rotation.z = 0.24 * s * k; r = V(0.2, 1.42, 0.05).lerp(V(0.14, 1.12, 0.42), 1 - k); l = V(-0.2, 1.42, 0.05).lerp(l, 1 - k); } if (end) { P.body.rotation.x = 0.22 * Math.abs(Math.sin(t * 9 + i)); if (near) { r = V(0.12, 1.0, 0.34); l = V(-0.12, 1.0, 0.34); } } }
          hands(P, r, l); const hide = me && u >= SEES, hold = (hide || l.y < 1.3) && !(end && !me && (i === 1 || i === 3)); P.book.visible = hold; P.root.updateWorldMatrix(true, true); P.book.position.copy(group.worldToLocal(P.root.localToWorld(hide ? V(0, l.y + 0.02, 0.4) : V(me && u > STOP ? -0.14 : 0, 1.15, 0.47)))); P.book.rotation.set(hide ? -1.45 : 0.5, P.root.rotation.y, 0);
        });
        // the master, back to us: beats time; a cut with both hands; stands, turns his head; throws the rod down
        const b = Math.sin(t * 5), mad = u > STOP + 0.1; put(X, -1.42, 0, edge + 0.95, Math.PI - 0.95); legs(X, 0); X.body.rotation.x = u < STOP ? 0.06 * b : 0; if (u < STOP - 0.02) hands(X, V(0.45 + 0.12 * b, 1.55 + 0.25 * Math.sin(t * 10), 0.3), V(-0.45 - 0.12 * b, 1.55 + 0.25 * Math.sin(t * 10), 0.3)); else if (!mad) hands(X, V(0.55, 1.35, 0.3), V(-0.55, 1.35, 0.3)); else if (u < SEES) { const q = Math.sin(t * 17); hands(X, V(0.3 + 0.25 * q, 1.75, 0.3), V(-0.3 + 0.25 * q, 1.75, 0.3)); X.root.position.y = 0.12 * Math.abs(Math.sin(t * 8)); } else { hands(X, V(0.12, 1.62, 0.22), V(-0.12, 1.62, 0.22)); X.body.rotation.x = 0.16; } rod.visible = true;
        for (const f of ctx.flames) if (blow) { f.m.rotation.x = -0.9 - 0.25 * Math.sin(t * 21 + f.k); f.m.scale.y *= 0.7; } else f.m.rotation.x = 0;
      },
    };
  } },
  // one snores in the front pew, the hats beside him lift at every breath; the priest shuts the great book under his nose
  snore: { cast: 3, seats: [[0, 1, 1], [0, 1, 0], [0, 1, 2]], build(ctx) {
    const { M, group, K, seated } = ctx, SLAM = 0.56, [S, N1, N2] = seated, X = company({ ...ctx, cast: [] }, 1)[0], Z = [0, 1, 2, 3].map(() => zSprite()).filter(Boolean), z = K.pz; for (const m of Z) group.add(m);
    ctx.robe(X); const book = new THREE.Group(), half = [-1, 1].map((s) => { const h = new THREE.Group(); mesh(h, boxGeo(0.42, 0.035, 0.56), M.clothRed, s * 0.21, 0, 0); mesh(h, boxGeo(0.38, 0.045, 0.5), M.clothIvory, s * 0.2, 0.04, 0); mesh(h, boxGeo(0.12, 0.005, 0.6), M.gold, s * 0.36, -0.02, 0); book.add(h); return h; }); group.add(book); const dust = softCloud(group, 12, '#d8cbb0', 0.5), p = V(0, 0, 0);
    return {
      cam: (u) => ({ pos: V(lerp(1.75, 1.72, u), 2.0, z - lerp(3.6, 3.35, ease(u))), look: V(lerp(1.75, 1.47, ease(span(u, 0.1, 0.4))), lerp(1.05, 1.2, u), z), fov: lerp(50, 60, ease(span(u, 0.1, 0.45))) }), hits: [[SLAM, 'chop'], [SLAM + 0.08, 'thud']],
      update(t, u, T) {
        const s = (u - SLAM) * T, br = 0.5 + 0.5 * Math.sin(t * 3.6), asleep = s < 0 ? 1 : 0, hop = arc(s, 0, 0.5), wild = s > 0 ? Math.exp(-s * 1.1) : 0;
        if (S) { S.root.position.y = 0.3 * hop; S.body.rotation.set(asleep ? -0.3 - 0.07 * br : -0.05, 0, asleep ? 0.12 : 0); nod(S, asleep ? -0.35 - 0.12 * br : 0.12 * Math.sin(t * 13) * wild); S.hat.position.y += s > 0 ? 0.28 * arc(s, 0, 0.75) : 0; if (asleep) hands(S, V(0.12, 0.86, 0.3), V(-0.12, 0.86, 0.3)); else if (s < 0.6) hands(S, V(0.42, 1.75, 0.15), V(-0.42, 1.75, 0.15)); else { const q = Math.abs(Math.sin(t * 11)); S.body.rotation.x = 0.1 + 0.16 * q; nod(S, 0.2 * q); hands(S, V(0.04, 1.2, 0.38), V(-0.04, 1.2, 0.38)); } } // (nobody was asleep here: he prays, fast)
        [N1, N2].forEach((P, i) => { if (!P) return; const q = asleep * br, d = i ? 1 : -1; P.root.position.y = 0.18 * hop; P.body.rotation.set(0.04, 0.3 * d * asleep, 0.14 * d * q); nod(P, 0); P.hat.position.y += 0.17 * q ** 2 + (s > 0 ? 0.22 * arc(s, 0, 0.6) : 0); if (asleep) hands(P, i ? V(0.2, 1.2, 0.12) : V(0.18, 1.2, 0.1), V(-0.2, 1.2, 0.1)); else if (s < 0.6) hands(P, V(0.38, 1.6, 0.25), V(-0.38, 1.6, 0.25)); else { P.body.rotation.set(0.2 * Math.abs(Math.sin(t * 9 + i)), 0.5 * d, 0); hands(P, V(0.1, 1.32, 0.3), V(-0.14, 0.85, 0.3)); } });
        Z.forEach((m, i) => { const q = (t * 0.55 + i / 4) % 1; m.visible = !!asleep; m.position.set(1.95 + 0.3 * q + 0.08 * Math.sin(q * 9), 1.45 + 0.95 * q, z - 0.25); m.scale.setScalar(0.14 + 0.24 * q); m.material.opacity = Math.min(1, 4 * q, 3 * (1 - q)); });
        // on tiptoe up to him, the book open over his head; bang; then the finger
        const go = ease(span(u, 0.08, 0.4)), step = go > 0 && go < 1, lift = ease(span(u, 0.36, SLAM - 0.04)), shut = s < 0 ? span(s, -0.12, 0) ** 2 : 1; put(X, lerp(-1.6, 0.74, go), 0, z - 0.92, lerp(Math.PI / 2, 0.75, ease(span(u, 0.34, 0.44)))); stride(X, t * 6, step ? 0.45 : 0, { arms: false }); X.root.position.y = step ? 0.05 : 0; X.body.rotation.x = 0.12; nod(X, 0.05); if (s > 0.55) X.body.rotation.y = 0.28 * Math.sin(t * 8);
        const at = V(0, lerp(1.15, 1.6, lift), 0.46); const half1 = lerp(0.36, 0.05, shut); hands(X, at.clone().add(V(half1, 0, 0)), at.clone().add(V(-half1, 0, 0))); X.root.updateWorldMatrix(true, true); book.position.copy(group.worldToLocal(X.root.localToWorld(at))); book.rotation.set(-1.25, X.root.rotation.y, 0, 'YXZ'); half.forEach((h, i) => { h.rotation.z = (i ? 1 : -1) * lerp(0.15, 1.52, shut); });
        for (let i = 0; i < 12; i++) { const a = i * 2.4; dust.put(i, p.copy(book.position).add(V(Math.cos(a) * 0.7 * clamp01(s), 0.3 * clamp01(s) + 0.2 * Math.sin(a) * s, Math.sin(a) * 0.4 * clamp01(s))), 0.05 + 0.1 * clamp01(s), s > 0 && s < 1 ? 0.6 * (1 - s) : 0); } dust.end();
        for (const q of ctx.people) if (q.kind === 'pray' && ![S, N1, N2].includes(q.P)) q.P.root.position.y = 0.16 * hop;
      },
    };
  } },
  // a dove in the church: round the priest's head and down on his hat; two try to catch it, and catch each other
  dove: { cast: 2, soft: 0.3, build(ctx) {
    const { M, group, K, floor, aw, lead } = ctx, [A, B] = company(ctx, 2), LAND = 0.36, JUMP = 0.72, D = smallBird({ body: '#f4f2ec', breast: '#ffffff', s: 1.75 }), wing = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), P = lead.P, zc = P.root.position.z, tall = lead.tall ? 1.8 : 1.45; group.add(D.g);
    const wings = [-1, 1].map((s) => { const j = new THREE.Group(); j.position.set(s * 0.07, 0.26, -0.02); mesh(j, new THREE.SphereGeometry(0.2, 18, 12).scale(1, 0.09, 0.5), wing, s * 0.19, 0, 0); mesh(j, new THREE.SphereGeometry(0.13, 16, 10).scale(1.1, 0.07, 0.42), wing, s * 0.4, 0.01, -0.04); D.g.add(j); return j; });
    const feather = Array.from({ length: 10 }, () => mesh(group, new THREE.SphereGeometry(0.05, 10, 8).scale(1, 0.12, 0.4), wing, 0, -9, 0)), side = 1.05, tag = ctx.labels.find((l) => l.kind === 'bless'); if (tag) tag.pos.y -= 1.35; // (its name on his chest: it hid the dove's feet)
    return {
      cam: (u) => ({ pos: V(lerp(0.95, 0.5, ease(u)), floor + 2.1, zc + lerp(4.7, 4.1, ease(u))), look: V(0, floor + 1.82, zc), fov: 53 }), hits: [[JUMP, 'thud'], [JUMP + 0.02, 'straw']], leadPosed: true,
      update(t, u, T) {
        const s = (u - JUMP) * T, b = Math.sin(t * 9), down = ease(span(u, LAND - 0.1, LAND)), off = ease(span(s, -0.08, 0.35)), a = -u * T * 2.6 + 0.8, top = V(0, 0, 0);
        // the cleric: ducks and turns after it; then stands as stiff as a candle; and laughs
        P.body.rotation.set(0, u < LAND ? 0.5 * Math.sin(a + 1.2) : 0, u >= LAND && s < 0 ? 0.05 * Math.sin(t * 4) : 0); nod(P, u < LAND ? -0.15 : s < 0 ? -0.1 : 0.15 * Math.abs(b)); hands(P, u < LAND ? V(0.42, 1.55 + 0.12 * b, 0.35) : s < 0 ? V(0.55, 1.05, 0.12) : V(0.14, 1.0, 0.36), lead.crozier ? null : u < LAND ? V(-0.42, 1.55 - 0.12 * b, 0.35) : s < 0 ? V(-0.55, 1.05, 0.12) : V(-0.14, 1.0, 0.36));
        if (P.hat) { P.hat.position.y -= 0.17 * ease(span(s, 0.05, 0.2)); P.hat.rotation.z = 0.22 * ease(span(s, 0.05, 0.2)); }
        P.root.updateWorldMatrix(true, true); top.copy(group.worldToLocal(P.body.localToWorld(V(0, tall - 0.07, 0.02)))); const r = 1.05, fly = V(Math.cos(a) * r, floor + 1.95 + 0.25 * Math.sin(a * 1.7), zc + 0.15 + Math.sin(a) * 0.75), at = fly.lerp(top, down); if (off > 0) at.copy(top).lerp(V(0.45, floor + 2.5, zc + 0.3), off).add(V(0.12 * Math.sin(t * 3) * off, 0.06 * b * off, 0));
        const air = u < LAND ? 1 - 0.7 * down : off; D.g.position.copy(at); D.g.rotation.set(0, u < LAND ? -a : 0.6 * Math.sin(t * 2.2), 0); wings.forEach((j, i) => { const q = i ? 1 : -1; j.rotation.set(0, q * -1.2 * (1 - clamp01(air * 2)), q * (air > 0.05 ? 0.75 * Math.sin(t * 24) : -0.5)); j.scale.setScalar(air > 0.05 ? 1.15 : 0.62); }); D.head.rotation.set(0.3 * Math.max(0, Math.sin(t * 7)), 0.6 * Math.sin(t * 3), 0);
        // the two helpers: hats off, on tiptoe from both sides; they leap, and hold each other
        [A, B].forEach((Q, i) => { const d = i ? 1 : -1, near = ease(span(u, 0.3, JUMP - 0.12)), leap = ease(span(s, -0.12, 0.1)), fall = ease(span(s, 0.12, 0.4)); put(Q, d * lerp(lerp(side + 0.6, side - 0.1, near), 0.42, leap), floor + 0.42 * arc(s, -0.12, 0.25) - 0.04 * fall, zc + 0.42 + 0.1 * near, lerp(d > 0 ? -1.2 : 1.2, d > 0 ? -Math.PI / 2 : Math.PI / 2, leap)); stride(Q, t * 5 + i, near > 0 && near < 1 ? 0.3 : 0, { arms: false }); Q.body.rotation.x = 0.1 + 0.12 * near; nod(Q, u < JUMP ? -0.25 : 0); if (s < -0.12) { if (u < 0.42) hands(Q, V(0.3, 1.5 + 0.1 * b, 0.35), V(-0.3, 1.2, 0.3)); else hands(Q, V(0.24, 1.5, 0.5), V(-0.24, 1.5, 0.5)); } else if (fall < 1) hands(Q, V(0.22, 1.5, 0.5), V(-0.22, 1.5, 0.5)); else { hands(Q, V(0.24, 1.25, 0.52), V(-0.24, 1.15, 0.52)); nod(Q, -0.3); } });
        feather.forEach((f, i) => { const q = s - 0.05 * i * 0.3; if (s <= 0) { f.position.y = -9; return; } const w = i * 2.4; f.position.set(0.55 * Math.cos(w) * clamp01(q * 2) + 0.08 * Math.sin(t * 3 + i), floor + 2.2 + 0.25 * Math.sin(w) - 0.42 * q, zc + 0.35 + 0.25 * Math.sin(w)); f.rotation.set(0.5 * Math.sin(t * 3 + i), i, 0.6 * Math.cos(t * 2.4 + i)); });
      },
    };
  } },
  // the dark church: the first candle, then from hand to hand to the last pew; a sneeze puts out three; all of them up
  candles: { cast: 0, dark: true, build(ctx) {
    const { M, group, K, edge, people } = ctx, folk = people.filter((q) => q.kind === 'pray').map((q) => q.P), wax = ctx.wax, SNEEZE = 0.62, far = K.rows * K.dz, hero = folk.find((P) => Math.abs(P.root.position.x) < 2 && P.root.position.x > 0 && Math.abs(P.root.position.z - K.pz) < 0.1) || folk[0];
    const fl = softFlames(group, folk.length, 5), halo = softCloud(group, folk.length, '#ffb65a', 0.26), p = V(0, 0, 0), smoke = softCloud(group, 24, '#cfc8bd', 0.55), light = new THREE.PointLight('#ffb25e', 0, 26, 1.3), near = new THREE.PointLight('#ffb25e', 0, 8, 1.5); halo.mesh.material.blending = THREE.AdditiveBlending; group.add(light, near); ctx.lamps.push(light, near); for (const P of folk) { P.candle = mesh(group, cylGeo(0.026, 0.03, 0.3, 12), wax); P.when = 0.16 + 0.36 * clamp01((P.root.position.z - K.pz) / far) + 0.045 * (Math.abs(P.root.position.x) / 6); P.puff = P !== hero && P.root.position.distanceTo(hero.root.position) < 1.7; if (P === hero) P.when = 0.02; else if (Math.abs(P.root.position.z - K.pz) < 0.1) P.when = 0.1 + 0.09 * Math.abs(P.root.position.x - hero.root.position.x); }
    return {
      // his face and the first flame; the wave running back; his face again (it tickles); all the lights up
      cam: (u) => { const w = ease(span(u, 0.06, 0.2)) * (1 - ease(span(u, 0.42, 0.52))) + ease(span(u, 0.76, 0.9)), h = hero.root.position; return { pos: V(lerp(h.x - 0.25, 1.9, w), lerp(1.7, 2.7, w), K.pz - lerp(2.3, 3.4, w)), look: V(lerp(h.x + 0.1, 2.3, w), lerp(1.12, 0.95, w), K.pz + 1.4 * w), fov: lerp(50, 60, w) }; }, hits: [[SNEEZE, 'straw'], [SNEEZE + 0.03, 'thud']],
      update(t, u, T) {
        const s = (u - SNEEZE) * T, up = ease(span(u, 0.82, 0.88)), lit = span(u, 0.16, 0.55); light.position.set(0, 3.0, K.pz + far * 0.45 * lit); light.intensity = 26 * lit; near.position.set(0.6, 1.7, K.pz - 0.9); near.intensity = 2 + 6 * ease(span(u, 0.03, 0.4)) - 3 * span(s, 0, 0.1) * (1 - span(u, 0.72, 0.78));
        for (let i = 0; i < 24; i++) { const q = s * 1.1 - 0.02 * (i % 6), a = i * 2.4, h = hero.root.position; smoke.put(i, p.set(h.x - 0.1 + (i % 3 - 1) * 0.62 + 0.05 * Math.sin(a + 6 * q), 1.3 + 0.75 * ((q + i / 24) % 1), h.z - 0.42), 0.02 + 0.05 * ((q + i / 24) % 1), s > 0 && u < 0.76 ? 0.55 * (1 - ((q + i / 24) % 1)) : 0); } smoke.end();
        folk.forEach((P, i) => {
          const me = P === hero, out = me || P.puff, back = P.puff ? 0.72 : 0.77, on = u > P.when && !(out && s > 0.05 && u < back) ? 1 : 0, give = arc(u, P.when, P.when + 0.05), pre = me ? ease(span(s, -0.55, -0.12)) : 0, ah = me && s > -0.12 ? Math.exp(-Math.max(0, s) * 4) : 0, relight = P.puff && u > 0.7 ? arc(u, 0.74, 0.8) : 0;
          P.body.rotation.set(me ? -0.32 * pre * (s < -0.12 ? 1 : 0) + 0.62 * ah : 0.03 * Math.sin(t * 1.4 + i), (0.35 * give + 0.5 * relight) * (P.root.position.x > hero.root.position.x ? -1 : 1), 0); nod(P, me && s < -0.12 ? -0.6 * pre : 0.02); if (me && s > -0.08 && u < 0.8) { P.hat.position.y -= 0.17; P.hat.position.z += 0.04; } if (P.puff && s > 0.05 && u < 0.76) { P.body.rotation.y = 0.9 * Math.sign(P.root.position.x - hero.root.position.x); P.body.rotation.x = -0.1; }
          const h = V(0.1, 0.95 + 0.72 * up + (up ? 0.04 * Math.sin(t * 3 + i) : 0), 0.38 - 0.1 * up); hands(P, h, V(-0.1, 1.0, 0.36)); P.candle.position.copy(group.worldToLocal(P.root.localToWorld(h.clone().add(V(0, 0.14, 0.03))))); p.copy(P.candle.position); p.y += 0.16; fl.put(i, p, t + i, on ? 0.34 : 0); p.y += 0.06; halo.put(i, p, 0.34 + 0.03 * Math.sin(t * 9 + i), on ? 0.55 : 0);
        }); fl.end(); halo.end();
      },
    };
  } },
};
