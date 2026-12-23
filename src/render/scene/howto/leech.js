// "Why did doctors put leeches on sick people?" (src/sim/howto.js, episode 'leech'): four jars for the four juices on a balance, a leech as long
// as an arm on a figure of wood (no wound, no blood), and a mended wooden hand today.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, talk, note } from './kit.js';

const JUICES = [['Blood', '#5e0404'], ['Phlegm', '#a9b596'], ['Yellow bile', '#cf8e08'], ['Black bile', '#030204']];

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
  const g = group(parent), glass = new THREE.MeshStandardMaterial({ color: '#dcebef', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.16, envMapIntensity: 1.9, depthWrite: false, side: THREE.DoubleSide });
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
  const crawl = (a, b, hump) => (k) => { const x = lerp(a, b, k); return V(x, skin(x) + 0.09 - 0.06 * k ** 4 + hump * Math.sin(Math.PI * k), 0); };

  const ju = T.set('humours'), J = JUICES.map(([, c], i) => { const j = jar(M, ju, c); j.g.position.set((i % 2 ? 0.95 : -0.95), i < 2 ? 2.75 : 0, i < 2 ? -0.7 : 0.5); return j; });
  mesh(boxGeo(4.0, 0.16, 1.4), M.wood, ju, 0, 2.66, -0.7); for (const s of [-1, 1]) mesh(boxGeo(0.16, 2.6, 1.3), M.woodDark, ju, s * 1.85, 1.3, -0.7);

  // ---- the balance: a cross of four pans that tips when the blood is too much
  const ba = T.set('balance'), post = mesh(cylGeo(0.11, 0.17, 4.2, 14), brass, ba, 0, 2.1, 0); post.castShadow = true;
  mesh(cylGeo(1.0, 1.2, 0.24, 28), M.woodDark, ba, 0, 0.12, 0);
  const beam = group(ba, 0, 4.2, 0), pans = [0, 1, 2, 3].map((i) => { const j = jar(M, ba, JUICES[i][1], { h: 1.05, r: 0.36 }), dish = mesh(new THREE.LatheGeometry([[0, 0], [0.45, 0.02], [0.62, 0.14], [0.66, 0.13], [0.46, -0.04], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 28), brass, ba); return { j, dish, ropes: [0, 1, 2].map(() => mesh(cylGeo(0.012, 0.012, 1, 5), brass, ba)) }; });
  mesh(boxGeo(3.1, 0.13, 0.13), brass, beam); mesh(boxGeo(0.13, 0.13, 2.4), brass, beam); mesh(new THREE.SphereGeometry(0.2, 16, 12), brass, beam);
  const sip = leech(ba); // it drinks at the jar of blood
  const TURN = 0.45, ENDS = [V(-1.5, 0, 0), V(1.5, 0, 0), V(0, 0, 1.15), V(0, 0, -1.15)];
  // a carved head, its cheeks red with fever
  /** A wooden head on a stand, a face cut into it. */
  const headOf = (parent) => {
    const g = group(parent), dark = std('#4a321c', { roughness: 0.9 });
    mesh(new THREE.SphereGeometry(1, 36, 28).scale(0.95, 1.2, 1.0), wood, g, 0, 2.6, 0); mesh(cylGeo(0.42, 0.5, 1.0, 20), wood, g, 0, 1.2, -0.1); mesh(cylGeo(0.95, 1.05, 0.22, 28), M.woodDark, g, 0, 0.6, -0.1); mesh(cylGeo(0.2, 0.2, 0.6, 12), M.woodDark, g, 0, 0.3, -0.1);
    const nose = mesh(new THREE.ConeGeometry(0.17, 0.6, 4).rotateY(Math.PI / 4), wood, g, 0, 2.72, 1.02); nose.rotation.x = -0.18; mesh(new THREE.SphereGeometry(0.17, 16, 12), wood, g, 0, 2.46, 1.1); for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.11, 14, 10), wood, g, s * 0.14, 2.43, 1.04); mesh(new THREE.SphereGeometry(0.045, 12, 8), dark, g, s * 0.1, 2.38, 1.13); }
    const brows = []; for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.1, 14, 10), dark, g, s * 0.34, 2.86, 0.86); const b = mesh(boxGeo(0.34, 0.06, 0.08), dark, g, s * 0.34, 3.1, 0.83); b.rotation.z = -s * 0.25; brows.push(b); mesh(new THREE.SphereGeometry(0.2, 14, 10).scale(0.5, 1.1, 0.8), wood, g, s * 0.95, 2.6, 0); }
    // the mouth wide open: lips, the dark inside, gums and teeth above and below
    const mouth = group(g, 0, 1.9, 0); mesh(new THREE.SphereGeometry(1, 28, 18).scale(0.56, 0.42, 0.22), wood, mouth, 0, 0, 0.76); mesh(new THREE.TorusGeometry(0.4, 0.06, 10, 40).scale(1, 0.72, 1), seam, mouth, 0, 0, 0.97); mesh(new THREE.CircleGeometry(0.4, 36).scale(1, 0.72, 1), std('#2a0f0d', { roughness: 1 }), mouth, 0, 0, 0.985).castShadow = false;
    const gumM = std('#c4524c', { roughness: 0.35 }), toothM = std('#d8cfb4', { roughness: 0.4 });
    for (const s of [1, -1]) { const gum = mesh(new THREE.TorusGeometry(0.3, 0.085, 10, 28, Math.PI * 0.8).rotateZ(Math.PI * 0.1).scale(1, 0.66 * s, 0.7), gumM, mouth, 0, s * 0.0, 1.0); gum.material.side = THREE.DoubleSide; for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.095; mesh(boxGeo(0.08, 0.085, 0.05), toothM, mouth, x, s * (0.115 - 0.18 * x * x), 1.02); } }
    const smile = mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 28, Math.PI * 0.7).rotateZ(-Math.PI * 0.85), dark, g, 0, 2.2, 0.9); smile.visible = false; const cheeks = [-1, 1].map((s) => { const m = mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: '#d8432f', transparent: true, opacity: 0 }), g, s * 0.52, 2.45, 0.86); m.rotation.y = s * 0.55; m.castShadow = false; return m; });
    return { g, mouth, cheeks, well(on) { mouth.visible = !on; smile.visible = on; brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (on ? -0.08 : 0.25); }); } };
  };
  const fever = headOf(ba); fever.g.scale.setScalar(0.5); fever.g.position.set(0.15, 0.1, 2.5);
  const sm = T.set('small'), HD = headOf(sm), l1 = leech(HD.g), lancet = group(sm); // the knife is too big for a mouth
  { const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(-0.42, 0.9); s.quadraticCurveTo(-0.4, 1.35, -0.1, 1.6); s.quadraticCurveTo(0.42, 1.2, 0.36, 0); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 1 }), std('#a9b2bb', { roughness: 0.3, metalness: 0.6, envMapIntensity: 3, side: THREE.DoubleSide }), lancet); }
  mesh(cylGeo(0.1, 0.12, 0.9, 12).translate(0, -0.42, 0), M.woodDark, lancet); mesh(new THREE.SphereGeometry(0.27, 18, 14).scale(1, 1.15, 1), std('#d9a883', { roughness: 0.8 }), lancet, 0, -0.55, 0.03); { const sl = mesh(cylGeo(0.4, 0.26, 2.4, 18), std('#4a5a68', { roughness: 0.95 }), lancet, 0, -1.85, 0); sl.rotation.z = 0; }
  const pinc = group(HD.g), OUT = V(0.8, 0.5, 0.35).normalize(); pinc.quaternion.setFromUnitVectors(V(0, 1, 0), OUT); for (const s of [-1, 1]) { const b = mesh(boxGeo(0.035, 1.15, 0.07), brass, pinc, s * 0.09, 0.5, 0); b.rotation.z = -s * 0.1; } mesh(new THREE.SphereGeometry(0.27, 18, 14).scale(1, 1.15, 1), std('#d9a883', { roughness: 0.8 }), pinc, 0, 1.15, 0.03); mesh(cylGeo(0.26, 0.4, 2.4, 18), std('#4a5a68', { roughness: 0.95 }), pinc, 0, 2.45, 0);
  // the way of the leech: down the cheek, over the lip, to the gum
  const WAY = new THREE.CatmullRomCurve3([[0.97, 2.72, 0.24], [0.87, 2.34, 0.55], [0.72, 2.06, 0.72], [0.52, 1.93, 0.94], [0.3, 1.99, 1.13], [0.05, 2.12, 1.12]].map((p) => V(...p)));

  // ---- the bite: the mouth seen large first, then the leech drinks and lets go
  const bi = T.set('bite'); arm(bi); const l2 = leech(bi), mouthS = group(bi, -0.2, 4.7, 0.2);
  mesh(new THREE.TorusGeometry(0.95, 0.3, 14, 44), std('#6d6a3c', { roughness: 0.3 }), mouthS); mesh(new THREE.CircleGeometry(0.95, 40), std('#3a1e1c', { roughness: 0.5 }), mouthS, 0, 0, -0.1);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, -0.1), V(0, -0.15, -1.0), V(0, -1.3, -2.1), V(0, -4.0, -2.6), V(0, -9, -2.8), V(0, -17, -3)]), 160, 1.02, 40), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, envMapIntensity: 1.6 }), mouthS); { const tg = mouthS.children.at(-1).geometry, n = tg.attributes.uv.count, col = new Float32Array(n * 3), c = new THREE.Color(); for (let i = 0; i < n; i++) { const a = tg.attributes.uv.getY(i), ring = Math.round(tg.attributes.uv.getX(i) * 160) % 4 < 2; c.set('#5c5a34').multiplyScalar(ring ? 1.12 : 0.6); if ([0.1, 0.4].some((x) => Math.abs(a - x) < 0.05)) c.set('#a8642c').multiplyScalar(ring ? 1 : 0.7); col.set([c.r, c.g, c.b], i * 3); } tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); } // the leech it belongs to, reared up
  const jaws = [0, 1, 2].map((i) => { const j = group(mouthS); j.rotation.z = (i * 2 * Math.PI) / 3 + Math.PI / 2; const b = group(j, 0.42, 0, 0.08); mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.34, 0.12, 0.2), std('#b98a80', { roughness: 0.3 }), b); for (let k = 0; k < 9; k++) mesh(new THREE.ConeGeometry(0.034, 0.17, 5).rotateX(Math.PI / 2), std('#e6e0d2'), b, -0.26 + k * 0.065, 0, 0.23 - 0.1 * ((k - 4) / 4) ** 2); return b; });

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
  const thread = std('#1f2733', { roughness: 0.9 }); mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 28).rotateX(Math.PI / 2), std('#9a3a2a', { roughness: 0.8 }), tips[1], 0, 0.5, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, st = mesh(new THREE.CapsuleGeometry(0.019, 0.15, 4, 8), thread, tips[1], 0.212 * Math.sin(a), 0.5, 0.212 * Math.cos(a)); st.rotation.set(0, a, 0.35, 'YXZ'); } // the seam and its stitches
  const TIP = new THREE.CatmullRomCurve3([V(0.12, 0.66, 0.32), V(0.08, 0.92, 0.38), V(0.02, 1.2, 0.33), V(-0.02, 1.36, 0.08)]); // up the finger, the mouth over its tip
  const tipM = std('#5c4a86', { roughness: 0.55 }), tipRed = new THREE.Color('#d98a66'); tips[1].children[2].material = tipM; const l3 = leech(tips[1]); l3.m.material.transparent = true; l3.m.renderOrder = 7; const pulse = Array.from({ length: 6 }, () => { const m = mesh(new THREE.SphereGeometry(0.036, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff5a40', depthTest: false, transparent: true, opacity: 0.95 }), tips[1]); m.castShadow = false; m.renderOrder = 8; return m; });

  // ---- the physician's room: jars on the counter
  const S = tellerSet(M, teller, { dress(b, Z) { for (let i = 0; i < 4; i++) b.add(['clay', 'clothRed', 'clothBlue', 'clothIvory'][i], cylGeo(0.07, 0.09, 0.2, 12), 0.5 + i * 0.36, 1.68, Z + 0.18); b.add('woodDark', boxGeo(0.7, 1.7, 0.4), -1.3, 0.85, Z + 0.25); } });
  const pot = jar(M, S.g, '#5d8a94', { h: 0.36, r: 0.11 }), wee = leech(S.g);
  pot.level(0.75); pot.inn.material.transparent = true; pot.inn.material.opacity = 0.42; pot.inn.material.color.set('#3f7f94'); pot.inn.material.emissiveIntensity = 0.1; pot.shell.material.color.set('#6fa596'); pot.shell.material.opacity = 0.3; for (const [y, q, w] of [[0.02, 0.112, 0.009], [0.26, 0.11, 0.004], [0.35, 0.076, 0.008]]) mesh(new THREE.TorusGeometry(q, w, 8, 32).rotateX(Math.PI / 2), std('#4f8576', { roughness: 0.2, envMapIntensity: 2 }), pot.g, 0, y, 0).castShadow = false; wee.m.material.color.set('#5a5a48'); wee.m.renderOrder = 5; wee.m.material.transparent = true; wee.m.material.envMapIntensity = 0.6; /* seen through the glass */ pot.inn.material.depthWrite = false; pot.inn.castShadow = false;
  const swim = (at, t) => { pot.g.position.copy(at); wee.pose((k) => V(at.x + 0.045 * Math.sin(k * 5 + t * 3), at.y + 0.06 + 0.17 * k, at.z + 0.03 * Math.cos(k * 4 + t * 2)), 0.1, 0.027); };

  const shelf = move(V(0.7, 4.2, 13.2), V(0, 1.85, 0), V(-0.3, 3.8, 12.0), V(0, 1.9, 0)), names = (a) => JUICES.map(([n], i) => note(n, V(i % 2 ? 0.95 : -0.95, (i < 2 ? 2.75 : 0) + 1.95, i < 2 ? -0.1 : 1.1), (l) => a + 0.13 * i, 1, { free: true }));
  return {
    ask: { flash: [{ of: 'small', at: (l) => l.word('little'), before: -0.5, lasts: 1.3 }, { of: 'bite', at: () => 0, before: 0 }] },
    teller: S.shot({
      update(t, u) { const up = ramp(u, 0.1, 0.3); talk(S.P, t, { l: V(lerp(-0.34, -0.41, up), lerp(1.0, 1.16, up), 0.54), r: V(0.36, 1.0 + 0.16 * ramp(u, 0.5, 0.65), 0.46) }); swim(S.hand('l', V(0, 0.02, 0.1)), t); },
    }),
    humours: { group: T.g, radius: 9, cam: shelf, update(t, u) { T.show('humours', t); J.forEach((j, i) => { j.level(ramp(u, 0.36 + 0.13 * i, 0.5 + 0.13 * i) + 0.02 * Math.sin(t * 3 + i)); }); }, notes: names(0.4), hits: () => [0.4, 0.53, 0.66, 0.79].map((x) => [x, 'chisel']) },
    balance: {
      group: T.g, radius: 9, cam: move(V(1.0, 5.0, 14.2), V(0, 2.2, 0), V(-0.3, 4.6, 12.8), V(0, 2.1, 0)),
      update(t, u, line) {
        T.show('balance', t); fever.well(u < line.word('fever') - 0.03 || u > 0.95); fever.cheeks.forEach((m) => { m.material.opacity = 0.85 * ramp(u, 0.36, 0.5) * (1 - ramp(u, 0.86, 0.99)); });
        const more = ramp(u, 0.38, 0.6), less = ramp(u, 0.84, 0.98), come = ramp(u, line.word('so') - 0.05, line.word('some') + 0.02), k = more * (1 - less), tilt = 0.3 * k + 0.02 * Math.sin(t * 1.7);
        beam.rotation.set(0, TURN, tilt, 'ZYX'); // seen a little from the side, so that no jar hides another
        pans.forEach(({ j, dish, ropes }, i) => {
          const end = ENDS[i].clone().applyEuler(beam.rotation).add(V(0, 4.2, 0)), low = end.clone().add(V(0, -2.0, 0));
          dish.position.copy(low); j.g.position.copy(low).add(V(0, 0.0, 0)); j.level(i ? 0.55 : 0.55 + 0.42 * k);
          if (!i) { const J0 = j.g.position; sip.m.visible = come > 0; sip.pose((q) => V(J0.x + 0.16 + 0.05 * Math.sin(q * 4 + t * 2), J0.y + 0.12 + 0.62 * q * come + 0.02, J0.z + 0.42 + 0.06 * less), less, 0.075); }
          ropes.forEach((r, q) => { const a = q * 2.094 + 0.5, f = low.clone().add(V(0.6 * Math.cos(a), 0.12, 0.6 * Math.sin(a))), d = end.clone().sub(f); r.position.copy(f).addScaledVector(d, 0.5); r.scale.y = d.length(); r.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
        });
      },
      notes: [note('In balance: well', V(0, 5.0, 0), 0.06, (l) => l.word('fever') - 0.03, { kind: 'good', free: true }), note('Too much blood', () => pans[0].j.g.position.clone().add(V(0.1, 1.2, 0.2)), 0.56, 0.84, { kind: 'bad' })],
    },
    small: {
      group: T.g, radius: 8, cam: move(V(2.4, 3.0, 9.2), V(0.25, 2.35, 0.2), V(2.0, 2.4, 6.6), V(0.3, 2.2, 0.4)),
      update(t, u, line) { // the blade comes to the lips and stops, the head says no; then the leech is brought in pincers and crawls in to the gum
        T.show('small', t);
        const no = line.word('nose'), lit = line.word('little'), k = ramp(u, -0.04, line.word('gums') - 0.06) * (1 - ramp(u, no + 0.02, no + 0.1)), come = ramp(u, lit - 0.06, lit + 0.07), free = ramp(u, line.word('reaches') - 0.02, line.word('reaches') + 0.08), inn = ramp(u, line.word('reaches') - 0.03, line.word('knife', 1)), far = OUT.clone().multiplyScalar(3.2 * (1 - come)), poke = Math.max(0, Math.sin(t * 7)) * k; HD.g.rotation.y = 0.3 + 0.05 * Math.sin(t * 26) * k; HD.g.rotation.x = -0.05 * k;
        lancet.position.set(lerp(4.4, 2.28, k) - 0.06 * poke, 1.86 + 0.62 * ramp(u, no - 0.07, no + 0.01), 1.75); lancet.rotation.set(0, 0.25, 1.48); lancet.visible = k > 0.01; l1.m.visible = come > 0; pinc.visible = come > 0 && free < 1;
        const step = 0.5 + 0.5 * Math.sin(inn * 26), s1 = lerp(0.84, 1, inn), hump = 0.13 * step * during(inn, 0.02, 0.98, 0.05);
        l1.pose((q) => { const p = WAY.getPoint(clamp01(s1 - (0.42 - 0.09 * step * during(inn, 0.02, 0.98, 0.05)) * (1 - q))), n = p.clone().sub(V(0, p.y, 0)).normalize(); return p.addScaledVector(n, 0.05 + hump * Math.sin(Math.PI * q) + 0.015 * Math.sin(t * 3 + q * 5)).add(far); }, 0.1 + 0.25 * ramp(u, line.word('knife', 1), 1), 0.085);
        pinc.position.copy(WAY.getPoint(0.84 - 0.42)).add(far).addScaledVector(OUT, -0.08 + 3 * free);
      },
      notes: [note('Too big', () => lancet.position.clone().add(V(-0.75, 0.25, 0)), (l) => l.word('gums') - 0.06, (l) => l.word('nose') + 0.05, { kind: 'bad' }), note('Just right', V(0.35, 1.45, 1.2), (l) => l.word('knife', 1), 1, { kind: 'good', down: true })],
    },
    bite: {
      group: T.g, radius: 8, cut() { return this.line.word('drinks') - 0.05; }, cam(u) { const c = this.cut(), k = u < c ? u / c : (u - c) / (1 - c); return u < c ? { pos: V(0.4, lerp(5.0, 4.7, k), lerp(8.6, 7.6, k)), look: V(-0.2, lerp(4.3, 3.9, k), 0), fov: 42 } : { pos: V(1.4, 4.0, lerp(8.6, 7.4, k)), look: V(lerp(-0.1, -0.2, k), 1.1, 0), fov: 42 }; },
      update(t, u, line) {
        T.show('bite', t);
        const c = this.cut(); mouthS.visible = u < c; l2.m.visible = !mouthS.visible; mouthS.position.y = 4.7 - 0.5 * ramp(u, line.word('spit') - 0.05, c); /* down toward the arm; then the same bite, seen small */
        jaws.forEach((b, i) => { b.rotation.x = 0; b.position.x = 0.42 + 0.09 * Math.sin(t * 7 + i * 0.4); });
        const fat = ramp(u, c - 0.03, 0.8) + 0.07 * Math.sin(t * 9) * during(u, c, 0.8, 0.04), off = span(u, line.word('lets'), line.word('lets') + 0.13);
        l2.pose((k) => { const p = crawl(-1.15, 0.5, 0.14 + 0.04 * Math.sin(t * 9))(k); p.y += 0.1 * fat; const q = V(lerp(-1.0, 0.55, k), 0.3 + 0.12 * Math.sin(Math.PI * k) * (1 - off), 1.75 + 0.25 * Math.sin(Math.PI * k)); return V(lerp(p.x, q.x, off), lerp(p.y, q.y, off * off), lerp(p.z, q.z, Math.sin(off * Math.PI / 2))); }, fat, 0.19); // full, it rolls over the side and drops
      },
      notes: [note('Three tiny jaws', V(-0.2, 6.05, 0.2), 0.05, (l) => l.word('spit') - 0.04), note('Full: it lets go', V(-0.4, 2.2, 0.3), 0.82, 1, { kind: 'good', free: true })],
    },
    wrong: {
      group: T.g, radius: 9, cam: shelf,
      update(t, u) { T.show('wrong', t); W.forEach((j) => j.level(0.9)); cross.forEach(({ bars, i }) => bars.forEach((b, q) => { const k = ramp(u, 0.4 + 0.12 * i + 0.03 * q, 0.45 + 0.12 * i + 0.03 * q); b.visible = k > 0; b.scale.x = Math.max(0.01, k); })); },
      hits: () => [0.42, 0.54, 0.66, 0.78].map((x) => [x, 'chisel']),
    },
    today: {
      group: T.g, radius: 8, phase: 0.2, cam(u) { const k = ramp(u, 0.1, 0.34), q = move(V(1.2, 4.2, 9.6), V(0, 2.8, 0), V(1.0, 4.4, 4.6), V(-0.3, 3.55, 0))(k); q.pos.z -= 0.5 * u; return q; }, // the whole hand, then near the sewn finger
      update(t, u) {
        T.show('today', t);
        // it lies along the finger, its mouth over the tip, and grows
        const fat = 0.85 * ramp(u, 0.2, 0.95), well = ramp(u, 0.34, 0.85); tipM.color.set('#5c4a86').lerp(tipRed, well); tips[1].children[2].scale.set(lerp(1.24, 1, well), 1.03, lerp(1.24, 1, well)); /* the sewn end: dark and swollen with the blood that cannot get out, then pink again */ l3.pose((q) => TIP.getPoint(q).add(V(0.35 * (1 - q) ** 2 * (0.3 + 0.12 * Math.sin(t * 2.4)), 0, 0.09 * fat * Math.sin(Math.PI * q))), fat, 0.105);
        pulse.forEach((m, i) => { const f = (i / 6 + t * 0.3) % 1, on = ramp(u, 0.18, 0.27); m.visible = on > 0; const a = span(f, 0, 0.45), b = span(f, 0.45, 1); m.position.set(lerp(-0.12, -0.04, a), lerp(0.6, 1.36, a), 0.2); if (b > 0) m.position.copy(TIP.getPoint(1 - 0.75 * b)).add(V(0, 0, 0.12)); /* up the finger, over the tip, down inside the leech */ m.scale.setScalar(on * Math.min(1, f * 6, (1 - f) * 6)); });
      },
      notes: [note('Sewn back on', V(-0.35, 3.4, 0.3), (l) => l.word('sewn') - 0.03, 1, { down: true }), note('Blood keeps flowing', V(-0.1, 5.0, 0.2), (l) => l.word('blood'), (l) => l.word('help'), { kind: 'good', free: true })],
    },
    joke: S.shot({
      update(t, u) {
        // the jar held out over the counter, toward whoever is next
        const out = ramp(u, 0.42, 0.62);
        talk(S.P, t, { l: V(lerp(-0.42, -0.36, out), lerp(1.06, 1.04, out), lerp(0.56, 0.68, out)), r: V(lerp(0.36, 0.5, out), lerp(1.0, 1.4, out), 0.4), lean: 0.08 * out });
        swim(S.hand('l', V(0, 0.02, 0.1)), t * (1 + out));
      },
    }),
    end: S.end((t) => swim(V(-0.5, S.top, 0.72), t)),
  };
}
