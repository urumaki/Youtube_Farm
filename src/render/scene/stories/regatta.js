// The regatta (owner 2026-10-27): three rowing boats race down the river past the dock, a named rower in each; the finish is
// the end of the pier, where a pennant flies and named villagers cheer. The winner (story.winner) crosses first and raises
// an oar. Seen from behind the boats: the rowers face the stern, so we see their faces.
// (2026-12-24, the critic: no boat gained and no finish was seen) The winner comes from the last place; as he passes, the oars cross and the
// rival goes over backward, legs in the air; a rope with pennants over the line breaks, and he stands up in the boat, which rocks.
import * as THREE from 'three';
import { heightAt, WATER_LEVEL } from '../../../sim/world.js';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { reach } from './masterpiece.js';
import { rowboat } from '../away.js';
import { castTag, ease, clamp01, castPerson, legPose } from './common.js';
import { bareBack } from './fight.js';
import { softCloud } from './soft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const CLASH = 0.4, CUT1 = 0.5, CUT2 = 0.67; // shares of the shot: the oars cross; the two changes of camera
const FINISH = 0.78; // the share of the shot when the winner crosses the line
const START = 24; // metres up the river

/** The dock's pier as a frame: the end of its deck, `out` over the river and `along` it toward open water. */
export function pierFrame(d, w) {
  const { origin: [ox, oz], dir: [dx, dz], reach } = d.pier;
  const o = d.toWorld([ox, 0.75, oz]);
  const out = d.toWorld([ox + dx, 0.75, oz + dz]).sub(o).normalize();
  let along = d.toWorld([ox + dz, 0.75, oz - dx]).sub(o).normalize();
  const end = o.clone().addScaledVector(out, reach - 0.6);
  const wet = (s) => [12, 24, 36].every((k) => { const p = end.clone().addScaledVector(out, 4).addScaledVector(along, s * k); return heightAt(w, p.x, p.z) < WATER_LEVEL - 0.3; });
  if (!wet(1) && wet(-1)) along = along.negate();
  const at = (a, b, y = o.y) => end.clone().addScaledVector(out, a).addScaledVector(along, b).setY(y);
  return { at, deckY: o.y, out, along };
}

