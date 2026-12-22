// "Why does a stone arch not fall down?" (src/sim/howto.js, episode 'arch'): an arch built stone by stone on the mason's table, its wooden
// frame taken away, and the push at its feet.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, puffs, talk, note } from './kit.js';

const N = 11, RI = 1.25, RO = 1.95, FOOT = 2.3, DEEP = 1.1; // voussoirs; inner and outer radius; the height it springs from; its depth
const MID = (N - 1) / 2;

/** One wedge of the ring, already in its place about the arch's centre (0, 0). */
function wedgeGeo(i, gap = 0.012) {
  const a0 = Math.PI * (1 - i / N) - gap, a1 = Math.PI * (1 - (i + 1) / N) + gap, s = new THREE.Shape(), p = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  s.moveTo(...p(RI, a0)); s.lineTo(...p(RO, a0));
  for (let k = 1; k <= 4; k++) s.lineTo(...p(RO, lerp(a0, a1, k / 4)));
  s.lineTo(...p(RI, a1));
  for (let k = 1; k <= 4; k++) s.lineTo(...p(RI, lerp(a1, a0, k / 4)));
  return new THREE.ExtrudeGeometry(s, { depth: DEEP - 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 }).translate(0, 0, -DEEP / 2 + 0.03);
}
const mid = (i) => Math.PI * (1 - (i + 0.5) / N);

