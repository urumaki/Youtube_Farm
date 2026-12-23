// "How did a wasp help write medieval books?" (src/sim/howto.js, episode 'ink'): the gall wasp on an oak twig, the mortar, the liquid that turns
// black, a quill as tall as a man, and the knife that scrapes a mistake off the skin.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, burst, featherGeo, sheet, rod, talk, note } from './kit.js';

/** An oak gall wasp, about 1.5 long, its head toward +x, its feet on y 0: small, brown and hump-backed. walk(ph) moves the legs, wings(a) lifts the wings. */
function wasp(parent) {
  const g = group(parent), b = group(g, 0, 0.5, 0), dark = std('#2d1a10', { roughness: 0.35 }), brown = std('#7a4420', { roughness: 0.25 }), black = std('#0c0806', { roughness: 0.2 }), glass = new THREE.MeshStandardMaterial({ color: '#e8dfc8', transparent: true, opacity: 0.42, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
  mesh(new THREE.SphereGeometry(1, 24, 18).scale(0.3, 0.29, 0.26), dark, b, 0.18, 0.1, 0);
  mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.16, 0.19, 0.2), dark, b, 0.52, 0.0, 0);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.075, 12, 10), black, b, 0.58, 0.05, s * 0.14);
  const tail = group(b, -0.1, 0.02, 0);
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(0.42, 0.36, 0.25), brown, tail, -0.36, 0, 0);
  for (const x of [-0.2, -0.38, -0.55]) { const r = Math.sqrt(1 - ((x + 0.36) / 0.42) ** 2); mesh(new THREE.TorusGeometry(1, 0.03, 6, 28).rotateY(Math.PI / 2).scale(0.5, 0.362 * r, 0.254 * r), dark, tail, x, 0, 0); }
  mesh(cylGeo(0.004, 0.022, 0.34, 6).translate(0, -0.17, 0), black, tail, -0.52, -0.3, 0).rotation.z = 0.25; // it lays the egg with this
  for (const s of [-1, 1]) { const an = rod(b, black, 0.014, 5), an2 = rod(b, black, 0.012, 5); an.set(V(0.62, 0.1, s * 0.07), V(0.86, 0.3, s * 0.18)); an2.set(V(0.86, 0.3, s * 0.18), V(1.12, 0.22, s * 0.26)); }
  const wings = [-1, 1].map((s) => { const w = group(b, 0.14, 0.34, s * 0.1), f = mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(0.62, 1, 0.2), glass, w, -0.52, 0, s * 0.12); f.castShadow = false; for (const k of [-0.5, 0.1]) { const v = rod(w, dark, 0.008, 4); v.set(V(0, 0, 0), V(-1.0, 0, s * (0.12 + 0.12 * k))); } return { w, s }; });
  const legs = []; for (const s of [-1, 1]) [0.36, 0.16, -0.02].forEach((x, i) => legs.push({ s, i, x, a: rod(b, dark, 0.026, 6), c: rod(b, dark, 0.018, 6) }));
  const out = { g, b, tail, glass, wings(a) { wings.forEach(({ w, s }) => { w.rotation.set(-s * a, -s * 0.1, 0.1); }); }, walk(ph, tuck = 0) { // tuck 1: in the air, the legs drawn up under the body
    for (const { s, i, x, a, c } of legs) { const p = ph + (i * 2.1) + (s > 0 ? Math.PI : 0), step = 0.09 * Math.sin(p), up = 0.09 * Math.max(0, Math.cos(p)), foot = V(x + [0.34, 0.02, -0.36][i] + step, -0.5 + up, s * 0.5).lerp(V(x - 0.3, -0.42, s * 0.2), tuck), knee = V(x + [0.2, 0.02, -0.22][i] + step * 0.5, 0.06 + up * 0.5, s * 0.42).lerp(V(x + 0.06, -0.3, s * 0.3), tuck); a.set(V(x, -0.02, s * 0.14), knee); c.set(knee, foot); }
  } };
  out.walk(0); out.wings(0.1);
  return out;
}