export function buildRegatta({ story, w, M, buildings, seed }) {
  const d = buildings.items.dock;
  if (!d?.pier) return null;
  const { at, deckY } = pierFrame(d, w);
  const group = new THREE.Group();
  group.visible = false;
  // the finish pennant on a pole at the end of the pier
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 6), M.woodDark);
  pole.position.copy(at(-0.1, 0, deckY + 1.6));
  group.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6).translate(0.5, 0, 0), new THREE.MeshStandardMaterial({ color: '#b3202c', side: THREE.DoubleSide }));
  flag.position.copy(at(-0.1, 0, deckY + 2.85));
  group.add(flag);
  const labels = [];
  const trophy = new THREE.Group(); // the oar the winner holds over his head
  // the boats, one lane each out from the pier; the winner's pace brings it to the line at FINISH, the others a little behind
  const rowers = (story.rowers || []).slice(0, 3), winAt = Math.max(0, rowers.findIndex((c) => c.id === story.winner));
  let rival = 0;
  const boats = rowers.map((c, i) => {
    const boat = new THREE.Group();
    boat.add(rowboat(M));
    // each boat's colours: a band along both sides and a pennant at the bow
    const colour = new THREE.MeshStandardMaterial({ color: ['#c8262f', '#2f62c4', '#e0b02a'][i], roughness: 0.7 });
    for (const sx of [-1, 1]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 2.2), colour); band.position.set(sx * 0.62, 0.42, -0.1); band.rotation.z = sx * 0.25; boat.add(band); }
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3).translate(0.25, 0, 0), new THREE.MeshStandardMaterial({ color: colour.color, side: THREE.DoubleSide }));
    pen.position.set(0, 1.55, 1.3);
    boat.add(pen);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5), M.woodDark);
    staff.position.set(0, 1.0, 1.3);
    boat.add(staff);
    group.add(boat);
    // two oars on the rail, their blades in the water at each pull
    const oars = [-1, 1].map((sx) => { const o = new THREE.Group(); o.position.set(sx * 0.62, 0.52, 0.15); for (const m of [new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.5, 8).rotateZ(Math.PI / 2).translate(sx * 0.35, 0, 0), M.wood), new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.17).translate(sx * 1.2, 0, 0), colour)]) { m.castShadow = true; o.add(m); } boat.add(o); return o; });
    const win = i === winAt, k = win ? 0 : ++rival; // k: 0 the winner, 1 the one whose oar he meets, 2 the leader
    const R = bareBack(castPerson(M, JOBS[c.job]?.color || '#7a6a55', c));
    for (const g of [...R.r.hand.children, ...R.l.hand.children]) if (g.isGroup) g.visible = false; // (the tool of the trade stays ashore)
    boat.add(R.root);
    const tag = { ...castTag(c), P: R, dy: 1.75 };
    labels.push(tag);
    return { boat, R, oars, tag, win, k, lane: [3.2, 5.9, 8.6][k], sub: tag.sub, ph: rand01(seed, 'regatta-ph', i) * 2 };
  });
  { const b = boats[winAt], m = b?.oars[1]; if (m) { for (const c of m.children) { const q = c.clone(); q.position.x -= 0.5; trophy.add(q); } b.R.root.add(trophy); trophy.visible = false; } }
  // the rope over the line: pennants from the pier's pole to a pole on a float, broken by the winner
  const float = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 8), M.woodDark); float.position.copy(at(10.6, 0, WATER_LEVEL + 1.1)); group.add(float);
  const cask = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.8, 14), M.wood); cask.position.copy(at(10.6, 0, WATER_LEVEL + 0.12)); group.add(cask);
  const NP = 26, bunt = ['#e0382e', '#f2c22c', '#2f86c8', '#3f9a4a'], tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3)); tri.computeVertexNormals();
  const pennants = Array.from({ length: NP }, (_, i) => { const m = new THREE.Mesh(tri, new THREE.MeshStandardMaterial({ color: bunt[i % 4], side: THREE.DoubleSide, roughness: 0.7 })); group.add(m); return m; });
  const cord = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 6), 3)), new THREE.LineBasicMaterial({ color: '#e9dfc6' })); cord.frustumCulled = false; group.add(cord);
  const wet = softCloud(group, 60, '#eaf4f8', 0.8), caps = bunt.map((c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); group.add(m); return m; });
  // the crowd at the end of the pier, facing up the river
  const crowd = (story.crowd || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a'][i], c);
    P.root.position.copy(at(-0.55 - Math.floor(i / 2) * 1.0, -1.05 + (i % 2) * 0.95));
    P.root.lookAt(at(5, 4, P.root.position.y));
    group.add(P.root);
    labels.push({ ...castTag(c), P });
    return P;
  });
  // the pack goes down to the line; in it, the winner from behind the others to the front, and after the line he glides out
  const pack = (u) => START * (1 - u / FINISH);
  const along = (b, u, T) => {
    const after = Math.max(0, u - FINISH) * T, c = u < FINISH ? pack(u) : -3.1 * (1 - Math.exp(-1.35 * after));
    if (b.k === 0) return c + 3.3 * (1 - ease(span(u, 0.05, 0.72))) - 0.05;
    if (b.k === 1) return c + 0.1 + 9 * ease(span(u, CLASH + 0.02, FINISH)) * 1.35; // (he stops where the oars crossed)
    return c - 2.6 + 4.4 * ease(span(u, 0.42, FINISH));
  };
  return {
    group,
    labels,
    banner: 'The regatta!',
    focus: at(4, 4, deckY + 0.6),
    cam(u) {
const c = pack(Math.min(u, FINISH));
      // behind the last one, the others ahead of him in a slant
      if (u < CUT1) return { pos: at(1.7, c + 8.3 - 1.2 * u, WATER_LEVEL + 2.5), look: at(5.1, c - 0.6, WATER_LEVEL + 0.85), fov: 54 };
      // the one who goes over, close; the winner rows off behind him
      if (u < CUT2) { const s = along({ k: 1 }, u, 1); return { pos: at(7.5, s + 4.0, WATER_LEVEL + 2.0), look: at(5.3, s - 0.4, WATER_LEVEL + 0.75), fov: 50 }; }
      // the line, the rope, the pier
      const k = ease(span(u, CUT2, 1)); return { pos: at(5.2 - 0.9 * k, 5.4 - 3.4 * k, WATER_LEVEL + 2.0), look: at(2.1 + 0.6 * k, -0.6 - 0.6 * k, WATER_LEVEL + 1.45), fov: 58 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), over = u >= FINISH;
      flag.rotation.y = 0.3 * Math.sin(t * 6);
      const T = t1 - t0, since = (u - FINISH) * T, oops = (u - CLASH) * T; let n = 0; const p0 = V(0, 0, 0), puff = (p, size, a) => { if (n < 60) wet.put(n++, p, size, a); };
      for (const b of boats) {
        const s = along(b, u, T), fall = b.k === 1 ? ease(clamp01((oops - 0.12) / 0.4)) : 0, stand = b.win ? ease(clamp01((since - 0.2) / 0.4)) : 0, rock = stand * 0.13 * Math.sin(t * 6.2) + fall * 0.16 * Math.sin(oops * 9) * Math.exp(-oops);
        const p = at(b.lane, s, WATER_LEVEL + 0.03 * Math.sin(t * 2 + b.ph)), q = at(b.lane, s - 1, WATER_LEVEL);
        b.boat.position.copy(p);
        b.boat.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), 0.03 * Math.sin(t * 3 + b.ph) + rock);
        const R = b.R, w = (t - t0) * 7.2 + (b.win ? 0 : b.ph), r = Math.sin(w), c = Math.cos(w), row = 1 - Math.max(fall, stand);
        // the oars: the blades down while the arms pull
        b.oars.forEach((o, j) => { const sx = j ? 1 : -1; o.rotation.set(0, sx * 0.64 * r * row, sx * (c > 0 ? -0.34 : 0.12) * row + sx * 0.75 * fall * (j ? 1 : 0.35)); o.visible = !(b.win && j === 1 && stand > 0.3); });
        R.root.rotation.set(1.05 * fall, Math.PI, 0); R.root.position.set(0, lerp(-0.36, 0.14, stand) + 0.42 * fall, -0.3 - 0.35 * fall);
        const kick = fall * 0.3 * Math.sin(t * 15); legPose(R, 0, lerp(lerp(-1.4, -1.25, fall), 0.12, stand) + kick, lerp(0.35, 0.05, stand)); legPose(R, 1, lerp(lerp(-1.4, -1.25, fall), -0.14, stand) - kick, lerp(0.35, 0.12, stand));
        R.body.rotation.set((-0.08 - 0.42 * r) * row, 0, -rock * 1.6 * stand);
        b.boat.updateWorldMatrix(true, true);
        if (fall > 0.05) { reach(R, 'r', V(0.62, 1.55 + 0.2 * Math.sin(t * 17), 0.1)); reach(R, 'l', V(-0.62, 1.55 - 0.2 * Math.sin(t * 17), 0.1)); }
        else if (stand > 0.05) { reach(R, 'r', V(0.36, lerp(1.1, 2.05, stand), 0.2)); reach(R, 'l', V(-0.36, lerp(1.1, 2.05, stand), 0.2)); }
        else b.oars.forEach((o, j) => { const h = R.root.worldToLocal(o.localToWorld(V((j ? -1 : 1) * 0.38, 0, 0))); reach(R, h.x > 0 ? 'r' : 'l', h); }); // the hands on the oars' ends
        if (b.win) { trophy.visible = stand > 0.3; trophy.position.set(0, 2.08, 0.2); trophy.rotation.set(0, 0, 0.12 * Math.sin(t * 7)); }
        // the blades' splashes, and the big one of the fall
        if (row > 0.5 && c > 0) for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { p0.set(sx * (1.7 + 0.12 * Math.sin(i * 9)), 0.08 + 0.1 * i * (r + 1) / 2, 0.15 - 0.8 * r - 0.12 * i); b.boat.localToWorld(p0); puff(p0, 0.09 + 0.05 * i, 0.7 * (1 - i / 5)); }
        if (b.k === 1 && oops > 0 && oops < 1.3) for (let i = 0; i < 26; i++) { const g = clamp01((oops - 0.02 * (i % 4)) / 0.95), x = Math.sin(i * 2.4) * (0.3 + 0.9 * rand01(seed, 'crab', i)); p0.set(1.45 + x * g, 0.05 + (2.3 + 1.3 * rand01(seed, 'crab', i, 1)) * g - 3.6 * g * g, 0.2 + Math.cos(i * 2.4) * g); b.boat.localToWorld(p0); if (g < 1) puff(p0, 0.09 + 0.2 * g, 0.9 * (1 - g)); }
        b.tag.sub = b.win && over ? 'Winner!' : b.sub;
      }
      wet.end();
      // the rope: whole until his boat takes it with it, then the two halves swing down on their poles
      const br = clamp01(since / 0.55), a0 = 0, a1 = 10.6, meet = 3.2, pts = cord.geometry.attributes.position;
      const ropeAt = (k, out) => { const a = lerp(a0, a1, k), pierSide = a < meet, root = pierSide ? a0 : a1, L = Math.abs(a - root), g = ease(br) * 1.45 + 0.12 * br * Math.sin(since * 6), top = WATER_LEVEL + 1.95 - 0.35 * Math.sin(k * Math.PI) * (1 - br); return out.copy(at(root + (pierSide ? 1 : -1) * L * Math.cos(g), -(0.5 * L * Math.sin(g) * (1 - br)) * 0.6, Math.max(WATER_LEVEL + 0.05, top - L * Math.sin(g)))); };
      for (let i = 0; i < NP * 2; i++) { ropeAt(i / (NP * 2 - 1), p0); pts.setXYZ(i, p0.x, p0.y, p0.z); } pts.needsUpdate = true;
      const ry = Math.atan2(at(0, 1).x - at(0, 0).x, at(0, 1).z - at(0, 0).z);
      pennants.forEach((m, i) => { ropeAt((i + 0.5) / NP, m.position); m.rotation.set(0.25 * Math.sin(t * 5 + i), ry, 0.1 * Math.sin(t * 4 + i * 0.7)); });
      caps.forEach((m, i) => { const g = clamp01((since - 0.25 - 0.12 * i) / 1.2); m.visible = g > 0 && g < 1; m.position.copy(at(-0.5 - 0.3 * i, -1.0 + 0.55 * i, deckY + 2.0 + 1.5 * 4 * g * (1 - g))); m.rotation.set(g * 9, i, g * 5); });
      crowd.forEach((P, i) => {
        const ph = t * 7 + i;
        P.r.g.rotation.set(-2.6 - 0.3 * Math.sin(ph), 0, -0.3);
        P.l.g.rotation.set(over || i % 2 ? -2.5 - 0.3 * Math.cos(ph) : -0.3, 0, 0.2);
      });
      group.updateMatrixWorld(true);
      for (const l of labels) l.pos.copy(l.P.root.getWorldPosition(l.pos)).setY(l.pos.y + (l.dy ?? 2.3));
    },
  };
}
