// "Why did doctors put leeches on sick people?" (src/sim/howto.js, episode 'leech'): four jars for the four juices on a balance, a leech as long
// as an arm on a figure of wood (no wound, no blood), and a mended wooden hand today.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, talk, note } from './kit.js';

const JUICES = [['Blood', '#a01410'], ['Phlegm', '#a9b596'], ['Yellow bile', '#cf8e08'], ['Black bile', '#120e16']];

/** A leech: its back end at the origin, reaching along +x; pose(path, fat): path(k) -> point, fat 0 hungry .. 1 full. */
function leech(parent) {
  const RINGS = 40, SEG = 14, geo = new THREE.PlaneGeometry(1, 1, SEG, RINGS), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const a = (p.getX(i) + 0.5) * Math.PI * 2, up = Math.sin(a); c.set(up > 0.2 ? '#4a5230' : '#7b7f4a').multiplyScalar(0.85 + 0.3 * (Math.round((p.getY(i) + 0.5) * RINGS) % 2)); if (Math.abs(up - 0.55) < 0.22) c.set('#a8642c'); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = Array.from({ length: p.count }, (_, i) => [(p.getX(i) + 0.5) * Math.PI * 2, p.getY(i) + 0.5]);
  const m = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, envMapIntensity: 1.6, side: THREE.DoubleSide }), parent), Z = V(0, 0, 1);
  m.frustumCulled = false;
  return { m, pose(path, fat = 0, r = 0.17) {
    uv.forEach(([a, k], i) => {
      const o = path(k), q = path(Math.min(1, k + 0.02)), b = path(Math.max(0, k - 0.02)), d = q.sub(b).normalize(), n = V().crossVectors(Z, d).normalize(), s = V().crossVectors(d, n);
      const w = r * (1 + 1.1 * fat) * Math.pow(Math.max(0, Math.sin(Math.PI * clamp01(0.06 + 0.9 * k))), 0.55) * (1 - 0.45 * k * (1 - 0.4 * fat));
      o.addScaledVector(n, Math.sin(a) * w * 0.85).addScaledVector(s, Math.cos(a) * w * 1.15);
      p.setXYZ(i, o.x, o.y, o.z);
    });
    p.needsUpdate = true; geo.computeVertexNormals();
  } };
}