const FONT = 'Cinzel, Georgia, serif', INK = '#1c130d', PW = 6.6, PH = 5.0;
/** The page as large as a carpet, leaning toward us: words[i] = [text, x, y, size] in the sheet's 1320 x 1000; ink(shares, gone): how much of each word is written, `gone` = [x0, x1, y0, y1, k] scraped. */
function page(parent) {
  const g = group(parent, 0, 2.6, 0);
  g.rotation.x = -0.5; g.scale.setScalar(0.69);
  let words = [], shares = [], gone = null;
  const S = sheet(1320, 1000, (c, w, h) => {
    c.fillStyle = '#e9d9b4'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(150,110,60,${0.03 + 0.05 * rand01('skin', i)})`; c.beginPath(); c.arc(w * rand01('skin', i, 'x'), h * rand01('skin', i, 'y'), 3 + 26 * rand01('skin', i, 'r'), 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(150,90,50,0.35)'; c.lineWidth = 2; for (let y = 210; y < h - 60; y += 150) { c.beginPath(); c.moveTo(70, y); c.lineTo(w - 70, y); c.stroke(); }
    const write = ([text, x, y, size, color], i) => { const k = shares[i] ?? 0; if (k <= 0) return; c.save(); c.font = `700 ${size}px ${FONT}`; const tw = c.measureText(text).width; c.beginPath(); c.rect(x - 10, y - size * 1.2, 10 + tw * k + (k >= 1 ? 20 : 0), size * 1.7); c.clip(); c.fillStyle = color || INK; c.fillText(text, x, y); c.restore(); };
    if (words.length) write(words[0], 0);
    if (gone && gone[4] > 0) { const [x0, x1, y0, y1, k] = gone; c.fillStyle = 'rgba(240,227,194,1)'; for (let i = 0; i < 60; i++) { if (i / 60 > k) break; const y = lerp(y0, y1, (i * 0.618) % 1); c.fillRect(x0 - 1 + 3 * rand01('scr', i), y, x1 - x0 - 1 - 3 * rand01('scr', i, 'b'), 13); } }
    words.slice(1).forEach((w, i) => write(w, i + 1)); // written after the scraping
  }, { color: '#8a8076' });
  const m = mesh(new THREE.PlaneGeometry(PW, PH), S.mat, g); m.castShadow = true;
  mesh(boxGeo(PW + 0.5, PH + 0.5, 0.3, 3), std('#6b4526', { roughness: 0.8 }), g, 0, 0, -0.18);
  let last = '';
  return { g, set(w, s, gn = null) { const key = JSON.stringify([w, s.map((x) => x.toFixed(3)), gn && gn.map((x) => x.toFixed(3))]); if (key === last) return; last = key; words = w; shares = s; gone = gn; S.redraw(); }, at: (px, py, z = 0) => V((px / 1320 - 0.5) * PW, (0.5 - py / 1000) * PH, z) };
}
/** The width of a text on the page, in its pixels. */
let pen = null;
const wide = (text, size) => { if (typeof document === 'undefined') return text.length * size * 0.6; pen ||= document.createElement('canvas').getContext('2d'); pen.font = `700 ${size}px ${FONT}`; return pen.measureText(text).width; };
/** A goose quill, its tip at the origin, leaning up to the right and toward us. */
function quill(parent) {
  const g = group(parent), q = group(g), horn = std('#e4d7b6', { roughness: 0.4 });
  mesh(cylGeo(0.075, 0.06, 2.0, 12).translate(0, 1.25, 0), horn, q); mesh(new THREE.ConeGeometry(0.06, 0.3, 12).rotateX(Math.PI).translate(0, 0.13, 0), std('#1a120d', { roughness: 0.4 }), q);
  const f = mesh(featherGeo(3.2, 0.95, { lead: 0.32, tip: 0.45, seg: 22, thick: 0.03 }).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), std('#b3ac9c', { roughness: 0.95, side: THREE.DoubleSide }), q, 0, 1.7, 0); f.rotation.y = 0.3;
  mesh(cylGeo(0.02, 0.06, 3.0, 8).translate(0, 3.2, 0), horn, q);
  q.rotation.set(0.62, 0, -0.62, 'XYZ');
  return g;
}

export function buildInk({ M, teller }) {
  const T = tableSet(M, { power: 300 }), oak = std('#6d5238', { roughness: 0.95 }), gallM = std('#8c6a3a', { roughness: 0.75 }), green = std('#6f9a3f', { roughness: 0.8, side: THREE.DoubleSide });
  // ---- an oak twig: bark, buds, leaves with round lobes
  const leafGeo = (() => { const s = new THREE.Shape(), n = 40, pr = (k) => (0.1 + 0.36 * Math.sin(Math.PI * Math.min(1, k * 1.02)) ** 0.8) * (0.78 + 0.26 * Math.cos(k * 27)); s.moveTo(0, 0); for (let i = 1; i <= n; i++) s.lineTo((i / n) * 1.7, pr(i / n) * (i < n ? 1 : 0)); for (let i = n - 1; i > 0; i--) s.lineTo((i / n) * 1.7, -pr(i / n)); return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2); })();
  const twig = (parent) => {
    const g = group(parent), c = new THREE.CatmullRomCurve3([V(-4.6, 1.5, -0.6), V(-2.2, 2.15, 0), V(0, 2.35, 0.1), V(1.8, 2.7, 0), V(3.4, 3.5, -0.4)]);
    mesh(new THREE.TubeGeometry(c, 60, 0.17, 12), oak, g); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(1.0, 2.5, 0), V(1.6, 3.1, 0.3), V(1.9, 4.0, 0.5)]), 20, 0.08, 8), oak, g);
    for (const [x, y, z, ry, rz, s] of [[1.9, 4.0, 0.5, 0.5, 0.7, 1.0], [1.9, 3.9, 0.5, 2.6, 0.5, 0.95], [3.0, 3.25, -0.3, 0.3, 0.5, 1.15], [2.6, 3.0, -0.2, -1.1, 0.2, 1.0], [-2.7, 2.05, 0, 2.2, 0.7, 1.05], [-3.3, 1.9, -0.2, -2.0, 0.3, 1.1], [-1.6, 2.3, -0.1, 1.9, 0.9, 0.95], [1.1, 2.6, -0.1, 0.6, 1.5, 0.9], [0.9, 2.5, 0.1, 1.2, -0.7, 0.85], [-2.0, 2.2, 0.1, 2.0, -1.0, 0.9]]) { const l = mesh(leafGeo, green, g, x, y, z); l.scale.setScalar(s); l.rotation.set(1.15, ry * 0.35, rz, 'YZX'); }
    return g;
  };
  const SPOT = V(0.05, 2.52, 0.1);
  const a1 = T.set('gall'); twig(a1); const w1 = wasp(a1), egg = mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.09, 0.055, 0.055), std('#fff6dc', { roughness: 0.3 }), a1), gall = group(a1, SPOT.x - 0.55, SPOT.y - 0.16, 0.2);
  mesh(new THREE.SphereGeometry(0.62, 32, 24), gallM, gall, 0, 0.42, 0);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -0.4 + 0.1 * i; mesh(new THREE.ConeGeometry(0.07, 0.12, 6), gallM, gall, 0.62 * Math.sqrt(1 - y * y) * Math.cos(a), 0.42 + 0.62 * y, 0.62 * Math.sqrt(1 - y * y) * Math.sin(a)).quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a))); }
  const slit = mesh(new THREE.SphereGeometry(1, 18, 10).scale(0.2, 0.085, 0.03), std('#1d120a', { roughness: 1 }), a1, SPOT.x - 0.55, SPOT.y - 0.15, 0.225); slit.castShadow = false; // the cut in the bark, the egg inside it

  // ---- the mortar, seen from above
  const cr = T.set('crush'), bowlM = std('#a59a88', { roughness: 0.85, side: THREE.DoubleSide });
  mesh(new THREE.LatheGeometry([[0, 0.55], [0.9, 0.62], [1.5, 1.1], [1.78, 2.2], [2.08, 2.2], [1.9, 1.1], [1.35, 0.2], [1.5, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 48), bowlM, cr);
  const pestle = group(cr); mesh(new THREE.LatheGeometry([[0, 0], [0.34, 0.08], [0.42, 0.35], [0.26, 0.9], [0.2, 2.6], [0.3, 3.1], [0.24, 3.35], [0, 3.4]].map(([x, y]) => new THREE.Vector2(x, y)), 28), bowlM, pestle);
  const galls = Array.from({ length: 6 }, (_, i) => mesh(new THREE.SphereGeometry(0.34, 20, 14), gallM, cr, 0.85 * Math.cos(i * 1.05) * (i ? 1 : 0), 0.98 + 0.1 * (i % 2), 0.85 * Math.sin(i * 1.05) * (i ? 1 : 0)));
  const bits = Array.from({ length: 150 }, (_, i) => { const a = rand01('bit', i) * 6.28, r = 1.2 * Math.sqrt(rand01('bit', i, 'r')), m = mesh(new THREE.IcosahedronGeometry(0.05 + 0.06 * rand01('bit', i, 's'), 0), gallM, cr, r * Math.cos(a), 0.68 + 0.26 * r * r * 0.75, r * Math.sin(a)); m.rotation.set(i, i * 2, 0); return m; });
  const WATER = new THREE.Color('#8fa9a4'), JUICE = new THREE.Color('#6b3d14'), juiceM = std('#6b3d14', { roughness: 0.12, transparent: true, opacity: 0.93, envMapIntensity: 2 }), juice = mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), juiceM, cr);
  const jug = group(cr); mesh(new THREE.LatheGeometry([[0, 0], [0.55, 0.02], [0.75, 0.6], [0.55, 1.3], [0.42, 1.5], [0.5, 1.75]].map(([x, y]) => new THREE.Vector2(x, y)), 28), std('#9b5a3c', { roughness: 0.6, side: THREE.DoubleSide }), jug); mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 20, Math.PI).rotateZ(Math.PI / 2), std('#9b5a3c', { roughness: 0.6 }), jug, -0.6, 0.95, 0);
  const pour = mesh(cylGeo(0.1, 0.05, 1, 10), std('#a9cbd6', { roughness: 0.1, transparent: true, opacity: 0.8 }), cr);

  // ---- a glass bowl: a spoon of green salt, and the black that spreads
  const ir = T.set('iron'), glass = new THREE.MeshStandardMaterial({ color: '#6f8187', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.15, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide });
  const vessel = mesh(new THREE.LatheGeometry([[0, 0.05], [0.9, 0.05], [1.5, 0.5], [1.75, 1.3], [1.68, 2.3], [1.8, 2.5]].map(([x, y]) => new THREE.Vector2(x, y)), 48), glass, ir); vessel.castShadow = false; vessel.renderOrder = 4;
  const lipM = new THREE.MeshStandardMaterial({ color: '#b9cdd2', roughness: 0.1, transparent: true, opacity: 0.55, envMapIntensity: 1.5, depthWrite: false }); for (const [r, y, w] of [[1.8, 2.5, 0.05], [0.92, 0.06, 0.06]]) { const m = mesh(new THREE.TorusGeometry(r, w, 10, 72).rotateX(Math.PI / 2), lipM, ir, 0, y, 0); m.castShadow = false; m.renderOrder = 5; } // the lip and the foot: what tells the eye it is a bowl
  const N = 64, liqG = new THREE.LatheGeometry([[0, 0.1], [0.86, 0.1], [1.44, 0.53], [1.69, 1.3], [1.66, 1.75], [1.2, 1.76], [0.8, 1.76], [0.4, 1.76], [0, 1.76]].map(([x, y]) => new THREE.Vector2(x, y)), N), liqC = new Float32Array(liqG.attributes.position.count * 3);
  liqG.setAttribute('color', new THREE.BufferAttribute(liqC, 3));
  mesh(liqG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, envMapIntensity: 0.6, side: THREE.DoubleSide }), ir);
  const BROWN = new THREE.Color('#74431a'), BLACK = new THREE.Color('#0d0a10'), cc = new THREE.Color();
  const blacken = (k) => { const p = liqG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), d = Math.hypot(x, z) * 0.75 + Math.max(0, 1.76 - y) * 0.8 + 0.18 * Math.sin(a * 5) + 0.12 * Math.sin(a * 9 + y * 5); cc.copy(BROWN).lerp(BLACK, clamp01((k * 3.6 - d) / 0.55)); liqC.set([cc.r, cc.g, cc.b], i * 3); } liqG.attributes.color.needsUpdate = true; };
  const spoon = group(ir), pewter = std('#8f8a80', { roughness: 0.35, metalness: 0.5, envMapIntensity: 2.5, side: THREE.DoubleSide }), salt = std('#7fc09a', { roughness: 0.25, flatShading: true });
  mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.2, 0.5, 0.8), pewter, spoon); mesh(cylGeo(0.05, 0.075, 3.0, 10).rotateZ(-Math.PI / 2 + 0.25), pewter, spoon, 2.0, 0.36, 0);
  const grains = Array.from({ length: 46 }, (_, i) => { const m = mesh(new THREE.IcosahedronGeometry(0.06 + 0.06 * rand01('fe', i), 0), salt, ir); return { m, x: 0.8 * (rand01('fe', i, 'x') - 0.5), z: 0.5 * (rand01('fe', i, 'z') - 0.5), y: 0.1 * rand01('fe', i, 'y'), o: rand01('fe', i, 'o') }; });
  const rings = Array.from({ length: 3 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.02, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d8b98a', transparent: true, depthWrite: false }), ir, 0, 1.78, 0); m.castShadow = false; return m; });

  // ---- the pages
  const p1 = T.set('gum'), PG1 = page(p1), Q1 = quill(PG1.g), amber = std('#c9700f', { roughness: 0.12, envMapIntensity: 2.5, emissive: '#7a3300', emissiveIntensity: 0.35 }), drop = mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0.02], [0.2, 0.12], [0.21, 0.24], [0.13, 0.42], [0.04, 0.6], [0, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)), 24), amber, p1), bough = group(p1, 0, 4.95, 2.7), pot = group(p1, -1.05, 0, 2.7);
  mesh(new THREE.LatheGeometry([[0, 0], [0.55, 0], [0.85, 0.5], [0.75, 1.15], [0.86, 1.3], [0.74, 1.28], [0.7, 1.0], [0, 0.98]].map(([x, y]) => new THREE.Vector2(x, y)), 36), std('#7d4a33', { roughness: 0.6 }), pot); mesh(new THREE.CircleGeometry(0.71, 32).rotateX(-Math.PI / 2), std('#0c090d', { roughness: 0.12 }), pot, 0, 1.06, 0);
  // the bough: bark in furrows, a wound in it, and the gum that comes out in lumps
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-4.2, 0.5, 0), V(-2.2, 0.1, 0), V(-0.4, 0.1, 0), V(2.0, 0.6, -0.2), V(5, 1.5, -0.6)]), 56, 0.36, 9), std('#5b4028', { roughness: 1, flatShading: true }), bough).castShadow = false;
  mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.42, 0.16, 0.1), std('#c08a4e', { roughness: 0.9 }), bough, -1.05, 0.0, 0.32);
  for (const [x, y, z, r2] of [[-1.05, -0.22, 0.24, 0.2], [-0.78, -0.14, 0.32, 0.14], [-1.36, -0.1, 0.34, 0.15], [-1.1, 0.06, 0.42, 0.12]]) mesh(new THREE.SphereGeometry(r2, 16, 12).scale(1, 1.15, 1), amber, bough, x, y, z);
  // a hand as large as the pen: a mitten of a fist, and a sleeve that goes out of the picture along `to`
  const fist = (parent, at, to, side) => {
    const g = group(parent, at.x, at.y, at.z), dir = to.clone().normalize(), up = V(0, 1, 0), skinM = M.skin, sl = std(JOBS[teller.job].color, { roughness: 0.9 });
    mesh(new THREE.SphereGeometry(0.44, 24, 18).scale(1, 0.85, 1), skinM, g); mesh(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.6, 1), skinM, g, side * -0.3, -0.18, 0.2);
    const c = mesh(cylGeo(0.95, 0.42, 9, 18), sl, g); c.castShadow = false; c.position.copy(dir).multiplyScalar(4.8); c.quaternion.setFromUnitVectors(up, dir); const k = mesh(cylGeo(0.47, 0.47, 0.18, 18), M.clothIvory, g); k.position.copy(dir).multiplyScalar(0.38); k.quaternion.setFromUnitVectors(up, dir);
    return g;
  };
  fist(Q1, V(0.62, 0.95, 0.62), V(0.8, -0.35, 1.1), 1);
  const p2 = T.set('knife'), PG2 = page(p2), Q2 = quill(PG2.g), kn = group(PG2.g), steel = std('#b9c1c8', { roughness: 0.25, metalness: 0.6, envMapIntensity: 3, side: THREE.DoubleSide });
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.34, 0.5, 0.28, 1.5); s.lineTo(-0.1, 1.5); s.quadraticCurveTo(-0.12, 0.6, 0, 0); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025), steel, kn); mesh(cylGeo(0.17, 0.14, 1.9, 14).translate(0.09, 2.4, 0), std('#4a2c18', { roughness: 0.6 }), kn); }
  fist(kn, V(0.09, 2.5, 0), V(-0.75, 0.25, 0.75), -1); fist(Q2, V(0.62, 0.95, 0.62), V(0.8, -0.35, 1.1), 1);
  const flecks = Array.from({ length: 26 }, (_, i) => { const m = mesh(new THREE.TetrahedronGeometry(0.035 + 0.035 * rand01('fl', i)), std(i % 3 ? '#d8c69c' : '#2a1d14'), PG2.g); return { m, a: rand01('fl', i, 'a'), b: rand01('fl', i, 'b'), c: i / 26 }; });
  const p3 = T.set('joke'), PG3 = page(p3), w3 = wasp(PG3.g);
  w3.g.rotation.x = Math.PI / 2; // it walks on the page

  // ---- the writing room: an open book on a stand, the ink, a quill
  const S = tellerSet(M, teller, { dress(b, Z) { for (let i = 0; i < 9; i++) b.add(['clothRed', 'clothBlue', 'woodDark', 'clay'][i % 4], boxGeo(0.09, 0.28 + 0.04 * (i % 3), 0.2), 0.34 + i * 0.12, 1.73, Z + 0.18); b.add('woodDark', boxGeo(0.9, 1.5, 0.35), -1.35, 0.75, Z + 0.25); } });
  const leaf = sheet(400, 520, (c, w, h) => { c.fillStyle = '#ead9b2'; c.fillRect(0, 0, w, h); c.fillStyle = '#a02a1c'; c.font = `700 120px ${FONT}`; c.fillText('W', 40, 140); c.fillStyle = INK; for (let y = 60; y < h - 40; y += 34) { const x0 = y < 160 ? 190 : 40; for (let x = x0, i = 0; x < w - 50; i++) { const l = 22 + 40 * rand01('line', y, i); c.fillRect(x, y, Math.min(l, w - 40 - x), 10); x += l + 12; } } }, { color: '#8a8076' });
  const pg = mesh(boxGeo(0.4, 0.52, 0.012), std('#8a7d62', { roughness: 0.95 }), S.g, -0.42, S.top + 0.26, 0.72); pg.rotation.set(-0.35, 0.25, 0); mesh(new THREE.PlaneGeometry(0.4, 0.52), leaf.mat, pg, 0, 0, 0.0065).castShadow = false; mesh(boxGeo(0.46, 0.03, 0.07), M.wood, pg, 0, -0.262, 0.012); mesh(boxGeo(0.46, 0.05, 0.012), M.wood, pg, 0, -0.25, 0.042); mesh(boxGeo(0.44, 0.44, 0.016), M.woodDark, pg, 0, -0.04, -0.016); /* its stand */
  const w4 = wasp(pg); w4.g.scale.setScalar(0.085);
  mesh(cylGeo(0.05, 0.06, 0.09, 14), std('#3a2a20', { roughness: 0.4 }), S.g, 0.5, S.top + 0.045, 0.72);
  const mini = quill(S.g); mini.scale.setScalar(0.085); mini.position.set(0.5, S.top + 0.05, 0.72);

  const desk = move(V(0.5, 5.6, 11.6), V(0, 2.7, 0), V(-0.2, 5.2, 10.2), V(0, 2.8, 0));
  const beat = (t) => 1.1 + 0.5 * Math.sin(t * 60); // wings too fast to see
  // the quill at share k of a word: it follows the letters up and down
  const penAt = (P, q, [text, x, y, size], w, k, t) => { q.position.copy(P.at(x + w * k, y - size * (0.32 + 0.3 * Math.sin(t * 17)), 0.03)); };
  const LINE1 = ['A wasp made', 110, 360, 150], LINE2 = ['my ink.', 110, 610, 150], BAD = ['A wise wosp', 110, 400, 150], FIX = ['a', 0, 400, 150];
  return {
    ask: { flash: [{ of: 'joke', at: () => 0.06, before: 0, lasts: 1.2 }, { of: 'iron', at: () => 0.42, before: 0.3, tilt: 0.75 }] }, // the wasp writes; then the black,
    teller: S.shot({ update(t, u, line) { const go = ramp(u, 0.08, 0.9); w4.g.visible = true; w4.g.position.set(lerp(-0.1, 0.09, go), lerp(-0.17, 0.12, go), 0.035); w4.g.rotation.set(Math.PI / 2, 0.95 + 0.25 * Math.sin(t * 3), 0); w4.walk(t * 22); w4.wings(0.1 + 0.3 * Math.abs(Math.sin(t * 40)) * during(u, line.word('gives'), 1.1, 0.04)); /* she walks up the page */ const p = ramp(u, 0.1, 0.3); talk(S.P, t, { l: V(lerp(-0.34, -0.215, p), lerp(1.0, S.top + 0.35, p), lerp(0.42, 0.63, p)), r: V(0.36, 1.0 + 0.14 * ramp(u, 0.55, 0.7), 0.44) }); } }),
    gall: {
      group: T.g, radius: 8, cam: move(V(0.4, 4.6, 9.8), V(-0.2, 3.0, 0), V(-0.4, 3.9, 7.6), V(-0.4, 2.9, 0)),
      update(t, u) {
        T.show('gall', t);
        // it dips its tail to the twig, lifts it, flies; then the ball grows over the egg
        const dip = during(u, 0.1, 0.32, 0.07), fly = ramp(u, 0.36, 0.56);
        w1.g.position.set(SPOT.x + 3.5 * fly, SPOT.y + 0.04 + 0.12 * dip + 3.2 * fly * fly, SPOT.z + 0.8 * fly); w1.g.rotation.set(0, 0, 0.1 + 0.18 * dip + 0.25 * fly); w1.g.visible = fly < 1;
        w1.tail.rotation.z = 0.5 * dip + 0.06 * Math.sin(t * 9) * dip; w1.walk(0, ramp(fly, 0, 0.3)); w1.glass.opacity = fly > 0 ? 0.2 : 0.42; w1.wings(fly > 0 ? beat(t) : 0.1);
        egg.visible = u > 0.22 && u < 0.53; egg.position.set(SPOT.x - 0.55, SPOT.y - 0.15, 0.235); slit.visible = egg.visible;
        gall.scale.setScalar(Math.max(0.001, ramp(u, 0.46, 0.86))); gall.visible = u > 0.46;
      },
      notes: [note('An egg', () => egg.position.clone(), 0.26, 0.44, { down: true }), note('An oak gall', V(SPOT.x - 0.55, SPOT.y + 1.05, 0.2), 0.8, 1)],
    },
    crush: {
      group: T.g, radius: 8, cam: move(V(0.6, 8.2, 8.0), V(0, 1.5, 0), V(-0.3, 7.6, 6.6), V(0, 1.4, 0)),
      update(t, u, line) { // three blows, then the water on "soak", brown by "brown"
        T.show('crush', t);
        const so = line.word('soak'), br = line.word('brown'), n = 3, k = span(u, 0.02, so - 0.05) * n, f = k % 1, hit = Math.min(n, Math.floor(k)), a = hit * 1.9, away = ramp(u, so - 0.05, so + 0.03), fill = ramp(u, so + 0.1, br + 0.03);
        pestle.position.set(0.45 * Math.cos(a) * (1 - away) + 3.4 * away, 0.72 + (k < n ? 1.5 * Math.sin(Math.PI * f) : 0) + 2.4 * Math.sin(Math.PI * away) - 0.72 * away, 0.45 * Math.sin(a) * (1 - away) - 0.6 * away); pestle.rotation.set(0.12, 0, lerp(-0.22, -1.45, away));
        if (away > 0.99) pestle.position.y = 0.4;
        galls.forEach((m, i) => { m.visible = i >= Math.round((hit / n) * galls.length); });
        bits.forEach((m, i) => { m.visible = i / bits.length < hit / n; });
        const lv = 0.7 + 0.72 * fill; juice.visible = fill > 0; juice.position.y = lv; juice.scale.setScalar(lerp(0.95, 1.57, clamp01((lv - 0.62) / 0.75))); juiceM.color.copy(WATER).lerp(JUICE, ramp(u, so + 0.16, br));
        const tip = ramp(u, so + 0.02, so + 0.08) * (1 - ramp(u, br + 0.03, br + 0.1)); jug.visible = u > so - 0.07; jug.position.set(lerp(-5.2, -2.45, ramp(u, so - 0.07, so + 0.03)), 3.4, 0); jug.rotation.z = -1.75 * tip; jug.rotation.y = 0;
        const on = tip > 0.9; pour.visible = on; if (on) { const top = 2.62; /* the lowest point of the lip */ pour.position.set(-0.8, (top + lv) / 2, 0); pour.scale.y = top - lv; }
      },
      notes: [note('Brown, bitter juice', V(0.5, 1.5, 0.6), (l) => l.word('brown'), 1)],
      hits: (l) => { const so = l.word('soak'); return [1, 2, 3].map((i) => [0.02 + (i / 3) * (so - 0.07), 'thud']).concat([[so + 0.1, 'splash']]); },
    },
    iron: {
      group: T.g, radius: 8, cam: move(V(0.8, 6.4, 9.4), V(0, 1.6, 0), V(-0.2, 5.6, 7.8), V(0, 1.5, 0)),
      update(t, u, line, d) {
        T.show('iron', t);
        const inn = ramp(u, 0.06, 0.26), tip = ramp(u, 0.3, 0.4), out = ramp(u, 0.52, 0.66), at = 0.42;
        spoon.position.set(lerp(3.6, 0.1, inn) + 4 * out, 3.5 + 0.4 * (1 - inn) + 0.6 * out, 0.1); spoon.rotation.set(1.5 * tip * (1 - out), 0, 0);
        grains.forEach(({ m, x, y, z, o }) => { const f = span(u, 0.34 + 0.08 * o, 0.42 + 0.09 * o); m.visible = f < 1; m.position.set(spoon.position.x + x, lerp(spoon.position.y - 0.06 + y, 1.7, f * f), 0.1 + z + 0.35 * Math.min(1, f * 3)); m.rotation.set(9 * f, o * 9, 0); });
        blacken(Math.pow(span(u, at, 0.86), 0.8));
        rings.forEach((m, i) => { const k = (i / 3 + t * 0.8) % 1, on = during(u, 0.4, 0.8, 0.08); m.visible = on > 0; m.scale.set(0.2 + 1.35 * k, 1, 0.2 + 1.35 * k); m.material.opacity = 0.5 * on * (1 - k); });
      },
      notes: [note('Iron salt', () => spoon.position.clone().add(V(0, 0.3, 0)), 0.16, 0.4), note('Black!', V(0, 1.9, 0), 0.76, 1, { kind: 'good', free: true })],
      hits: () => [[0.43, 'splash']],
    },
    gum: {
      group: T.g, radius: 8, cam: desk,
      update(t, u) {
        T.show('gum', t);
        const a = span(u, 0.41, 0.69), b = span(u, 0.72, 0.94);
        PG1.set([LINE1, LINE2], [a, b]);
        // a drop of gum the colour of amber, then the pen
        drop.visible = u < 0.34; drop.position.set(-1.05, 4.3 - 0.22 * ramp(u, 0, 0.22) - 3.2 * span(u, 0.24, 0.34) ** 2, 2.94); drop.scale.setScalar(lerp(0.7, 1, ramp(u, 0, 0.22)));
        bough.position.y = 4.95 + 3.5 * ramp(u, 0.25, 0.34);
        Q1.visible = u > 0.33; if (b > 0) penAt(PG1, Q1, LINE2, wide(LINE2[0], 150), b, t * (b < 1 ? 1 : 0)); else penAt(PG1, Q1, LINE1, wide(LINE1[0], 150), a, t * (a > 0 && a < 1 ? 1 : 0));
        Q1.position.z += 2.4 * (1 - ramp(u, 0.33, 0.41)) + 0.5 * during(u, 0.67, 0.73, 0.02);
      },
      notes: [note('Gum from a tree', V(-1.0, 5.5, 2.7), 0.04, 0.24, { free: true })],
      hits: () => [[0.34, 'splash']],
    },
    knife: {
      group: T.g, radius: 8, cam: desk,
      update(t, u, line, d) {
        T.show('knife', t);
        // "wosp": the o is scraped off the skin, and an a goes in its place
        const X0 = BAD[1] + wide('A wise w', 150), X1 = BAD[1] + wide('A wise wo', 150), aw = wide('a', 150), AX = (X0 + X1 - aw) / 2, w = span(u, 0.02, 0.2), s0 = line.word('animal') - 0.02, s1 = line.word('away') + 0.04, sc = span(u, s0, s1), pen = s1 + 0.45 / d, fix = span(u, pen, pen + 0.5 / d);
        PG2.set([BAD, [FIX[0], AX, FIX[2], FIX[3]]], [w, sc >= 1 ? fix : 0], [X0, X1, 268, 408, sc]);
        const rub = Math.sin(t * 15), on = during(u, line.word('other') - 0.05, s1 + 0.4 / d, 0.05);
        kn.visible = on > 0; kn.position.copy(PG2.at(lerp(X0 + 15, X1 - 15, 0.5 + 0.35 * Math.sin(t * 5)), 338 + (sc > 0 && sc < 1 ? 50 * rub : 0), 0.05 + 2.6 * (1 - on))); kn.rotation.set(0.85, 0, 0.75);
        flecks.forEach(({ m, a, b, c }) => { const f = (t * 0.9 + c) % 1; m.visible = sc > 0 && sc < 1; m.position.copy(PG2.at(lerp(X0, X1, a), 380, 0.1)).add(V((a - 0.5) * 1.4 * f, 0.5 * f - 2.4 * f * f, 0.5 * b * f + 0.1)); m.rotation.set(f * 9, f * 5, 0); });
        if (fix > 0) penAt(PG2, Q2, [0, AX, FIX[2], FIX[3]], aw, fix, t * (fix < 1 ? 1 : 0)); else penAt(PG2, Q2, BAD, 1030, w, t * (w < 1 ? 1 : 0));
        Q2.visible = u < 0.31 || u > s1; Q2.position.z += 2.6 * Math.max(ramp(u, 0.22, 0.31) * (u < s0 ? 1 : 0), u > s1 ? 1 - ramp(u, s1 + 0.05 / d, pen) + 0.35 * ramp(u, pen + 0.6 / d, 1) : 0);
      },
      notes: [note('Oops', () => PG2.g.localToWorld(PG2.at(848, 250, 0.1)), 0.21, (l) => l.word('animal') - 0.02, { kind: 'bad' }), note('Scraped off the skin', () => PG2.g.localToWorld(PG2.at(848, 440, 0.1)), (l) => l.word('scrape') - 0.02, 1, { kind: 'good', down: true })],
      hits: (l) => [0.02, 0.22, 0.42, 0.62, 0.82].map((k) => [lerp(l.word('animal') - 0.02, l.word('away') + 0.04, k), 'chisel']),
    },
    joke: {
      group: T.g, radius: 8, name: null, cam: desk,
      update(t, u) {
        T.show('joke', t);
        // the wasp itself writes: the words come out behind it as it walks
        const words = [['Be kind', 170, 390, 160], ['to wasps', 130, 690, 135]], W = words.map(([x, , , z]) => wide(x, z)), a = span(u, 0.03, 0.32), b = span(u, 0.56, 0.86);
        PG3.set(words, [a, b]);
        // along the first line, round and back over the empty skin head first, along the second line, and clear of the last letter
        const way = new THREE.CatmullRomCurve3([[170 + W[0], 340], [900, 370], [905, 460], [790, 505], [450, 505], [200, 520], [95, 580], [130, 645]].map(([x, y]) => V(x, y, 0)));
        const at = (x) => (x < 0.32 ? V(170 + W[0] * span(x, 0.03, 0.32), 340) : x < 0.56 ? way.getPointAt(span(x, 0.32, 0.56)) : V(130 + W[1] * span(x, 0.56, 0.86) + 120 * ramp(x, 0.86, 0.98), 645));
        const q = at(u), m0 = at(Math.max(0, u - 0.006)), m1 = at(Math.min(1, u + 0.006)), go = m1.distanceTo(m0) > 0.5, dir = u > 0.32 && u < 0.56 && go ? Math.atan2(-(m1.y - m0.y), m1.x - m0.x) : 0;
        w3.g.position.copy(PG3.at(q.x, q.y)).add(V(0.35 * Math.cos(dir), 0.35 * Math.sin(dir), 0.02)); w3.g.rotation.set(Math.PI / 2, dir + (dir ? 0 : 0.08 * Math.sin(t * 6) * (go ? 1 : 0)), 0);
        w3.walk(go ? t * 22 : 0); w3.wings(0.1 + (u > 0.97 ? 0.25 * Math.abs(Math.sin(t * 40)) : 0));
      },
    },
    end: S.end(),
  };
}
