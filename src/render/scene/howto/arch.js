// "Why does a stone arch not fall down?" (src/sim/howto.js, episode 'arch'): an arch built stone by stone on the mason's table, its wooden
// frame taken away, and the push at its feet.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { legIK } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, puffs, blaze, makeTeller, talk, note, rod } from './kit.js';

const N = 11, RI = 1.25, RO = 1.95, FOOT = 2.3, DEEP = 1.1; // voussoirs; inner and outer radius; the height it springs from; its depth
const MID = (N - 1) / 2, BAR = 1.28, PUSHED = 0.62; // the frame's bar; the share of its way that it is pushed, before the last shove
/** Where the frame is, `out` 0..1 of its way: back under the arch in somebody's hands, then on its own behind the left pier and away. */
const frameAt = (out) => V(-7 * Math.pow(span(out, PUSHED, 1), 1.6), 0, -2.4 * span(out, 0, PUSHED) - 0.9 * span(out, PUSHED, 1));

/** One wedge of the ring, already in its place about the arch's centre (0, 0). */
function wedgeGeo(i, gap = 0.012) {
  const a0 = Math.PI * (1 - i / N) - gap, a1 = Math.PI * (1 - (i + 1) / N) + gap, s = new THREE.Shape(), p = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  s.moveTo(...p(RI, a0)); s.lineTo(...p(RO, a0));
  for (let k = 1; k <= 4; k++) s.lineTo(...p(RO, lerp(a0, a1, k / 4)));
  s.lineTo(...p(RI, a1));
  for (let k = 1; k <= 4; k++) s.lineTo(...p(RI, lerp(a1, a0, k / 4)));
  return new THREE.ExtrudeGeometry(s, { depth: DEEP - 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 }).translate(0, 0, -DEEP / 2 + 0.03);
}
const LATE = 0.7; // seconds from the last shove until the open ring falls
const mid = (i) => Math.PI * (1 - (i + 0.5) / N);