export function buildArch({ M, teller }) {
  const T = tableSet(M, { power: 330 }), stones = ['#a89c86', '#9c907a', '#b0a48e', '#938976'].map((c) => std(c, { roughness: 0.95 })), keyM = std('#d9a441', { roughness: 0.85 });
  /** An arch on two piers: { g, stones: [mesh], piers: [group, group], frame }. */
  const arch = (parent, { frame = false } = {}) => {
    const g = group(parent), ring = group(g, 0, FOOT, 0);
    const vs = Array.from({ length: N }, (_, i) => mesh(wedgeGeo(i), i === MID ? keyM : stones[(i * 7) % 4], ring));
    const piers = [-1, 1].map((s) => { const p = group(g, s * (RI + RO) / 2, 0, 0); for (let k = 0; k < 4; k++) mesh(boxGeo(RO - RI + 0.1 * (k === 3) + (k % 2 ? 0.02 : 0), FOOT / 4 - 0.02, DEEP + (k === 3 ? 0.1 : 0)), stones[(k * 3 + s + 1) % 4], p, 0, (k + 0.5) * FOOT / 4, 0); return p; });
    let fr = null;
    if (frame) {
      fr = group(g, 0, FOOT, 0);
      const half = new THREE.Shape(); half.absarc(0, 0, RI - 0.05, 0, Math.PI, false); half.lineTo(-(RI - 0.3), 0); half.absarc(0, 0, RI - 0.3, Math.PI, 0, true); half.closePath();
      for (const z of [-0.42, 0.42]) {
        mesh(new THREE.ExtrudeGeometry(half, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, z - 0.06), M.wood, fr);
        mesh(boxGeo(2 * RI - 0.12, 0.2, 0.14), M.woodDark, fr, 0, 0.08, z); mesh(boxGeo(0.16, RI - 0.2, 0.12), M.woodDark, fr, 0, RI / 2, z);
        for (const s of [-1, 1]) mesh(boxGeo(0.13, 1.15, 0.1), M.woodDark, fr, s * 0.42, 0.48, z).rotation.z = s * 0.75;
      }
      for (let i = 0; i < 15; i++) { const a = Math.PI * (i + 0.5) / 15, m = mesh(boxGeo(0.24, 0.045, DEEP - 0.04), M.wood, fr, (RI - 0.028) * Math.cos(a), (RI - 0.028) * Math.sin(a), 0); m.rotation.z = a - Math.PI / 2; }
      for (const s of [-1, 1]) for (const z of [-0.42, 0.42]) mesh(boxGeo(0.16, FOOT, 0.16), M.woodDark, fr, s * (RI - 0.18), -FOOT / 2, z);
    }
    return { g, ring, stones: vs, piers, frame: fr };
  };
  const rest = (A) => A.stones.forEach((m) => { m.visible = true; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); });
  // stone i let down from above onto the ring: k 0 high .. 1 in its place, along its own middle line
  const lay = (m, i, k) => { m.visible = k > 0; const a = mid(i), o = 3.4 * (1 - ease(k)); m.position.set(0.35 * Math.cos(a) * (1 - k), o, 0.5 * (1 - ease(k)) * 0); m.rotation.z = 0; };

  const a0 = arch(T.set('ask')), a1 = arch(T.set('frame'), { frame: true }), a2 = arch(T.set('wedge'), { frame: true }), a3 = arch(T.set('key'), { frame: true }), a4 = arch(T.set('strike'), { frame: true }), a5 = arch(T.set('push'));
  const dust = puffs(a4.g, { at: V(0, FOOT + 0.4, 0.3), n: 12, r: 1.2, size: 0.3, rise: 0.9, color: '#cbbfa8', opacity: 0.3, key: 'archdust' });
  // the push: arrows down each side and out at the feet; walls that lean on it
  const arrowM = new THREE.MeshBasicMaterial({ color: '#ff6a3d' }), good = new THREE.MeshBasicMaterial({ color: '#8fd06a' });
  const pointer = (parent, mat, l = 0.9) => { const g = group(parent); mesh(boxGeo(l - 0.32, 0.15, 0.06), mat, g, (l - 0.32) / 2, 0, 0).castShadow = false; mesh(new THREE.ConeGeometry(0.21, 0.36, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3), mat, g, l - 0.18, 0, 0).castShadow = false; return g; };
  const runs = Array.from({ length: 8 }, () => pointer(a5.g, arrowM, 0.62)), outs = [-1, 1].map((s) => { const p = pointer(a5.g, arrowM, 1.0); p.rotation.z = s < 0 ? Math.PI : 0; return p; });
  const walls = [-1, 1].map((s) => { const w = group(a5.g); for (let k = 0; k < 5; k++) mesh(boxGeo(0.92 - 0.1 * k, 0.56, DEEP + 0.2), stones[(k + (s > 0 ? 2 : 0)) % 4], w, -s * 0.05 * k, 0.28 + k * 0.57, 0); return w; });
  const pushBack = [-1, 1].map((s) => { const p = pointer(a5.g, good, 0.8); p.rotation.z = s < 0 ? 0 : Math.PI; return p; });

  // ---- the mason's yard: blocks, a mallet, a small arch of wooden wedges on the counter
  const S = tellerSet(M, teller, { dress(b, Z) {
    for (const [x, y, w] of [[-1.7, 0.25, 0.8], [-1.05, 0.22, 0.5], [-1.6, 0.68, 0.6]]) b.add('stone', boxGeo(w, y > 0.5 ? 0.36 : 0.5, 0.5), x, y, Z + 0.45);
    b.add('wood', cylGeo(0.09, 0.09, 0.2, 10), -0.55, 1.0, Z + 0.5); b.add('stoneDark', boxGeo(0.6, 0.9, 0.5), -0.55, 0.45, Z + 0.5);
  } });
  const toy = arch(S.g); toy.g.scale.setScalar(0.105); toy.g.position.set(-0.44, S.top, 0.78);

  const wide = move(V(0.9, 4.2, 13.6), V(0, 2.4, 0), V(-0.3, 3.7, 12.2), V(0, 2.45, 0));
  return {
    ask: {
      group: T.g, phase: 0.2, radius: 9, cam: move(V(1.6, 4.2, 14.6), V(0, 2.5, 0), V(-0.6, 3.6, 12.6), V(0, 2.5, 0)),
      update(t, u) { T.show('ask', t); rest(a0); a0.g.rotation.y = 0.35 - 0.3 * ease(u); },
    },
    teller: S.shot({
      update(t, u) {
        const p = ramp(u, 0.15, 0.32);
        rest(toy);
        talk(S.P, t, { r: V(lerp(0.36, 0.3, p), lerp(1.0, 1.24, p) + 0.02 * Math.sin(t * 6) * p, lerp(0.42, 0.58, p)) });
      },
    }),
    frame: {
      group: T.g, radius: 9, cam: wide,
      update(t, u) {
        T.show('frame', t);
        a1.stones.forEach((m) => { m.visible = false; });
        const k = ramp(u, 0.08, 0.4), bad = u > 0.56;
        a1.frame.position.y = FOOT + 5.5 * (1 - k) + 0.05 * Math.sin(Math.min(1, span(u, 0.4, 0.48)) * Math.PI);
        // what would happen without it: a ghost of the frame, and three stones tumble
        const f = span(u, 0.62, 0.96);
        a1.frame.visible = !bad || u > 0.985 ? !bad : false;
        [3, 5, 7].forEach((i, j) => { const m = a1.stones[i], q = clamp01(f * 1.25 - 0.09 * j), y = -Math.min(2.55 + FOOT - 1.55 + 0.1 * j, 8.5 * q * q); m.visible = bad; m.position.set(0.25 * (j - 1) * q, y, 0.4 * j * q); m.rotation.z = 0; });
      },
      notes: [note('A frame of wood', V(0, FOOT + RI + 0.1, 0.4), 0.38, 0.55), note('Without it...', V(0, FOOT + RO + 0.7, 0), 0.6, 1, { kind: 'bad', free: true })],
      hits: () => [[0.4, 'thud'], [0.86, 'ram']],
    },
    wedge: {
      group: T.g, radius: 9, cam: wide,
      update(t, u) {
        T.show('wedge', t);
        // from both feet up, a pair at a time; the place in the middle stays empty
        a2.stones.forEach((m, i) => { const o = Math.min(i, N - 1 - i); if (i === MID) { m.visible = false; return; } lay(m, i, clamp01((u - 0.05 - o * 0.115 - (i > MID ? 0.04 : 0)) / 0.12)); });
      },
      notes: [note('Wider at the top', V((RO + 0.05) * Math.cos(mid(1)), FOOT + (RO + 0.05) * Math.sin(mid(1)), 0.4), (l) => l.word('wider') + 0.05, (l) => l.word('drop')), note('Held by its neighbours', V((RO + 0.05) * Math.cos(mid(7)), FOOT + (RO + 0.05) * Math.sin(mid(7)), 0.4), (l) => l.word('neighbours'), 1, { kind: 'good' })],
      hits: () => [0, 1, 2, 3, 4].map((o) => [0.05 + o * 0.115 + 0.12, 'chisel']),
    },
    key: {
      group: T.g, radius: 9, cam: move(V(-0.3, 4.6, 11.4), V(0, 3.3, 0), V(0.4, 4.4, 9.4), V(0, 3.5, 0)),
      update(t, u) {
        T.show('key', t); rest(a3);
        const m = a3.stones[MID], k = ramp(u, 0.08, 0.52), tap = u > 0.52 ? 0.05 * Math.exp(-(u - 0.52) * 30) : 0;
        m.position.set(0, 2.9 * (1 - k) + tap, 0);
      },
      notes: [note('The keystone', V(0, FOOT + RO + 0.05, 0.5), 0.5, 1, { kind: 'good' })],
      hits: () => [[0.52, 'thud'], [0.62, 'chisel'], [0.72, 'chisel']],
    },
    strike: {
      group: T.g, radius: 9, cam: move(V(0.8, 4.2, 13.4), V(0, 2.4, 0), V(-0.2, 3.7, 11.8), V(0, 2.5, 0)),
      update(t, u) {
        T.show('strike', t); rest(a4);
        const k = ramp(u, 0.34, 0.6), set = 0.05 * ramp(u, 0.4, 0.46);
        a4.frame.position.set(0, FOOT - 0.35 * ramp(u, 0.3, 0.38), 6.5 * k); a4.frame.visible = k < 0.98;
        a4.stones.forEach((m, i) => { const c = 1 - Math.abs(i - MID) / MID; m.position.y = -set * c; m.position.x = 0.012 * Math.sin(t * 60 + i) * during(u, 0.4, 0.5); });
        dust.at(t, during(u, 0.4, 0.66, 0.08));
      },
      notes: [note('No wood, no glue', V(0, FOOT + 0.55, 0.2), 0.68, 1, { kind: 'good', free: true })],
      hits: () => [[0.36, 'thud'], [0.42, 'ram']],
    },
    push: {
      group: T.g, radius: 9, cam: move(V(0.6, 4.4, 14.8), V(0, 2.4, 0), V(-0.2, 4.0, 15.8), V(0, 2.4, 0)),
      update(t, u) {
        T.show('push', t); rest(a5);
        const lean = 0.05 * ramp(u, 0.28, 0.5) * (1 - ramp(u, 0.64, 0.74)), wallIn = ramp(u, 0.52, 0.68), on = during(u, 0.06, 0.98, 0.05);
        a5.piers.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * lean; });
        a5.stones.forEach((m, i) => { const c = (i - MID) / MID; m.position.set(FOOT * lean * c, -0.12 * lean * 20 * 0.09 * (1 - Math.abs(c)), 0); });
        // the load runs down the ring on both sides
        runs.forEach((g, i) => { const s = i % 2 ? 1 : -1, k = ((i >> 1) / 4 + t * 0.32) % 1, a = Math.PI / 2 - s * k * Math.PI / 2, r = (RI + RO) / 2; g.visible = on > 0.1; g.position.set(r * Math.cos(a), FOOT + r * Math.sin(a), DEEP / 2 + 0.08); g.rotation.z = a - s * Math.PI / 2; g.scale.setScalar(on * Math.min(1, k * 6, (1 - k) * 6)); });
        outs.forEach((p, i) => { const s = i ? 1 : -1; p.visible = u > 0.24 && wallIn < 0.5; p.position.set(s * (RO + 0.12 + 0.12 * Math.sin(t * 5)), FOOT - 0.1, DEEP / 2); });
        walls.forEach((w, i) => { const s = i ? 1 : -1; w.position.set(s * lerp(6, RO + 0.5, wallIn), 0, 0); w.visible = wallIn > 0; });
        pushBack.forEach((p, i) => { const s = i ? 1 : -1; p.visible = u > 0.72; p.position.set(s * (RO + 0.95 + 0.08 * Math.sin(t * 5)), FOOT - 0.4, DEEP / 2 + 0.2); });
      },
      notes: [note('It pushes out', V(0, FOOT + 0.35, 0.2), 0.26, 0.54, { kind: 'bad', free: true }), note('Walls push back', V(0, FOOT + 0.35, 0.2), 0.7, 1, { kind: 'good', free: true })],
      hits: () => [[0.67, 'ram']],
    },
    joke: S.shot({
      update(t, u) {
        // down to look at the little arch, and the knees do not want to come up again
        const down = ramp(u, 0.2, 0.42), stuck = u > 0.5 ? 0.05 * Math.abs(Math.sin((u - 0.5) * 26)) * (1 - ramp(u, 0.86, 1)) : 0;
        rest(toy);
        S.P.root.position.set(0, -0.3 * down + stuck, 0);
        talk(S.P, t, { lean: 0.22 * down, r: V(0.42, 1.27 - 0.03 * stuck, 0.44).add(V(0, 0.02, 0)), l: V(-lerp(0.34, 0.3, down), lerp(0.99, 0.98 + 0.3, down), lerp(0.42, -0.12, down)) });
      },
    }),
    end: S.end(() => rest(toy)),
  };
}
