// The census (owner 2026-10-27): at a table in front of the Counting House the clerk (a named reeve, tax collector or teacher
// when there is one) writes in a great ledger while named villagers queue up and step forward one by one; the title counts
// up to the kingdom's number (1 subscriber = 1 villager). Made again on 2026-12-24 (the critic: a crowd that walks through itself): one file, a
// place between each and the next, down the street; each signs and goes off to the right; a goose stands in the line too, and takes the quill. In the Counting House lot's frame: the door and the street at +z.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { rig } from '../work.js';
import { stride, castTag, ease, clamp01, castPerson } from './common.js';
import { reach } from './masterpiece.js';
import { goose as gander } from '../fowl.js';

const TABLE = new THREE.Vector3(-1.8, 0, 3.15);
const STEP = 1.15; // seconds between villagers at the table
const GAP = 1.2; // between villagers in the queue
const LINE = 11, BIRD = 4; // how many stand in the line, and which of them is the goose
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };

export function buildCensus({ story, M, buildings, yFn }) {
  const item = buildings.items.counting_house;
  if (!item) return null;
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;
  group.matrix.copy(item.group.matrix);
  group.visible = false;
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(group.matrix);
  const gy = (x, z) => { const p = toWorld(x, 0, z); return Math.max(0.05, yFn(p.x, p.z) - item.base); };
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  const y0 = gy(TABLE.x, TABLE.z);
  // the table with its cloth, the open ledger, an inkwell; the clerk's stool behind it, against the house
  add(boxGeo(1.8, 0.08, 0.9), M.wood, TABLE.x, y0 + 0.78, TABLE.z);
  for (const [x, z] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) add(boxGeo(0.08, 0.78, 0.08), M.woodDark, TABLE.x + x, y0 + 0.39, TABLE.z + z);
  add(boxGeo(1.9, 0.5, 0.02), M.clothRed, TABLE.x, y0 + 0.58, TABLE.z + 0.46);
  add(boxGeo(0.9, 0.06, 0.6), M.clothIvory, TABLE.x, y0 + 0.85, TABLE.z);
  add(boxGeo(0.04, 0.07, 0.6), M.woodDark, TABLE.x, y0 + 0.86, TABLE.z); // the ledger's spine
  add(cylGeo(0.05, 0.06, 0.08, 8), M.iron, TABLE.x + 0.65, y0 + 0.86, TABLE.z - 0.15);
  add(boxGeo(0.45, 0.45, 0.45), M.woodDark, TABLE.x, y0 + 0.22, TABLE.z - 0.75);
  const clerkC = story.clerk || null;
  const C = rig(M, JOBS[clerkC?.job]?.color || JOBS.taxcollector?.color || '#4a4a6a', { seated: true });
  C.root.position.set(TABLE.x, y0, TABLE.z - 0.75);
  group.add(C.root);
  const quill = new THREE.Mesh(cylGeo(0.008, 0.02, 0.32, 5).translate(0, 0.12, 0.05).rotateX(0.5), M.clothIvory);
  C.r.hand.add(quill);
  // the ticks in the ledger, one for each who was counted
  const ink = new THREE.MeshStandardMaterial({ color: '#2a2320' }), ticks = Array.from({ length: 24 }, (_, i) => add(boxGeo(0.26, 0.008, 0.02), ink, TABLE.x + (i % 2 ? 0.22 : -0.22), y0 + 0.886, TABLE.z - 0.24 + Math.floor(i / 2) * 0.042));
  const G = gander(), stolen = quill.clone(); G.g.scale.setScalar(1.25); group.add(G.g); stolen.rotation.z = Math.PI / 2; stolen.position.set(0.12, 0.31, 0.16); G.neck.add(stolen); stolen.visible = false;
  const lamp = new THREE.PointLight('#ffe2b0', 0, 12, 1.4); lamp.position.set(TABLE.x + 0.6, y0 + 3.2, TABLE.z + 2.2); group.add(lamp);
  const labels = clerkC ? [{ ...castTag(clerkC, 'The clerk'), P: C, dy: 1.9 }] : [];
  // the queue along the front of the house, toward +x: the first at the table, the others behind; one by one they step up,
  // say their name and walk off toward the street
  const named = story.cast.filter((c) => c.id !== clerkC?.id).slice(0, 5), TUNICS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#4f7a5a', '#a0703c'];
  const queue = Array.from({ length: LINE }, (_, i) => {
    if (i === BIRD) return { i };
    const c = named[i > BIRD ? i - 1 : i] || null, P = castPerson(M, JOBS[c?.job]?.color || TUNICS[i % TUNICS.length], c);
    group.add(P.root);
    if (c) labels.push({ ...castTag(c), P });
    return { P, i };
  });
  const spot = (k) => new THREE.Vector3(TABLE.x + 0.15 + Math.max(0, k) * GAP, 0, TABLE.z + 1.0); // k-th in line
  const count = story.count || 0;
  const fmt = (n) => n.toLocaleString('en-US');
  const THIEF = BIRD * STEP + 0.55; // seconds: the goose is on the table
  return {
    group,
    labels,
    banner: 'The census',
    // the title counts up the villagers, the last second at the kingdom's number
    bannerAt(t, t0, t1) {
      const n = Math.round(count * ease(clamp01((t - t0) / Math.max(0.1, t1 - t0 - 1.0))));
      return `Census: ${fmt(n)} villagers`;
    },
    focus: toWorld(TABLE.x + 1.2, y0 + 1.2, TABLE.z + 1),
    cam(u) {
      const k = ease(u);
      // from the near end of the table, along the line: the clerk, the one who is counted, all the others down the street
      return { pos: toWorld(TABLE.x - 1.75 + 0.3 * k, y0 + 2.0, TABLE.z + 3.5 - 0.25 * k), look: toWorld(TABLE.x + 0.55, y0 + 1.05, TABLE.z + 0.02), fov: 60 };
    },
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + THIEF, 'thud'], [t0 + THIEF + 0.9, 'crash']].filter(([x]) => x < t1) },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      lamp.intensity = 14;
      const sec = t - t0, s = Math.min(sec / STEP, BIRD + 0.999), served = Math.floor(s), f = s - served, robbed = sec - THIEF - 0.35, up = ease(span(robbed, 0, 0.25));
      // the clerk writes fast, looks up at each new one; robbed, he stands, both hands after the goose, then in his hair
      C.root.position.y = y0 + 0.3 * up; quill.visible = robbed < 0; ticks.forEach((m, i) => { m.visible = i < 13 + served; });
      if (robbed < 0) { C.body.rotation.x = f < 0.25 ? -0.05 : 0.28; hands(C, V(0.12 + 0.12 * Math.sin(t * 5), 0.98 + 0.03 * Math.abs(Math.sin(t * 24)), 0.6), V(-0.3, 0.95, 0.5)); }
      else if (robbed < 1.1) { C.body.rotation.x = 0.35; hands(C, V(0.55, 1.25 + 0.12 * Math.sin(t * 17), 0.6), V(0.05, 1.25 - 0.12 * Math.sin(t * 17), 0.7)); }
      else { C.body.rotation.x = -0.05 + 0.05 * Math.sin(t * 9); hands(C, V(0.2, 1.75, 0.1), V(-0.2, 1.75, 0.1)); }
      for (const { P, i } of queue) {
        const k = i - served; // the place in line now (0 at the table, negative: done)
        const m = served >= BIRD ? 0 : ease(clamp01((f - 0.52) / 0.42)); // (the counted one is out of the way first)
        let x, z = spot(0).z, ry = -Math.PI / 2, walk = 0;
        if (k > 0) { x = spot(k).x - GAP * m; walk = m > 0 && m < 1 ? 0.45 : 0; } else if (k === 0 && (f < 0.42 || i === BIRD)) { x = spot(0).x; ry = Math.PI + 0.25; } else { // counted: off to the right, across the street
          const away = (s - i - 0.42) * 3.4; x = spot(0).x - 0.25 * Math.min(1, away); z += away; ry = 0; walk = 0.55; if (away > 5.5) { if (P) P.root.visible = false; continue; }
        }
        if (!P) { goose(k, x, z, m); continue; }
        P.root.visible = true; P.root.position.set(x, gy(x, z), z); P.root.rotation.y = ry; P.body.rotation.set(0, 0, 0);
        stride(P, sec * 9 + i, walk, { arms: true });
        if (k === 0 && f < 0.42) { const w = Math.sin(f * 30); hands(P, V(0.16, 1.05 + 0.04 * w, 0.55), V(-0.3, 1.0, 0.2)); P.body.rotation.x = 0.16; } // makes a cross on the page
        else if (robbed > 0 && k > 0) { const q = t * 9 + i; P.body.rotation.set(0.22 * Math.abs(Math.sin(q)), 0, 0); P.root.position.y += 0.06 * Math.abs(Math.sin(q)); if (i % 2) hands(P, V(0.12, 1.0, 0.36), V(-0.12, 1.0, 0.36)); else hands(P, V(0.12, 1.25, 0.72), V(-0.12, 1.0, 0.34)); } // they hold their bellies, and point
        else if (!walk) { const q = Math.sin(t * 1.7 + i * 2); P.r.g.rotation.set(-0.12, 0, -0.12); P.l.g.rotation.set(-0.12, 0, 0.12); P.body.rotation.set(0, 0.25 * q, 0.03 * q); }
      }
      /** The goose: it waddles up with the others, is looked at, jumps on the table, takes the quill and is off over the ledger. */
      function goose(k, x, z, m) {
        const g = sec - THIEF; let y = gy(x, z), ry = -Math.PI / 2, rock = k > 0 && m > 0 && m < 1 ? 1 : 0, neck = 0.12 * Math.sin(t * 2.3);
        if (g > -0.55) { ry = Math.PI; neck = -0.15; }
        if (g > -0.25) { const j = span(g, -0.25, 0), tab = y0 + 0.9; x = lerp(x, TABLE.x + 0.05, j); z = lerp(z, TABLE.z + 0.12, j); y = lerp(y, tab, j) + 0.45 * Math.sin(Math.PI * j); ry = Math.PI; neck = g > 0 ? 0.9 * Math.sin(Math.PI * span(g, 0.05, 0.6)) : 0; }
        if (g > 0.65) { const r = g - 0.65, j = span(r, 0, 0.35); x = TABLE.x + 0.05 - 0.7 * j + 1.7 * Math.max(0, r - 0.35); z = TABLE.z + 0.12 + 0.95 * j + (r > 0.35 ? 0.35 + 0.16 * Math.sin(r * 5) : 0.35 * j); y = lerp(y0 + 0.9, gy(x, z), j * j) + 0.3 * Math.sin(Math.PI * j); ry = j < 1 ? -0.7 : 1.45; rock = 1; neck = -0.3; }
        stolen.visible = g > 0.36; G.g.position.set(x, y, z); G.g.rotation.set(0, ry, rock * 0.22 * Math.sin(t * 17)); G.neck.rotation.set(neck, g > 0.6 ? 0 : 0.35 * Math.sin(t * 1.9), 0);
      }
      for (const l of labels) {
        if (!l.P.root.visible) { l.pos.set(0, -1e4, 0); continue; } // gone down the street: no tag
        l.pos.copy(l.P.root.position).setY(l.P.root.position.y + (l.dy ?? 2.3)).applyMatrix4(group.matrix);
      }
    },
  };
}
