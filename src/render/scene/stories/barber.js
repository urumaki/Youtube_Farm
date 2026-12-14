// The barber-surgeon (owner 2026-12-14, the owner's pick of Claude's ideas; src/sim/stories.js `barber`, `draft` until
// approved): in the tavern (tavern.js), a named villager with toothache on a stool by the free table, a named helper holding
// his shoulders, the barber-surgeon in his apron with the tongs: he pulls, and pulls, the patient's feet kick, then out
// comes the tooth, held up to the room; the patient leaps up clutching his jaw, and the two waiting their turn by the
// door run for it. About 9 s.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { rig, toolGeo } from '../work.js';
import { buildTavernInterior, TABLES } from '../tavern.js';
import { castTag, ease, clamp01, castPerson, person, stride } from './common.js';

const F = 0.3, T = 2;
const span = (u, a, b) => clamp01((u - a) / (b - a));

export function buildBarber({ story, M, buildings, seed }) {
  const item = buildings.items.tavern;
  if (!item) return null;
  const tav = buildTavernInterior({ item, M, seed, freeTable: T });
  const room = tav.group, group = new THREE.Group();
  const toWorld = (v) => v.clone().applyMatrix4(item.group.matrix);
  const [tx, tz] = TABLES[T];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // the patient on a stool in front of the table, facing the room
  const patC = story.patient || { name: null, job: 'farmer' };
  const P = rig(M, JOBS[patC.job]?.color || '#7a6a55', { seated: true });
  // (side-on to the camera, which looks across the table from the far side as in the pie contest)
  P.root.position.set(tx, F, tz + 0.9);
  P.root.rotation.y = Math.PI / 2;
  room.add(P.root);
  const stool = new THREE.Mesh(cylGeo(0.2, 0.2, 0.45, 10).translate(0, 0.225, 0), M.woodDark);
  stool.position.set(tx, F, tz + 0.9);
  room.add(stool);
  // the helper behind him, the barber in front
  const helpC = story.helper || { name: null, job: 'guard' };
  const H = castPerson(M, JOBS[helpC.job]?.color || '#7a6a55', helpC);
  H.root.position.set(tx - 0.5, F, tz + 0.95);
  H.root.rotation.y = Math.PI / 2;
  room.add(H.root);
  const barC = story.barber || { name: null, job: 'physician' };
  const B = castPerson(M, '#d8d2c4', barC);
  const apron = new THREE.Mesh(boxGeo(0.44, 0.6, 0.05).translate(0, 0.55, 0.2), new THREE.MeshStandardMaterial({ color: '#8a2a24', roughness: 0.8 }));
  B.body.add(apron);
  B.root.position.set(tx + 0.62, F, tz + 0.95);
  room.add(B.root);
  const tongs = toolGeo('tongs', M);
  B.r.hand.add(tongs);
  const tooth = new THREE.Mesh(boxGeo(0.035, 0.05, 0.035), M.clothIvory);
  room.add(tooth);
  // two waiting their turn by the door
  const waiting = [0, 1].map((i) => { const W = person(M, ['#6a5a3a', '#3a4a5a'][i]); W.root.position.set(tx + 1.6 + i * 0.5, F, tz + 2.4 + i * 0.3); W.root.rotation.y = -Math.PI / 2; room.add(W.root); return W; });
  const tags = [
    { ...castTag(patC, 'Toothache'), P, sub0: 'Toothache', h: 1.45 }, { ...castTag(barC, 'Barber-surgeon'), P: B }, { ...castTag(helpC, 'Holding on'), P: H },
  ];
  const labels = [];
  const PULL = [0.2, 0.58], OUT = 0.6, RUN = 0.66;
  const tmp = new THREE.Vector3();
  B.root.rotation.y = -Math.PI / 2; // facing the patient
  return {
    group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < OUT ? 'The barber-surgeon is in!' : 'Out it comes!'),
    focus: toWorld(V(tx, 1.2, tz + 1.0)),
    cam: (u) => ({ pos: toWorld(V(tx + 0.5, 2.1, tz - 2.9 + 0.5 * u)), look: toWorld(V(tx + 0.3, F + 1.0, tz + 1.0)), fov: 58 }),
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      tav.update(t, on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      const pulling = u > PULL[0] && u < PULL[1];
      const tug = pulling ? Math.max(0, Math.sin((u - PULL[0]) * 60)) : 0;
      // the barber: tongs at the mouth, leaning back on each tug, then the tooth held high
      B.body.rotation.x = pulling ? -0.25 * tug : 0;
      B.r.g.rotation.set(u > OUT ? -2.9 : -1.45 + 0.2 * tug, 0, 0);
      B.l.g.rotation.set(pulling ? -1.2 : -0.3, 0, -0.2);
      // the patient: leaned forward with each tug, his feet kicking; then up and off, hands on his jaw
      const up = span(u, OUT, OUT + 0.05);
      P.body.rotation.x = pulling ? 0.35 * tug : 0;
      P.r.g.rotation.set(u > OUT ? -2.3 : pulling ? -1.6 + 0.6 * Math.sin(t * 20) : -0.4, 0, u > OUT ? 0.7 : -0.6);
      P.l.g.rotation.set(u > OUT ? -2.3 : pulling ? -1.6 - 0.6 * Math.sin(t * 20) : -0.4, 0, u > OUT ? -0.7 : 0.6);
      P.root.position.y = F + 0.35 * up + 0.12 * Math.max(0, Math.sin((u - OUT) * 40)) * up;
      // the helper's hands on his shoulders, gone at the leap
      H.r.g.rotation.set(u < OUT ? -1.4 : -0.3, 0, u < OUT ? 0.25 : 0); H.l.g.rotation.set(u < OUT ? -1.4 : -0.3, 0, u < OUT ? -0.25 : 0);
      H.body.rotation.x = pulling ? 0.2 : 0;
      // the tooth: in the tongs once out
      B.r.hand.getWorldPosition(tmp); room.worldToLocal(tmp);
      tooth.position.copy(tmp).add(new THREE.Vector3(0, 0.12, 0));
      tooth.visible = u > OUT;
      // the two waiting: they watch, then run out of the door
      waiting.forEach((W, i) => {
        const run = span(u, RUN + i * 0.04, 1);
        W.root.position.set(tx + 1.6 + i * 0.5 + 3.5 * run, F, tz + 2.4 + i * 0.3 + 1.5 * run);
        W.root.rotation.y = run > 0 ? Math.PI / 2 : -Math.PI / 2;
        stride(W, run > 0 ? t * 12 : 0, run > 0 ? 0.6 : 0);
        W.r.g.rotation.set(run > 0 ? -1.6 : -0.8, 0, 0); W.l.g.rotation.set(run > 0 ? -1.6 : -0.8, 0, 0); // hands over the mouth
        W.root.visible = run < 0.9;
      });
      tags[0].sub = u > OUT ? 'OWWW!' : pulling ? 'Mmmph!' : tags[0].sub0;
      labels.push(...tags);
      for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); }
    },
  };
}
