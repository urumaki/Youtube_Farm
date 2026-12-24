// A hen loose in the tavern (owner 2026-10-25): it runs a figure-eight between the tables, flapping, with named villagers
// chasing it, arms out, while the drinkers laugh; at the end it flutters up onto the candle chandelier, out of reach, the
// chasers left grabbing at the air below. Inside the tavern (tavern.js, its own lamps), seen from high in the door corner.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { hen } from '../fowl.js';
import { buildTavernInterior } from '../tavern.js';
import { person, stride, castTag, ease, clamp01, castPerson } from './common.js';

const F = 0.3; // the tavern's floor above its lot (tavern.js)
const FLY = 0.72; // the share of the shot spent running about, then it flies up
const PERCH = new THREE.Vector3(-2.35, F + 0.83, -1.3); // on the near table, in front of everybody: there she lays an egg (tavern.js, TABLES)

export function buildChicken({ story, M, buildings, seed }) {
  const item = buildings.items.tavern;
  if (!item) return null;
  // the tavern as on a tavern day, its anonymous drinkers at the tables
  // (it lives inside the tavern building; `group` is only what main.js adds to the scene)
  const tav = buildTavernInterior({ item, M, seed });
  const room = tav.group, group = new THREE.Group();
  const toWorld = (v) => v.clone().applyMatrix4(item.group.matrix);
  const H = hen({ color: '#d9cfbb' });
  H.g.scale.setScalar(2.5); // big enough to see from the corner
  room.add(H.g);
  const lamp = new THREE.PointLight('#ffe2b0', 1.3, 4, 1.6); room.add(lamp); // she is always lit (the critic, 2026-12-24: she was not seen)
  const down = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 5).scale(1, 0.25, 0.45), new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: 0.9 })); room.add(m); return m; });
  const hop = (k) => Math.max(0, Math.sin(k * 3.1 + 0.6)) ** 0.8;
  // the run: a figure-eight in the aisle between the two rows of tables
  const path = (k) => new THREE.Vector3(-0.4 + Math.sin(k) * 2.5, F, 0.6 + Math.sin(2 * k) * 0.42);
  const heading = (k) => { const a = path(k), b = path(k + 0.02); return Math.atan2(b.x - a.x, b.z - a.z); };
  const chasers = story.cast.slice(0, 3).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    room.add(P.root);
    return { P, c, lag: 0.55 + i * 0.5 };
  });
  const labels = chasers.map(({ P, c }) => ({ ...castTag(c), P }));
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12).scale(1, 1.25, 1), new THREE.MeshStandardMaterial({ color: '#fbf1dc', roughness: 0.5 })); egg.castShadow = true; egg.visible = false; room.add(egg);
  let T0 = 0, T1 = 1;
  const kAt = (t) => 0.4 + (t - T0) * 1.7;
  const tmp = new THREE.Vector3();
  const camFrom = new THREE.Vector3(-5.4, 3.15, -3.5), camTo = new THREE.Vector3(-4.6, 3.05, -3.55);
  return {
    group,
    labels,
    interior: true,
    banner: 'A hen in the tavern!',
    focus: toWorld(new THREE.Vector3(-0.4, 1.0, 0.6)),
    setWindow(t0, t1) { T0 = t0; T1 = t1; },
    cam(u) {
      const k = ease(u);
      const h = path(kAt(T0 + Math.min(u, FLY) * (T1 - T0)));
      const look = new THREE.Vector3(-0.4, 0.85, 0.6).lerp(h.setY(1.0), 0.35).lerp(PERCH.clone().setY(1.45), ease(clamp01((u - FLY + 0.04) / 0.14)) * 0.9);
      return { pos: toWorld(camFrom.clone().lerp(camTo, k)), look: toWorld(look), fov: 60 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      tav.update(t, on);
      lamp.visible = on;
      if (!on) return;
      const tf = t0 + (t1 - t0) * FLY, flying = t > tf;
      const k = kAt(Math.min(t, tf));
      // the hen: a quick trot with its wings flapping; then up in an arc to the window and out
      if (!flying) {
        H.g.position.copy(path(k));
        H.g.position.y += 0.04 * Math.abs(Math.sin(t * 24)) + 1.6 * hop(k); // over the tables and the heads, down again
        H.g.rotation.set(-0.35 * hop(k), heading(k), 0);
      } else {
        const f = ease(clamp01((t - tf) / ((t1 - t0) * 0.1)));
        const from = path(k);
        H.g.position.copy(from).lerp(PERCH, f);
        H.g.position.y += Math.sin(Math.PI * f) * 0.5;
        H.g.rotation.set(f < 1 ? -0.4 : 0, f < 1 ? Math.atan2(PERCH.x - from.x, PERCH.z - from.z) : -0.9, 0);
        // she sits down, strains, jumps aside: an egg
        const q = clamp01((t - tf - (t1 - t0) * 0.115) / ((t1 - t0) * 0.09)), off = ease(clamp01((q - 0.6) / 0.3));
        if (f >= 1) { H.g.position.y += -0.12 * Math.sin(Math.PI * Math.min(1, q / 0.6)) + 0.45 * Math.sin(Math.PI * off); H.g.position.x += 0.55 * off; H.g.rotation.z = 0.12 * Math.sin(t * 40) * (q > 0.1 && q < 0.6 ? 1 : 0); }
        egg.visible = q > 0.62; egg.position.copy(PERCH).add(new THREE.Vector3(-0.12, 0.12, 0)); egg.rotation.z = 0.25 * Math.sin(t * 5);
      }
      lamp.position.copy(H.g.position).add(new THREE.Vector3(-0.6, 1.0, -0.8)); lamp.visible = on;
      down.forEach((m, i) => { const T = Math.floor((t - t0) / 0.13) - i, b = t0 + T * 0.13, q = (t - b) / 2.08; m.visible = T >= 0 && b < tf + 0.5; if (!m.visible) return; const kb = kAt(Math.min(b, tf)); m.position.copy(path(kb)); m.position.x += 0.3 * Math.sin(q * 9 + T); m.position.z += 0.2 * Math.cos(q * 7 + T); m.position.y = Math.max(F + 0.04, m.position.y + 0.5 + 1.25 * hop(kb) - 1.4 * q); m.rotation.set(q * 6 + T, T, q * 5); });
      const perched = flying && t - tf > (t1 - t0) * 0.1;
      H.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (perched ? 0.1 : 0.3 + 0.9 * Math.abs(Math.sin(t * (flying ? 30 : 18)))); });
      // the chasers behind it on the same path, arms out; at the window they stop and grab at the air
      chasers.forEach(({ P, lag }, i) => {
        const kc = k - lag;
        P.root.position.copy(path(kc)).setY(F);
        P.root.rotation.y = flying ? Math.atan2(PERCH.x - P.root.position.x, PERCH.z - P.root.position.z) : heading(kc);
        P.body.rotation.x = flying ? -0.1 : 0.3;
        if (!flying) {
          stride(P, (t - t0) * 12 + i, 0.6, { arms: false });
          const up = 0.9 * hop(k); // (they snatch at her when she is up)
          P.r.g.rotation.set(-1.5 - up + 0.3 * Math.sin(t * 12 + i), 0, -0.25); P.l.g.rotation.set(-1.5 - up - 0.3 * Math.sin(t * 12 + i), 0, 0.25); P.body.rotation.x = 0.3 - 0.3 * hop(k);
        } else {
          P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
          P.r.g.rotation.set(-2.8 + 0.3 * Math.sin(t * 10 + i), 0, -0.3); P.l.g.rotation.set(-2.6, 0, 0.3);
        }
      });
      for (const l of labels) l.pos.copy(toWorld(tmp.copy(l.P.root.position).setY(F + 2.3)));
    },
  };
}