export function buildArch({ M, teller }) {
  const T = tableSet(M, { power: 330, candles: false }), stones = ['#a89c86', '#9c907a', '#b0a48e', '#938976'].map((c) => std(c, { roughness: 0.95 })), keyM = std('#d9a441', { roughness: 0.85 });
  // two torches on the far wall: men and arches here are life-size, no giant candles
  const torches = [-4.2, 4.4].map((x) => { const g = group(T.g, x, 3.6, -12.6); mesh(cylGeo(0.09, 0.06, 1.1, 8), M.woodDark, g, 0, -0.4, 0); mesh(cylGeo(0.2, 0.14, 0.24, 10), M.iron, g, 0, 0.2, 0); const f = blaze(g, { spots: [[0, 0, 0.55], [0.08, 0.03, 0.4]], y: 0.25, power: 85, light: V(0, 0.8, 1.6), key: `torch${x}` }); return f; });
  /** An arch on two piers: { g, stones: [mesh], piers: [group, group], frame }. */
  const arch = (parent, { frame = false } = {}) => {
    const g = group(parent), ring = group(g, 0, FOOT, 0);
    const vs = Array.from({ length: N }, (_, i) => mesh(wedgeGeo(i), i === MID ? keyM : stones[(i * 7) % 4], ring));
    const piers = [-1, 1].map((s) => { const p = group(g, s * (RI + RO) / 2, 0, 0); for (let k = 0; k < 4; k++) mesh(boxGeo(RO - RI + 0.1 * (k === 3) + (k % 2 ? 0.02 : 0), FOOT / 4 - 0.02, DEEP + (k === 3 ? 0.1 : 0)), stones[(k * 3 + s + 1) % 4], p, 0, (k + 0.5) * FOOT / 4, 0); return p; });
    let fr = null;
    if (frame) {
      const pale = std('#b98048', { roughness: 0.85 }); // light wood: seen against the dark wall
      fr = group(g, 0, FOOT, 0);
      const half = new THREE.Shape(); half.absarc(0, 0, RI - 0.05, 0, Math.PI, false); half.lineTo(-(RI - 0.3), 0); half.absarc(0, 0, RI - 0.3, Math.PI, 0, true); half.closePath();
      for (const z of [-0.42, 0.42]) {
        mesh(new THREE.ExtrudeGeometry(half, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, z - 0.06), M.wood, fr);
        mesh(boxGeo(2 * RI - 0.12, 0.2, 0.14), pale, fr, 0, 0.08, z); mesh(boxGeo(0.16, RI - 0.2, 0.12), pale, fr, 0, RI / 2, z);
        for (const s of [-1, 1]) mesh(boxGeo(0.13, 1.15, 0.1), pale, fr, s * 0.42, 0.48, z).rotation.z = s * 0.75;
      }
      for (let i = 0; i < 15; i++) { const a = Math.PI * (i + 0.5) / 15, m = mesh(boxGeo(0.24, 0.045, DEEP - 0.04), M.wood, fr, (RI - 0.028) * Math.cos(a), (RI - 0.028) * Math.sin(a), 0); m.rotation.z = a - Math.PI / 2; }
      for (const s of [-1, 1]) for (const z of [-0.42, 0.42]) mesh(boxGeo(0.16, FOOT, 0.16), pale, fr, s * (RI - 0.18), -FOOT / 2, z);
      mesh(boxGeo(2 * RI - 0.4, 0.13, 0.12), pale, fr, 0, BAR - FOOT, 0.42); // the bar it is pushed by
    }
    return { g, ring, stones: vs, piers, frame: fr };
  };
  const rest = (A) => A.stones.forEach((m) => { m.visible = true; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); });
  // stone i let down from above onto the ring: k 0 high .. 1 in its place, along its own middle line
  const lay = (m, i, k) => { m.visible = k > 0; const a = mid(i), o = 4.4 * (1 - ease(k)); m.position.set(0.35 * Math.cos(a) * (1 - k), o, 0.5 * (1 - ease(k)) * 0); m.rotation.z = 0; };

  const a0 = arch(T.set('ask'), { frame: true }), a1 = arch(T.set('frame'), { frame: true }), a2 = arch(T.set('early'), { frame: true }), a3 = arch(T.set('key'), { frame: true }), a4 = arch(T.set('strike'), { frame: true }), a5 = arch(T.set('push'));
  const mkDust = (g, at, key, o = {}) => puffs(g, { at, n: 16, r: 1.3, size: 0.32, rise: -1.3, color: '#cbbfa8', opacity: 0.34, key, ...o });
  const dust = mkDust(a4.g, V(0, FOOT + 1.3, 0.5), 'archdust'), dust0 = mkDust(a0.g, V(0, FOOT + 1.3, 0.5), 'archdust0'), dust1 = mkDust(a1.g, V(0, 0.2, 0.5), 'archdust1', { rise: 0.9 });
  const dust5 = puffs(a2.g, { at: V(0, 0.5, 0.9), n: 26, r: 1.7, size: 0.75, rise: 1.7, color: '#cbbfa8', opacity: 0.42, speed: 0.4, key: 'archdust5' });
  // where the ten stones end when the middle is open: [stone, x, layer], in the order they fall
  const PILE = [[4, -0.76, 0], [6, 0.76, 0], [3, -0.02, 0], [7, 0.72, 1], [2, -0.72, 1], [8, 0.02, 1], [1, -0.4, 2], [9, 0.4, 2], [0, -0.42, 3], [10, 0.38, 3]];
  // the frame stands on four wedges; knocked out, it comes down by their height, is pushed back and shoved away behind the left pier
  const LIFT = 0.24, chocks = (parent) => [-1, 1].flatMap((s) => [-0.42, 0.42].map((z) => { const m = mesh(boxGeo(0.34, LIFT, 0.22), M.wood, parent, s * (RI - 0.18), LIFT / 2, z); m.userData.p = m.position.clone(); return m; })), w0 = chocks(a0.g), w4 = chocks(a4.g);
  const take = (A, ch, u, { knock, away, gone, sink }) => {
    const out = span(u, away, gone), d = LIFT * (1 - ramp(u, knock, knock + 0.02));
    A.frame.position.copy(frameAt(out)).add(V(0, FOOT + d, 0)); A.frame.visible = out < 1;
    ch.forEach((m, i) => { const f = span(u, knock, knock + 0.1), p = m.userData.p; m.position.set(p.x * (1 - 0.35 * f), p.y + 0.5 * Math.sin(Math.PI * f), p.z + (0.9 + 0.35 * (i % 3)) * f); m.rotation.set(0, 1.7 * f * (i % 2 ? 1 : -1), Math.PI * f); });
    // the joints are open by a finger until the wood is gone; then the crown sinks and they close
    const s = ramp(u, sink, sink + 0.07), jolt = during(u, sink, sink + 0.14, 0.02);
    A.stones.forEach((m, i) => { m.visible = true; m.rotation.set(0, 0, 0); m.position.set(0.012 * jolt * Math.sin(u * 420 + i * 2), LIFT * Math.sin(mid(i)) * (1 - s) + 0.008 * jolt * Math.sin(u * 510 + i), 0); });
  };
  // the mason in person, under the arch: keys [[u, x, z, yaw], ...]
  const Mn = makeTeller(M, teller), mallet = group(T.g); T.g.add(Mn.root); Mn.root.scale.setScalar(1.08);
  const Ap = makeTeller(M, { job: 'apprentice', level: 0 }), apC = Ap.tunic.color.clone(), DUST = new THREE.Color('#b5a98f'); T.g.add(Ap.root); { const cap = std('#5e4128', { roughness: 0.95 }); Ap.hat.traverse((o) => { if (o.isMesh) o.material = cap; }); }
  mesh(cylGeo(0.022, 0.026, 0.42, 8), M.wood, mallet, 0, 0.1, 0); mesh(cylGeo(0.09, 0.1, 0.22, 12).rotateX(Math.PI / 2), M.wood, mallet, 0, 0.34, 0);
  const show = (name, t) => { T.show(name, t); torches.forEach((f) => f.at(t, 1)); Mn.root.visible = Ap.root.visible = mallet.visible = false; };
  const mason = (t, u, keys, { fear = 0, glad = 0, knock = 0, ready = 0, shake = 0, hop = 0, tool = false, push = 0, step = 0, who: W = Mn } = {}) => {
    let i = keys.findIndex((k) => k[0] > u); if (i < 0) i = keys.length; const a = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i)], k = ramp(u, a[0], Math.max(a[0] + 1e-3, b[0])), d = Math.hypot(b[1] - a[1], b[2] - a[2]), go = d > 0.1 ? 4 * k * (1 - k) : 0;
    W.root.visible = true; mallet.visible = tool; W.root.position.set(lerp(a[1], b[1], k) + 0.01 * shake * Math.sin(t * 50), hop, lerp(a[2], b[2], k)); W.root.rotation.set(0, lerp(a[3], b[3], k), 0);
    // arms: resting, the mallet low at the wedge, over the head in fear, up in the air when it stands
    const q = step ? 0.9 * step : go, ph = step ? t * 9 : k * d * 7, arm = (s) => V(s * 0.36, 0.85, 0.16).lerp(V(s * 0.3, s > 0 ? lerp(1.15, 0.42, knock) : 0.75, s > 0 ? lerp(0.35, 0.55, knock) : 0.4), ready).lerp(V(s * 0.3, BAR / 1.08, 0.56), push).lerp(V(s * 0.17, 1.62, 0.36), fear).lerp(V(s * 0.52, 1.72 + 0.05 * Math.sin(t * 9), 0.1), glad).add(V(s * 0.1 * Math.sin(Math.PI * fear), 0, 0.42 * Math.sin(Math.PI * fear) * (1 - glad) + 0.2 * Math.sin(Math.PI * glad))); /* (up in front, not past the shoulders) */
    talk(W, t, { r: arm(1), l: arm(-1), lean: 0.55 * ready * (0.6 + 0.4 * knock) + 0.35 * fear, on: 0.4 });
    W.body.position.y = 0.61 - 0.17 * fear - 0.08 * ready; legIK(W, [[-0.1, 0.2 * q * Math.sin(ph)], [0.1, -0.2 * q * Math.sin(ph)]]);
    talk(W, t, { r: arm(1), l: arm(-1), lean: 0.55 * ready * (0.6 + 0.4 * knock) + 0.35 * fear, on: 0.4 });
    T.g.updateWorldMatrix(true, true); mallet.position.copy(T.g.worldToLocal(W.r.hand.getWorldPosition(V()))); mallet.rotation.set(lerp(0.5, 1.9, knock), W.root.rotation.y, 0, 'YXZ');
  };
  // one wedge as tall as a man between two neighbours: their sides meet in one point under the table
  const wd = T.set('wedge'), HW = 1.9, TOP = 1.0, BOT = 0.6, APEX = BOT * HW / (TOP - BOT), TILT = 2 * Math.atan((TOP - BOT) / HW), Y0 = 1.9;
  const wedge = (parent, mat) => { const sh = new THREE.Shape(); sh.moveTo(-BOT, 0); sh.lineTo(BOT, 0); sh.lineTo(TOP, HW); sh.lineTo(-TOP, HW); sh.closePath(); return mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 1 }).translate(0, APEX, -0.6), mat, parent); };
  const big = group(wd); wedge(big, stones[2]).position.y = Y0 - APEX;
  const nbs = [-1, 1].map((s) => { const g = group(wd), r = group(g, 0, Y0 - APEX, 0); r.rotation.z = -s * (TILT + 0.025); wedge(r, stones[s > 0 ? 1 : 3]); const r2 = group(g, 0, Y0 - APEX, 0); r2.rotation.z = -s * 2 * (TILT + 0.025); wedge(r2, stones[0]); mesh(boxGeo(1.5, 1.34, 1.4), stones[s > 0 ? 0 : 1], g, s * 2.0, 0.67, 0); return g; });
  const barM = new THREE.MeshBasicMaterial({ color: '#ffd35a' }), bars = group(big); for (const [w, y] of [[TOP, Y0 + HW - 0.12], [BOT, Y0 + 0.12]]) { mesh(boxGeo(2 * w - 0.12, 0.05, 0.03), barM, bars, 0, y, 0.68).castShadow = false; for (const s of [-1, 1]) mesh(boxGeo(0.05, 0.22, 0.03), barM, bars, s * (w - 0.06), y, 0.68).castShadow = false; }
  const dust2 = mkDust(wd, V(0, 2.0, 0.6), 'wedgedust', { rise: 0.8 });
  // the push: arrows down each side and out at the feet; walls that lean on it
  const arrowM = new THREE.MeshBasicMaterial({ color: '#ff6a3d' }), good = new THREE.MeshBasicMaterial({ color: '#8fd06a' });
  const pointer = (parent, mat, l = 0.9) => { const g = group(parent); mesh(boxGeo(l - 0.32, 0.15, 0.06), mat, g, (l - 0.32) / 2, 0, 0).castShadow = false; mesh(new THREE.ConeGeometry(0.21, 0.36, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3), mat, g, l - 0.18, 0, 0).castShadow = false; return g; };
  const runs = Array.from({ length: 8 }, () => pointer(a5.g, arrowM, 0.62)), outs = [-1, 1].map((s) => { const p = pointer(a5.g, arrowM, 1.0); p.rotation.z = s < 0 ? Math.PI : 0; return p; });
  const walls = [-1, 1].map((s) => { const w = group(a5.g); if (s > 0) { // the arm: a tower outside, and a slope of stones from it up to the ring's haunch
    for (let k = 0; k < 4; k++) mesh(boxGeo(0.7, 0.52, 0.9), stones[(k * 3 + 1) % 4], w, 3.05, 0.26 + k * 0.53, 0);
    const p = V(2.95, 2.0, 0), q = V(RO - 0.05, 3.05, 0), l = p.distanceTo(q), an = Math.atan2(q.y - p.y, q.x - p.x); for (let k = 0; k < 4; k++) mesh(boxGeo(l / 4 - 0.02, 0.36, 0.6), stones[(k * 3) % 4], w, lerp(p.x, q.x, (k + 0.5) / 4), lerp(p.y, q.y, (k + 0.5) / 4), 0).rotation.z = an;
    return w; } for (let k = 0; k < 5; k++) mesh(boxGeo(0.92 - 0.1 * k, 0.56, DEEP + 0.2), stones[(k + (s > 0 ? 2 : 0)) % 4], w, -s * 0.05 * k, 0.28 + k * 0.57, 0); return w; });
  const pushBack = [-1, 1].map((s) => { const p = pointer(a5.g, good, 0.8); p.rotation.z = s < 0 ? 0 : Math.PI; return p; });

  // ---- the mason's yard: blocks, a mallet, a small arch of wooden wedges on the counter
  const S = tellerSet(M, teller, { dress(b, Z) {
    for (const [x, y, w] of [[-1.7, 0.25, 0.8], [-1.05, 0.22, 0.5], [-1.6, 0.68, 0.6]]) b.add('stone', boxGeo(w, y > 0.5 ? 0.36 : 0.5, 0.5), x, y, Z + 0.45);
    b.add('wood', cylGeo(0.09, 0.09, 0.2, 10), -0.55, 1.0, Z + 0.5); b.add('stoneDark', boxGeo(0.6, 0.9, 0.5), -0.55, 0.45, Z + 0.5);
  } });
  const toy = arch(S.g); toy.g.scale.setScalar(0.13); toy.g.position.set(-0.37, S.top, 0.6); const stick = rod(S.g, M.wood, 0.011); const kneeL = new THREE.PointLight('#ffd2a0', 0, 0, 2); kneeL.position.set(1.5, 0.7, 3.4); S.g.add(kneeL); mesh(boxGeo(16, 0.06, 12), M.woodDark, S.g, 0, -0.11, 5); const stand = (y = 0.61) => { S.P.body.position.y = y; legIK(S.P, [[-0.1, 0], [0.1, 0]]); };

  const down = pointer(wd, arrowM, 0.95); down.rotation.z = -Math.PI / 2; const sides = [-1, 1].map((s) => { const p = pointer(wd, good, 0.95); p.rotation.z = s < 0 ? 0 : Math.PI; return p; });
  const wide = move(V(0.9, 4.2, 13.6), V(0, 2.4, 0), V(-0.3, 3.7, 12.2), V(0, 2.45, 0));
  return {
    ask: { // one that fell, for a second; then the wood goes, the stones drop a hand's width, and stay
      flash: [{ of: 'early', at: (l) => l.word('away'), before: -1.0, lasts: 1.15 }, {}], group: T.g, phase: 0.2, radius: 9, cam: move(V(1.5, 4.1, 12.9), V(0, 3.0, 0), V(-0.4, 3.6, 11.4), V(0, 3.0, 0)),
      update(t, u) {
        show('ask', t); take(a0, w0, u, { knock: -1, away: 0, gone: 0.6, sink: 0.62 }); dust0.at(t, during(u, 0.6, 1.2, 0.06));
        const fear = 1 - ramp(u, 0.76, 0.84), glad = ramp(u, 0.82, 0.92);
        mason(t, u, [[0, 0, 0.2, 0]], { fear, glad, shake: during(u, 0.6, 0.76, 0.04) });
      },
      hits: () => [[0.62, 'ram']],
    },
    teller: S.shot({
      update(t, u, line) {
        // the stick's end taps a joint on "mortar", then goes round the little arch on "shape", from one foot over the top to the other
        const p = ramp(u, 0, 0.12), w = line.word('the', 1), J = Math.PI * (1 - 7 / N), a = lerp(J, Math.PI * 0.97, ramp(u, w - 0.1, w)) - 0.94 * Math.PI * ramp(u, w + 0.02, 0.97), tap = 0.05 * Math.abs(Math.sin(t * 7)) * (1 - ramp(u, w - 0.12, w - 0.06)), C = V(-0.37, S.top + FOOT * 0.13, 0.685 + tap), r = 0.208, tip = C.clone().add(V(r * Math.cos(a), r * Math.sin(a), 0));
        kneeL.intensity = 0; rest(toy); S.P.root.position.set(0, 0, 0); S.P.root.rotation.y = 0; stand();
        talk(S.P, t, { r: V(0.36, 1.0, 0.42), l: V(-0.2, 1.0, 0.42).lerp(V(0.0 + 0.12 * (tip.x + 0.37), 1.16 + 0.25 * (tip.y - 1.3), 0.6), p), turn: -0.1 * p });
        const h = S.hand('l', V(0, 0, 0.05)), d = tip.clone().sub(h).normalize(); stick.m.visible = true; stick.set(h.clone().addScaledVector(d, -0.1), tip);
      },
    }),
    frame: { // the wood comes down between the piers, then the stones from both feet up; the middle stays open
      group: T.g, radius: 9, cam: wide,
      update(t, u, line) {
        show('frame', t);
        const at = line.word('frame'), l0 = line.word('lay'), k = ramp(u, 0, at + 0.02), gap = (0.94 - l0) / 5;
        a1.frame.position.set(0, FOOT + 5.5 * (1 - k), 0);
        a1.stones.forEach((m, i) => { const o = Math.min(i, N - 1 - i); if (i === MID) m.visible = false; else lay(m, i, clamp01((u - l0 + 0.03 - o * gap - (i > MID ? 0.012 : 0)) / 0.09)); });
        dust1.at(t, during(u, at, at + 0.2, 0.05));
        mason(t, u, [[0, -1.9, 1.5, 0.7], [1, -1.9, 1.5, 0.9]], { glad: 0.55 * during(u, l0 - 0.05, 1.2, 0.08) });
      },
      notes: [note('A frame of wood', V(0, FOOT + RI + 0.1, 0.4), (l) => l.word('frame'), (l) => l.word('lay') - 0.02)],
      hits: (l) => [[l.word('frame') + 0.02, 'thud'], ...[0, 1, 2, 3, 4].map((o) => [Math.min(0.98, l.word('lay') + 0.06 + o * (0.94 - l.word('lay')) / 5), 'chisel'])],
    },
    wedge: { // one stone, taller than a man: it falls between its neighbours and jams
      group: T.g, radius: 9, cam: move(V(1.0, 4.4, 12.6), V(0, 2.9, 0), V(-0.3, 3.8, 10.6), V(0, 2.75, 0)),
      update(t, u, line) {
        show('wedge', t);
        const drop = line.word('drop'), f = span(u, drop - 0.03, drop + 0.05), j = drop + 0.05, press = Math.max(0, Math.sin((u - j) * 34)) * ramp(u, j + 0.05, j + 0.1), nb = line.word('neighbours');
        big.position.set(0, 1.55 * (1 - f * f) + 0.05 * Math.sin(t * 1.8) * (1 - f) + 0.05 * Math.exp(-(u - j) * 40) * (u > j ? 1 : 0), 0); big.rotation.y = 0.35 * Math.sin(t * 1.2) * (1 - ramp(u, drop - 0.12, drop - 0.03));
        bars.visible = u > line.word('wider') - 0.02 && u < drop - 0.04;
        down.visible = u > j + 0.04; down.position.set(0, 5.35 - 0.16 * press, 0.2); nbs.forEach((g, i) => { g.position.x = (i ? 1 : -1) * 0.02 * press; });
        sides.forEach((p, i) => { const s = i ? 1 : -1; p.visible = u > nb; p.position.set(s * (1.75 + 0.07 * Math.sin(t * 5)), 3.05, 1.0); });
        dust2.at(t, during(u, j - 0.02, j + 0.3, 0.06));
      },
      notes: [note('Wide', () => big.position.clone().add(V(0, 3.85, 0.6)), (l) => l.word('wider'), (l) => l.word('drop') - 0.04), note('Narrow', () => big.position.clone().add(V(0, 1.85, 0.6)), (l) => l.word('wider') + 0.04, (l) => l.word('drop') - 0.04, { down: true }), note('Stuck', V(0, 3.0, 0.9), (l) => l.word('neighbours') + 0.02, 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('drop') + 0.05, 'ram']],
    },
    early: { // the apprentice cannot wait: the wood goes with the middle still open, and down it all comes
      group: T.g, radius: 9, cam: move(V(1.0, 3.6, 12.6), V(0, 2.4, 0), V(-0.1, 2.9, 10.6), V(0, 2.1, 0)),
      update(t, u, line, d) {
        show('early', t);
        const go = line.word('and') - 0.01, off = line.word('away'), fall = off + LATE / d, last = fall + 1.25 / d;
        const out = span(u, go, go + (off - go) / PUSHED), pushing = u > go && u < off, held = 1.08 + frameAt(Math.min(out, PUSHED)).z; a2.frame.position.copy(frameAt(out)).add(V(0, FOOT, 0)); a2.frame.visible = out < 1;
        PILE.forEach(([i, x, y], n) => {
          const m = a2.stones[i], al = mid(i), r = (RI + RO) / 2, side = x > 0 ? 1 : -1, f = span((u - fall) * d, 0.07 * n, 0.07 * n + 0.62), hop = 0.1 * Math.sin(Math.PI * span((u - fall) * d, 0.07 * n + 0.62, 0.07 * n + 0.8)), q = f * f;
          const phi = ((side > 0 ? 0 : Math.PI) - al + side * Math.PI / (2 * N) * 0.9 + 0.12 * (rand01('pile', i) - 0.5)) * f, cx = lerp(r * Math.cos(al), x, Math.min(1, f * 1.4)), cy = lerp(FOOT + r * Math.sin(al), 0.25 + 0.47 * y, q) + hop;
          m.visible = true; m.position.set(cx - r * Math.cos(al + phi), cy - FOOT - r * Math.sin(al + phi), 0.14 * (rand01('pile', i, 'z') - 0.5) * f + (n % 2 ? 0.75 : -0.45) * Math.sin(Math.PI * f)); m.rotation.z = phi; // to the front and to the back by turns, clear of one another
        });
        { const m = a2.stones[MID], r = (RI + RO) / 2; m.visible = true; m.position.set(1.62, 0.36 - FOOT - r, 1.55); m.rotation.z = 0; } // the stone that was forgotten
        dust5.at(t, 1.5 * during(u, fall + 0.25 / d, 1.4, 0.06));
        const boom = ramp(u, fall + 0.3 / d, fall + 0.5 / d);
        Ap.tunic.color.copy(apC).lerp(DUST, 0.8 * ramp(u, fall + 0.5 / d, last));
        mason(t, u, [[0, 0.9, 1.3, -0.2], [go - 0.14, 0.9, 1.3, -0.5], [go - 0.02, 0, 1.08, -Math.PI], ...(pushing ? [[u, 0, held, -Math.PI], [1, 0, held, -Math.PI]] : u >= off ? [[off, 0, held, -Math.PI], [off + 0.12 / d, 0, held, 0], [off + (LATE + 0.1) / d, -0.1, 1.45, 0], [1, -0.1, 1.45, 0.1]] : [])], { who: Ap, step: pushing ? 1 : 0, push: during(u, go - 0.04, off + 0.02, 0.02), glad: during(u, off + 0.25 / d, fall + 0.3 / d, 0.04), fear: boom, hop: 0.07 * Math.abs(Math.sin(t * 8)) * (1 - ramp(u, go - 0.15, go)) + 0.22 * Math.sin(Math.PI * span(u, fall + 0.3 / d, fall + 0.62 / d)), shake: during(u, fall + 0.3 / d, 1.2, 0.05) });
      },
      notes: [note('One is missing', V(0, FOOT + RO + 0.05, 0.4), (l) => l.word('missing') - 0.06, (l) => l.word('and'), { kind: 'bad' })],
      hits: (l, d) => { const f = l.word('away') + LATE / d; return [[l.word('and'), 'thud'], [f + 0.62 / d, 'ram'], [f + 0.85 / d, 'thud'], [f + 1.1 / d, 'thud'], [f + 1.3 / d, 'chisel']].map(([x, k]) => [Math.min(0.99, x), k]); },
    },
    key: {
      group: T.g, radius: 9, cam: move(V(-0.3, 4.2, 12.4), V(0, 2.9, 0), V(0.4, 4.4, 11.0), V(0, 3.1, 0)),
      update(t, u, line) {
        show('key', t);
        // ten stones wait on the wood; the one in the middle comes down on its name
        const at = line.word('keystone');
        a3.stones.forEach((m, i) => { if (i !== MID) { m.visible = true; m.position.set(0, 0, 0); m.rotation.z = 0; } });
        mason(t, u, [[0, -1.25, 1.5, 0.8], [1, -1.15, 1.5, 0.6]], { glad: ramp(u, at, at + 0.12) });
        const m = a3.stones[MID], k = ramp(u, 0.12, at + 0.02), tap = u > at + 0.02 ? 0.05 * Math.exp(-(u - at - 0.02) * 30) : 0;
        m.visible = true; m.position.set(0, 1.7 * (1 - k) + 0.05 * Math.sin(t * 2) * (1 - k) + tap, 0);
      },
      notes: [note('The keystone', V(0, FOOT + RO + 0.05, 0.5), (l) => l.word('keystone'), 1, { kind: 'good' })],
      hits: (l) => { const at = l.word('keystone'); return [[at + 0.02, 'thud'], [at + 0.12, 'chisel'], [at + 0.2, 'chisel']]; },
    },
    strike: { // the climax: two knocks, the wood drops and goes, the mason walks under and ducks; the stones sink, the joints close, and it stands
      group: T.g, radius: 9, cam: move(V(1.3, 3.4, 12.2), V(0, 2.3, 0), V(-0.2, 2.7, 9.9), V(0, 2.1, 0)),
      update(t, u, line) {
        show('strike', t);
        const k1 = line.word('scary'), k2 = line.word('part'), sink = line.word('settles') + 0.03, up = line.word('stands');
        const s0 = Math.max(k2 + 0.07, line.word('we')), off = line.word('away') + 0.02, s1 = s0 + (off - s0) / PUSHED, pushing = u > s0 && u < off, held = 1.08 + frameAt(Math.min(span(u, s0, s1), PUSHED)).z; take(a4, w4, u, { knock: k2, away: s0, gone: s1, sink }); dust.at(t, during(u, sink - 0.03, sink + 0.34, 0.04));
        const hit = (k) => Math.max(0, 1 - Math.abs(u - k) / 0.035);
        mason(t, u, [[0, -0.2, 1.3, -1.0], [k1 - 0.1, -0.45, 1.15, -2.2], [k2 + 0.02, -0.45, 1.15, -2.2], [s0, 0, 1.08, -Math.PI], ...(pushing ? [[u, 0, held, -Math.PI], [1, 0, held, -Math.PI]] : u >= off ? [[off, 0, held, -Math.PI], [off + 0.04, 0, held, 0], [up, 0, held, 0], [up + 0.14, 0, 0.3, 0]] : [])], { step: pushing ? 1 : 0, push: during(u, s0 - 0.02, off + 0.01, 0.015), knock: Math.max(hit(k1), hit(k2)), ready: during(u, k1 - 0.1, k2 + 0.05, 0.05), fear: during(u, sink - 0.06, up, 0.05), glad: ramp(u, up + 0.04, up + 0.16), shake: during(u, sink, sink + 0.12, 0.02), tool: u < k2 + 0.05 });
      },
      notes: [note('No wood, no glue', V(0, FOOT + RO + 0.55, 0.2), (l) => l.word('stands') + 0.02, 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('scary'), 'chisel'], [l.word('part'), 'thud'], [l.word('settles') + 0.04, 'ram']],
    },
    push: {
      group: T.g, radius: 9, cam: move(V(0.6, 4.4, 15.2), V(0.2, 2.4, 0), V(0.2, 4.0, 17.4), V(0.45, 2.4, 0)),
      update(t, u, line) {
        show('push', t); rest(a5);
        // the wall comes to the left foot, the arm to the right one, each on its word
        const inn = [line.word('walls'), line.word('arm')].map((w) => ramp(u, w - 0.1, w + 0.03)), lean = inn.map((k) => 0.05 * ramp(u, 0.26, 0.42) * (1 - ramp(k, 0.8, 1))), on = during(u, 0.06, 0.98, 0.05);
        a5.piers.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * lean[i]; });
        a5.stones.forEach((m, i) => { const c = (i - MID) / MID, l = lean[c > 0 ? 1 : 0]; m.position.set(FOOT * l * c, -0.2 * l * (1 - Math.abs(c)), 0); });
        // the load runs down the ring on both sides
        runs.forEach((g, i) => { const s = i % 2 ? 1 : -1, k = ((i >> 1) / 4 + t * 0.32) % 1, a = Math.PI / 2 - s * k * Math.PI / 2, r = (RI + RO) / 2; g.visible = on > 0.1; g.position.set(r * Math.cos(a), FOOT + r * Math.sin(a), DEEP / 2 + 0.08); g.rotation.z = a - s * Math.PI / 2; g.scale.setScalar(on * Math.min(1, k * 6, (1 - k) * 6)); });
        outs.forEach((p, i) => { const s = i ? 1 : -1; p.visible = u > 0.24 && inn[i] < 0.3; p.position.set(s * (RO + 0.12 + 0.12 * Math.sin(t * 5)), FOOT - 0.1, DEEP / 2); });
        walls.forEach((w, i) => { const s = i ? 1 : -1; w.position.set(s * lerp(6, i ? 0 : RO + 0.5, inn[i]), 0, 0); w.visible = inn[i] > 0; });
        pushBack.forEach((p, i) => { const s = i ? 1 : -1; p.visible = inn[i] >= 1; p.position.set(s * (RO + (i ? 1.0 : 0.95) + 0.08 * Math.sin(t * 5)), i ? 3.05 : FOOT - 0.4, DEEP / 2 + 0.2); });
      },
      notes: [note('It pushes out', V(0, FOOT + 0.35, 0.2), (l) => l.word('out') - 0.03, (l) => l.word('walls') - 0.03, { kind: 'bad', free: true }), note('A thick wall', V(-RO - 0.35, 3.15, 0.5), (l) => l.word('walls') + 0.02, (l) => l.word('push') - 0.02), note('A stone arm', V(RO + 0.85, 3.75, 0.5), (l) => l.word('arm') + 0.02, (l) => l.word('push') - 0.02), note('They push back', V(0, FOOT + 0.35, 0.2), (l) => l.word('push'), 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('walls') + 0.03, 'ram'], [l.word('arm') + 0.03, 'ram']],
    },
    joke: S.shot({ // in front of the counter, so that the knees show
      cam: move(V(1.5, 1.0, 6.2), V(0.1, 0.72, 0.6), V(1.3, 0.95, 5.5), V(0.1, 0.62, 0.6), 40),
      notes: [note('Creak!', V(0.72, 0.34, 1.95), (l) => l.word('knees'), 1, { kind: 'bad' })],
      hits: (l) => [[l.word('knees'), 'chisel']],
      update(t, u) {
        kneeL.intensity = 7; stick.m.visible = false;
        // down to look at the little arch, and the knees do not want to come up again
        const down = ramp(u, 0.12, 0.34), stuck = u > 0.48 ? 0.07 * Math.abs(Math.sin((u - 0.48) * 20)) : 0, y = 0.61 - 0.24 * down + stuck;
        rest(toy);
        S.P.root.position.set(0.15, 0, 1.45); S.P.root.rotation.y = 0.95;
        const pose = { lean: 0.5 * down, r: V(0.36, 1.0, 0.2).lerp(V(0.2, 0.58 + stuck, 0.52), down), l: V(-0.36, 1.0, 0.2).lerp(V(-0.2, 0.58 + stuck, 0.52), down), turn: 0.12 * Math.sin(t * 9) * (stuck > 0.02 ? 1 : 0) };
        talk(S.P, t, pose); stand(y); talk(S.P, t, pose); S.P.head.rotation.x = S.P.hat.rotation.x = -0.42 * down; // the face stays up, toward us
      },
    }),
    end: S.end(() => { kneeL.intensity = 0; stick.m.visible = false; rest(toy); stand(); }),
  };
}
