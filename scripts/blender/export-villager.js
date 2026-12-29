// The kingdom's own villager, piece by piece, for Blender (owner 2026-12-29: the little man made in Blender must be the very one who then
// walks in the kingdom): the geometry of rig() (src/render/scene/work.js), its joints and its colours, as JSON for littleman.py.
//   node scripts/blender/export-villager.js OUT.json [tunic colour]
// Blender's axes: x right, z up, the face toward -y.
import fs from 'node:fs';
import * as THREE from 'three';
import { rig } from '../../src/render/scene/work.js';
import { CREATOR } from '../../src/sim/howto.js';

const COLORS = { skin: '#e0b48f', gear: '#4a3526' }; // (materials.js)
const [out, tunic = CREATOR.color] = process.argv.slice(2);
const M = new Proxy({}, { get: (o, k) => (typeof k === 'string' ? (o[k] ??= new THREE.MeshStandardMaterial({ color: COLORS[k] || '#888888', name: k })) : undefined) });
const P = rig(M, tunic, { walk: true });
P.root.updateMatrixWorld(true);
const at = (o) => o.getWorldPosition(new THREE.Vector3());

/** Every mesh under `roots`, as one object whose origin is `pivot`. */
function piece(name, roots, pivot) {
  const verts = [], normals = [], faces = [], mats = [], colors = [];
  for (const r of roots) r.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, start = verts.length, hex = `#${m.material.color.getHexString()}`, N = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), v = new THREE.Vector3();
    if (!colors.includes(hex)) colors.push(hex);
    const put = (list) => list.push([v.x, -v.z, v.y].map((x) => Number(x.toFixed(5))));
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).sub(pivot); put(verts); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); put(normals); }
    const idx = g.index ? [...g.index.array] : [...Array(p.count).keys()];
    for (let i = 0; i < idx.length; i += 3) {
      const f = [idx[i], idx[i + 1], idx[i + 2]].map((k) => k + start), [a, b, c] = f.map((k) => new THREE.Vector3(...verts[k]));
      if (b.sub(a).cross(c.sub(a)).lengthSq() < 1e-14) continue; // the poles' empty triangles
      faces.push(f); mats.push(colors.indexOf(hex));
    }
  });
  return { name, at: [pivot.x, -pivot.z, pivot.y], verts, normals, faces, mats, colors };
}
const torso = P.body.children.filter((c) => c.isMesh && c !== P.head);
const pieces = [
  piece('Tunic', torso, at(P.body)),
  piece('Head', [P.head], new THREE.Vector3(0, 0.62 + 1.04, 0)),
  piece('Cap', [P.hat], new THREE.Vector3(0, 0.62 + 1.2, 0)),
  piece('Arm.L', [P.r.g], at(P.r.g)), piece('Arm.R', [P.l.g], at(P.l.g)),
  ...P.legs.map((g, i) => piece(['Leg.R', 'Leg.L'][i], [g], at(g))),
];
fs.writeFileSync(out, JSON.stringify(pieces));
console.log(pieces.map((p) => `${p.name} ${p.faces.length} faces at ${p.at.map((x) => x.toFixed(2))} ${p.colors}`).join('\n'));