/** A jar of glass with something in it: level(k) fills it. */
function jar(M, parent, color, { h = 1.7, r = 0.52 } = {}) {
  const g = group(parent), glass = new THREE.MeshStandardMaterial({ color: '#dcebef', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.13, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  const prof = [[0, 0.03], [r, 0.03], [r, h * 0.72], [r * 0.62, h * 0.88], [r * 0.62, h * 0.97], [r * 0.74, h]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = mesh(new THREE.LatheGeometry(prof, 36), glass, g); shell.castShadow = false; shell.renderOrder = 3;
  const inn = mesh(cylGeo(r * 0.94, r * 0.94, 1, 32).translate(0, 0.5, 0), std(color, { roughness: 0.25, emissive: color, emissiveIntensity: 0.3 }), g, 0, 0.06, 0);
  mesh(cylGeo(r * 0.6, r * 0.56, 0.2, 20), M.wood, g, 0, h + 0.04, 0);
  return { g, h, level(k) { inn.scale.y = Math.max(0.01, k * h * 0.66); }, inn, shell };
}

export function buildLeech({ M, teller }) {
  const T = tableSet(M, { power: 290 }), wood = std('#c79a63', { roughness: 0.55 }), seam = std('#8a6238', { roughness: 0.7 }), brass = std('#b98a3a', { roughness: 0.4, metalness: 0.5, envMapIntensity: 3 });
  const linen = std('#c4bdae', { roughness: 1 });
  /** The wooden arm lying along x, the hand at +x, its upper side at y 1. */
  const ARM = [[0, -3.4], [0.62, -3.3], [0.72, -2.2], [0.66, -0.6], [0.46, 1.0], [0.4, 1.35], [0, 1.4]];
  const skin = (x) => { const i = Math.max(1, ARM.findIndex(([, y]) => y >= x)), [a, ya] = ARM[i - 1], [b, yb] = ARM[i]; return 0.32 + a + (b - a) * (x - ya) / (yb - ya); }; // the height of its upper side at x
  const arm = (parent) => {
    const g = group(parent, 0, 1, 0);
    mesh(new THREE.LatheGeometry(ARM.map(([x, y]) => new THREE.Vector2(x, y)), 32).rotateZ(-Math.PI / 2), wood, g, 0, -0.68, 0);
    mesh(new THREE.SphereGeometry(0.42, 20, 14), seam, g, 1.45, -0.7, 0);
    mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.72, 0.3, 0.6), wood, g, 2.2, -0.72, 0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) mesh(new THREE.CapsuleGeometry(0.13, 0.36, 6, 12).rotateZ(Math.PI / 2), wood, g, 2.95 + j * 0.55, -0.74 - 0.05 * j, -0.4 + i * 0.27);
    const th = mesh(new THREE.CapsuleGeometry(0.14, 0.5, 6, 12).rotateZ(Math.PI / 2), wood, g, 2.35, -0.66, 0.66); th.rotation.y = -0.6;
    return g;
  };
  // the leech along the arm: its tail holds at x a, its mouth at x b, a hump between
  const crawl = (a, b, hump) => (k) => { const x = lerp(a, b, k); return V(x, skin(x) + 0.09 + hump * Math.sin(Math.PI * k), 0); };

  const askS = T.set('ask'); arm(askS); const l0 = leech(askS);
  const ju = T.set('humours'), J = JUICES.map(([, c], i) => { const j = jar(M, ju, c); j.g.position.set((i % 2 ? 0.95 : -0.95), i < 2 ? 2.75 : 0, i < 2 ? -0.7 : 0.5); return j; });
  mesh(boxGeo(4.0, 0.16, 1.4), M.wood, ju, 0, 2.66, -0.7); for (const s of [-1, 1]) mesh(boxGeo(0.16, 2.6, 1.3), M.woodDark, ju, s * 1.85, 1.3, -0.7);

  // ---- the balance: a cross of four pans that tips when the blood is too much
  const ba = T.set('balance'), post = mesh(cylGeo(0.11, 0.17, 4.2, 14), brass, ba, 0, 2.1, 0); post.castShadow = true;
  mesh(cylGeo(1.0, 1.2, 0.24, 28), M.woodDark, ba, 0, 0.12, 0);
  const beam = group(ba, 0, 4.2, 0), pans = [0, 1, 2, 3].map((i) => { const j = jar(M, ba, JUICES[i][1], { h: 1.05, r: 0.36 }), dish = mesh(new THREE.LatheGeometry([[0, 0], [0.45, 0.02], [0.62, 0.14], [0.66, 0.13], [0.46, -0.04], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 28), brass, ba); return { j, dish, ropes: [0, 1, 2].map(() => mesh(cylGeo(0.012, 0.012, 1, 5), brass, ba)) }; });
  mesh(boxGeo(3.1, 0.13, 0.13), brass, beam); mesh(boxGeo(0.13, 0.13, 2.4), brass, beam); mesh(new THREE.SphereGeometry(0.2, 16, 12), brass, beam);
  const ENDS = [V(-1.5, 0, 0), V(1.5, 0, 0), V(0, 0, 1.15), V(0, 0, -1.15)];
  // a carved head, its cheeks red with fever
  /** A wooden head on a stand, a face cut into it. */
  const headOf = (parent) => {
    const g = group(parent), dark = std('#4a321c', { roughness: 0.9 });
    mesh(new THREE.SphereGeometry(1, 36, 28).scale(0.95, 1.2, 1.0), wood, g, 0, 2.6, 0); mesh(cylGeo(0.42, 0.5, 1.0, 20), wood, g, 0, 1.2, -0.1); mesh(cylGeo(0.95, 1.05, 0.22, 28), M.woodDark, g, 0, 0.6, -0.1); mesh(cylGeo(0.2, 0.2, 0.6, 12), M.woodDark, g, 0, 0.3, -0.1);
    const nose = mesh(new THREE.ConeGeometry(0.2, 0.62, 4).rotateY(Math.PI / 4), wood, g, 0, 2.62, 1.02); nose.rotation.x = -0.18;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.1, 14, 10), dark, g, s * 0.34, 2.86, 0.86); const b = mesh(boxGeo(0.34, 0.06, 0.08), dark, g, s * 0.34, 3.1, 0.83); b.rotation.z = -s * 0.25; mesh(new THREE.SphereGeometry(0.2, 14, 10).scale(0.5, 1.1, 0.8), wood, g, s * 0.95, 2.6, 0); }
    const mouth = mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 20, Math.PI), dark, g, 0, 2.02, 0.86);
    const cheeks = [-1, 1].map((s) => { const m = mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: '#d8432f', transparent: true, opacity: 0 }), g, s * 0.52, 2.45, 0.86); m.rotation.y = s * 0.55; m.castShadow = false; return m; });
    return { g, mouth, cheeks };
  };
  const sm = T.set('small'), HD = headOf(sm), l1 = leech(sm), lancet = group(sm); // the knife is too big for a nose
  mesh(boxGeo(0.34, 1.9, 0.05).translate(0, 0.95, 0), std('#a9b2bb', { roughness: 0.3, metalness: 0.6, envMapIntensity: 3 }), lancet); mesh(cylGeo(0.14, 0.16, 1.5, 12).translate(0, -0.7, 0), M.woodDark, lancet);

  // ---- the bite: the mouth seen large first, then the leech drinks and lets go
  const bi = T.set('bite'); arm(bi); const l2 = leech(bi), mouthS = group(bi, -0.2, 4.7, 0.2);
  mesh(new THREE.TorusGeometry(0.95, 0.3, 14, 44), std('#6d6a3c', { roughness: 0.3 }), mouthS); mesh(new THREE.CircleGeometry(0.95, 40), std('#3a1e1c', { roughness: 0.5 }), mouthS, 0, 0, -0.1);
  const jaws = [0, 1, 2].map((i) => { const j = group(mouthS); j.rotation.z = (i * 2 * Math.PI) / 3 + Math.PI / 2; const b = group(j, 0.42, 0, 0.08); mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.34, 0.12, 0.2), std('#e9dfd0', { roughness: 0.3 }), b); for (let k = 0; k < 9; k++) mesh(new THREE.ConeGeometry(0.022, 0.1, 5).rotateX(Math.PI / 2), std('#ffffff'), b, -0.26 + k * 0.065, 0, 0.18 - 0.1 * ((k - 4) / 4) ** 2); return b; });

  // ---- it did not work: the four jars go back on the shelf, crossed out one by one
  const wr = T.set('wrong'), W = JUICES.map(([, c], i) => { const j = jar(M, wr, c); j.g.position.set((i % 2 ? 0.95 : -0.95), i < 2 ? 2.75 : 0, i < 2 ? -0.7 : 0.5); return j; });
  mesh(boxGeo(4.0, 0.16, 1.4), M.wood, wr, 0, 2.66, -0.7); for (const s of [-1, 1]) mesh(boxGeo(0.16, 2.6, 1.3), M.woodDark, wr, s * 1.85, 1.3, -0.7);
  const cross = W.map((j, i) => { const g = group(wr), m = new THREE.MeshBasicMaterial({ color: '#e2452f' }); g.position.copy(j.g.position).add(V(0, 0.8, 0.62)); const bars = [1, -1].map((s) => { const b = mesh(boxGeo(1.5, 0.16, 0.03), m, g); b.rotation.z = s * 0.8; b.castShadow = false; return b; }); return { g, bars, i }; });

  // ---- today: a clean cloth, a wooden hand with one finger tied back on, a leech at its tip
  const td = T.set('today'), H = group(td, 0, 0.35, 0);
  mesh(boxGeo(5.4, 0.08, 6.2), linen, td, 0, 0.04, 0.2);
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(1.0, 1.15, 0.34), wood, H, 0, 1.6, 0); mesh(cylGeo(0.48, 0.6, 1.3, 24).scale(1, 1, 0.62), wood, H, 0, 0.35, 0);
  const tips = [[-0.72, 2.55, 0.2, 0.85], [-0.26, 2.75, 0.06, 1.05], [0.24, 2.72, -0.06, 0.98], [0.68, 2.5, -0.2, 0.75]].map(([x, y, a, l]) => { const f = group(H, x, y, 0); f.rotation.z = a; for (let j = 0; j < 2; j++) { mesh(new THREE.CapsuleGeometry(0.2 - 0.02 * j, l * 0.42, 8, 16), wood, f, 0, l * (0.25 + 0.62 * j), 0); mesh(new THREE.SphereGeometry(0.17, 14, 10), seam, f, 0, l * (0.56 + 0.6 * j) - 0.02, 0).visible = j === 0; } return f; });
  const thumb = group(H, 0.95, 1.5, 0.1); thumb.rotation.z = -0.85; for (let j = 0; j < 2; j++) mesh(new THREE.CapsuleGeometry(0.22, 0.42, 8, 16), wood, thumb, 0, 0.25 + 0.6 * j, 0);
  for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.215, 0.055, 8, 24).rotateX(Math.PI / 2), linen, tips[1], 0, 0.42 + 0.09 * i, 0);
  const l3 = leech(tips[1]), pulse = Array.from({ length: 5 }, () => { const m = mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: '#e2452f', depthTest: false, transparent: true, opacity: 0.85 }), H); m.castShadow = false; m.renderOrder = 6; return m; });

  // ---- the physician's room: jars on the counter
  const S = tellerSet(M, teller, { dress(b, Z) { for (let i = 0; i < 4; i++) b.add(['clay', 'clothRed', 'clothBlue', 'clothIvory'][i], cylGeo(0.07, 0.09, 0.2, 12), 0.5 + i * 0.36, 1.68, Z + 0.18); b.add('woodDark', boxGeo(0.7, 1.7, 0.4), -1.3, 0.85, Z + 0.25); } });
  const pot = jar(M, S.g, '#5d8a94', { h: 0.36, r: 0.11 }), wee = leech(S.g);
  pot.level(0.75); pot.inn.material.transparent = true; pot.inn.material.opacity = 0.45; pot.inn.material.depthWrite = false; pot.inn.castShadow = false;
  const swim = (at, t) => { pot.g.position.copy(at); wee.pose((k) => V(at.x + 0.045 * Math.sin(k * 5 + t * 3), at.y + 0.06 + 0.17 * k, at.z + 0.03 * Math.cos(k * 4 + t * 2)), 0.1, 0.016); };

  const shelf = move(V(0.7, 4.2, 13.2), V(0, 2.35, 0), V(-0.3, 3.8, 12.0), V(0, 2.4, 0)), names = (a) => JUICES.map(([n], i) => note(n, V(i % 2 ? 0.95 : -0.95, (i < 2 ? 2.75 : 0) + 1.95, i < 2 ? -0.1 : 1.1), (l) => a + 0.13 * i, 1, { free: true }));
  return {
    ask: {
      group: T.g, phase: 0.2, radius: 8, cam: move(V(1.6, 4.4, 9.4), V(0.1, 1.4, 0), V(0.4, 3.8, 8.0), V(0, 1.4, 0)),
      update(t, u) { T.show('ask', t); const s = 0.5 + 0.5 * Math.sin(t * 2.6), x = -1.5 + 1.3 * u; l0.pose(crawl(x - 0.2 + 0.5 * s, x + 1.5, 0.55 * s + 0.05), 0.15, 0.2); },
    },
    teller: S.shot({
      update(t, u) { const up = ramp(u, 0.1, 0.3); talk(S.P, t, { l: V(-0.34, lerp(1.0, 1.2, up), 0.5), r: V(0.36, 1.0 + 0.16 * ramp(u, 0.5, 0.65), 0.46) }); swim(S.hand('l', V(0, 0.02, 0.1)), t); },
    }),
    humours: { group: T.g, radius: 9, cam: shelf, update(t, u) { T.show('humours', t); J.forEach((j, i) => { j.level(ramp(u, 0.36 + 0.13 * i, 0.5 + 0.13 * i) + 0.02 * Math.sin(t * 3 + i)); }); }, notes: names(0.4), hits: () => [0.4, 0.53, 0.66, 0.79].map((x) => [x, 'chisel']) },
    balance: {
      group: T.g, radius: 9, cam: move(V(1.0, 5.2, 13.4), V(0, 2.9, 0), V(-0.3, 4.7, 11.8), V(0, 2.8, 0)),
      update(t, u) {
        T.show('balance', t);
        const more = ramp(u, 0.38, 0.6), less = ramp(u, 0.84, 0.98), k = more * (1 - less), tilt = 0.3 * k + 0.02 * Math.sin(t * 1.7);
        beam.rotation.set(0, 0, tilt);
        pans.forEach(({ j, dish, ropes }, i) => {
          const end = ENDS[i].clone().applyEuler(beam.rotation).add(V(0, 4.2, 0)), low = end.clone().add(V(0, -2.0, 0));
          dish.position.copy(low); j.g.position.copy(low).add(V(0, 0.0, 0)); j.level(i ? 0.55 : 0.55 + 0.42 * k);
          ropes.forEach((r, q) => { const a = q * 2.094 + 0.5, f = low.clone().add(V(0.6 * Math.cos(a), 0.12, 0.6 * Math.sin(a))), d = end.clone().sub(f); r.position.copy(f).addScaledVector(d, 0.5); r.scale.y = d.length(); r.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
        });
      },
      notes: [note('In balance: well', V(0, 5.0, 0), 0.06, 0.36, { kind: 'good', free: true }), note('Too much blood', () => pans[0].j.g.position.clone().add(V(0.3, 1.2, 0.3)), 0.56, 0.84, { kind: 'bad' })],
    },
    small: {
      group: T.g, radius: 8, cam: move(V(2.6, 3.6, 9.6), V(0, 2.5, 0.2), V(2.0, 3.2, 8.0), V(0.1, 2.5, 0.4)),
      update(t, u) {
        T.show('small', t);
        const k = ramp(u, 0.04, 0.2) * (1 - ramp(u, 0.4, 0.52)), inn = ramp(u, 0.54, 0.74);
        HD.mouth.rotation.z = 0; HD.g.rotation.y = 0.3 + 0.05 * Math.sin(t * 26) * k; HD.g.rotation.x = -0.05 * k;
        lancet.position.set(lerp(3.4, 1.15, k), 1.5, 2.1); lancet.rotation.set(0, 0, 0.55); lancet.visible = k > 0.01;
        const o = V(0.42, 2.45, 1.38), s = V(lerp(3.2, 0.42, inn), lerp(4.6, 2.45, inn), 1.38);
        l1.m.visible = u > 0.52;
        l1.pose((q) => s.clone().add(V(0.02 + 0.85 * (1 - q) ** 1.4, 0.85 * Math.sin((1 - q) * 1.7) * 0.7 + 0.06 * Math.sin(t * 4 + q * 5), 0.05)), 0.05, 0.1);
      },
      notes: [note('Too big', () => lancet.position.clone().add(V(-0.7, 1.4, 0)), 0.18, 0.42, { kind: 'bad' }), note('Just right', V(1.0, 3.2, 1.4), 0.76, 1, { kind: 'good' })],
    },
    bite: {
      group: T.g, radius: 8, cam: (u) => { const k = ramp(u, 0.3, 0.46); return { pos: V(lerp(0.4, 1.4, k), lerp(5.0, 4.0, k), lerp(8.2, 9.2, k)), look: V(lerp(-0.2, 0.1, k), lerp(4.3, 1.6, k), 0), fov: 42 }; },
      update(t, u) {
        T.show('bite', t);
        mouthS.visible = u < 0.47;
        jaws.forEach((b, i) => { b.rotation.x = 0; b.position.x = 0.42 + 0.09 * Math.sin(t * 7 + i * 0.4); });
        const fat = ramp(u, 0.46, 0.8), off = ramp(u, 0.86, 0.98);
        l2.pose((k) => { const p = crawl(-1.3, 0.55, 0.5 * (1 - 0.7 * fat))(k); p.y += 0.1 * fat; return p.lerp(V(lerp(-1.4, 0.6, k), 0.28, 2.0), off); }, fat, 0.19);
      },
      notes: [note('Three tiny jaws', V(-0.2, 6.05, 0.2), 0.05, 0.3), note('Full: it lets go', V(-0.4, 2.2, 0.3), 0.82, 1, { kind: 'good', free: true })],
    },
    wrong: {
      group: T.g, radius: 9, cam: shelf,
      update(t, u) { T.show('wrong', t); W.forEach((j) => j.level(0.9)); cross.forEach(({ bars, i }) => bars.forEach((b, q) => { const k = ramp(u, 0.4 + 0.12 * i + 0.03 * q, 0.45 + 0.12 * i + 0.03 * q); b.visible = k > 0; b.scale.x = Math.max(0.01, k); })); },
      hits: () => [0.42, 0.54, 0.66, 0.78].map((x) => [x, 'chisel']),
    },
    today: {
      group: T.g, radius: 8, phase: 0.2, cam: move(V(1.6, 4.0, 11.2), V(0, 2.5, 0), V(0.4, 4.0, 9.0), V(-0.1, 2.8, 0)),
      update(t, u) {
        T.show('today', t);
        const k = ramp(u, 0.02, 0.15);
        l3.m.visible = k > 0;
        l3.pose((q) => V(0.1 + 1.0 * (1 - q) + 1.4 * (1 - k), 1.35 + 0.42 * Math.sin((1 - q) * 2.4) + 1.2 * (1 - k) + 0.03 * Math.sin(t * 3 + q * 4), 0.24), 0.35 * ramp(u, 0.3, 0.9), 0.1);
        pulse.forEach((m, i) => { const f = (i / 5 + t * 0.4) % 1, on = ramp(u, 0.18, 0.27); m.visible = on > 0; m.position.copy(V(-0.05, 0.6, 0.3)).lerp(V(-0.34, 4.0, 0.25), f); m.scale.setScalar(on * Math.min(1, f * 6, (1 - f) * 6)); });
      },
      notes: [note('Sewn back on', V(-0.34, 4.35, 0.3), (l) => l.word('sewn') - 0.03, 1), note('Blood keeps flowing', V(-0.2, 1.2, 0.5), (l) => l.word('blood'), (l) => l.word('help'), { kind: 'good', down: true })],
    },
    joke: S.shot({
      update(t, u) {
        // the jar held out over the counter, toward whoever is next
        const out = ramp(u, 0.42, 0.62);
        talk(S.P, t, { l: V(lerp(-0.34, -0.06, out), lerp(1.12, 1.24, out), lerp(0.46, 0.6, out)), r: V(lerp(0.36, 0.5, out), lerp(1.0, 1.4, out), 0.4), lean: 0.08 * out });
        swim(S.hand('l', V(0, 0.02, 0.1)), t * (1 + out));
      },
    }),
    end: S.end((t) => swim(V(-0.5, S.top, 0.72), t)),
  };
}
