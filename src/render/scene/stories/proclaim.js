// The proclamation (owner 2026-10-25): on the day the kingdom reaches a new goal, the town crier (a named one when there
// is one) climbs a small wooden dais in the market square, rings the bell, unrolls the scroll and reads it out; the named
// villagers in front cheer and throw their caps when it is read.
// Owner 2026-12-21: never twice the same. Three proclamations in turn (versionOf, src/sim/stories.js): 0, the wind steals the
// scroll and he shouts the rest by heart; 1, he opens his mouth and has no voice, everybody leans in, a sip and out it comes;
// 2, the scroll is so long that it rolls off the dais and through the crowd. Behind them the masons are already at work on
// the new building (`site`).
// 2026-12-24 (the critic): the people stand at the two sides, turned to the dais, the lane between them open for what the news is about
// (stageProps.js); no spear before the crier; caps fly up and come down; the camera nearer, over the heads.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { TIERS, BUILDINGS } from '../../../sim/tiers.js';
import { versionOf } from '../../../sim/stories.js';
import { stageShow, DRAW, fitText } from './stageProps.js';
import { choices } from './stageVote.js';
import { person, stage, castTag, ease, clamp01, castPerson } from './common.js';

const CROWD = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d'];
const READ = 0.25, DONE = 0.62; // the bell until READ, the scroll read until DONE, then the cheering

export function buildProclaim({ story, M, buildings, seed }) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  const C = st.square ? new THREE.Vector3(3, 0, 2) : new THREE.Vector3(0, 0, 4.5);
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  // the dais with its steps, draped in red
  add(boxGeo(1.8, 0.7, 1.3), M.wood, C.x, 0.35, C.z + 1.5);
  add(boxGeo(1.84, 0.4, 0.04), M.clothRed, C.x, 0.45, C.z + 0.84);
  add(boxGeo(0.7, 0.35, 0.4), M.woodDark, C.x + 1.25, 0.175, C.z + 1.3);
  for (const x of [-0.85, 0.85]) add(cylGeo(0.05, 0.05, 2.4, 6), M.woodDark, C.x + x, 1.9, C.z + 2.1);
  add(boxGeo(1.75, 0.9, 0.04), M.clothBlue, C.x, 2.55, C.z + 2.12);
  // the crier on the dais, facing the square, the bell in one hand, the scroll in both after it
  const crier = story.crier;
  const K = castPerson(M, JOBS[crier?.job]?.color || JOBS.crier.color, crier);
  K.root.position.set(C.x, 0.7, C.z + 1.5);
  K.root.rotation.y = Math.PI;
  group.add(K.root);
  const bell = toolGeo('handbell', M);
  K.r.hand.add(bell);
  const scroll = new THREE.Group();
  add(new THREE.PlaneGeometry(0.42, 0.55), new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, scroll);
  for (const y of [-0.28, 0.28]) add(cylGeo(0.03, 0.03, 0.48, 8).rotateZ(Math.PI / 2), M.clothIvory, 0, y, 0, scroll);
  // held in both hands in front of the chest (in the crier's body frame, so it moves with him)
  scroll.position.set(0, 0.6, 0.62);
  scroll.rotation.x = -0.25;
  K.body.add(scroll); K.scroll = scroll;
  // the crowd in front of the dais, the named villagers in the front row
  const named = story.cast.filter((c) => c.id !== crier?.id);
  const aside = story.flags || (story.heroes || []).length ? 2.1 : 1.42; // (beside the dais, their faces to us)
  const gag0 = story.id === 'proclaim' && story.nth !== undefined ? 0 : -1;
  const crowd = Array.from({ length: Math.max(8, named.length + 3) }, (_, i) => {
    const c = named[i] || null, up0 = i % 4 > 1 ? 2.12 : 2.4; let up = up0;
    const P = castPerson(M, c ? JOBS[c.job]?.color || CROWD[i % 6] : CROWD[i % 6], c);
    // two wings, left and right of the lane
    const ride = ['race', 'joust'].includes(story.id) || gag0 >= 0, [wx, wz] = ['race', 'joust'].includes(story.id) ? [[1.5, 0.95], [2.15, 1.15], [1.8, 1.85], [2.6, 1.95], [2.9, 1.0], [3.3, 1.7]][Math.floor(i / 2) % 6] : story.id === 'crusade' ? [[1.2, 0.25], [1.95, 0.6], [1.55, 1.5], [2.35, 1.5], [2.8, 0.7], [3.1, 1.6]][Math.floor(i / 2) % 6] : [[aside, 0.98], ride ? [1.32, -1.5] : [1.58, -0.3], [aside + 0.62, 1.55], [2.0, -0.98], [aside + 0.95, 0.75], [2.2, -2.2]][Math.floor(i / 2) % 6], side = i % 2 ? 1 : -1;
    P.root.position.set(C.x + side * wx, 0, C.z + wz - (i % 2) * 0.12);
    for (const g of [...P.body.children, ...P.r.hand.children]) if (g.isGroup && (g.position.z < -0.2 || g.parent === P.r.hand)) g.visible = false; // (a spear on the back or in the hand)
    P.root.rotation.y = Math.atan2(C.x - P.root.position.x, C.z + (wz > 0 ? -1.4 : 1.5) - P.root.position.z);
    const h = c ? (story.heroes || []).indexOf(c.id) : -1;
    if (h >= 0) { P.root.position.set(C.x + (h ? -1.36 : 1.36), 0.78, C.z + 1.3); P.root.rotation.y = Math.PI; add(boxGeo(0.86, 0.78, 0.9), M.wood, P.root.position.x, 0.39, P.root.position.z); } // beside the dais, turned to the people
    group.add(P.root);
    if (h >= 0) up = 2.3;
    return { P, c, up, side: P.root.position.x < C.x ? -1 : 1, hero: h >= 0, base: P.root.position.clone(), turn: P.root.rotation.y, ph: rand01(seed, 'proc', i) * 6 };
  });
  const gag = story.id === 'proclaim' && story.nth !== undefined ? versionOf(story) : -1;
  const works = gag >= 0 ? site({ group, M, C, tier: story.tier }) : null;
  const paper = scroll.children[0].material;
  // 0: the scroll loose in the wind, straws and leaves with it; 1: a mug; 2: the long scroll (a strip along a path) and its roll
  const stolen = gag === 0 ? new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.55, 3, 6), paper) : null;
  const leaves = gag === 0 ? Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), i % 2 ? M.clothRed : paper); m.visible = false; group.add(m); return m; }) : [];
  if (stolen) { stolen.castShadow = true; stolen.visible = false; group.add(stolen); }
  const mug = gag === 1 ? toolGeo('tankard', M) : null;
  if (mug) { mug.visible = false; K.l.hand.add(mug); }
  // the two flags of a vote (the critic, 2026-12-24: nobody saw what was chosen): A and B on their poles, each as high as its share
  const flags = story.flags && typeof document !== 'undefined' ? ['a', 'b'].map((k, i) => {
    const x = C.x + (i ? -1.14 : 1.14), z = C.z + 1.5, cv = document.createElement('canvas'), g = cv.getContext('2d');
    const pole = new THREE.Group(); pole.position.set(x, 0, z); group.add(pole); add(cylGeo(0.05, 0.06, 4.2, 8), M.woodDark, 0, 2.1, 0, pole); add(new THREE.SphereGeometry(0.1, 12, 8), M.gold || M.iron, 0, 4.25, 0, pole);
    cv.width = cv.height = 256; g.fillStyle = i ? '#1f4f9a' : '#a8241f'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#f2d27a'; g.lineWidth = 14; g.strokeRect(12, 12, 232, 232);
    g.fillStyle = '#fff3d0'; const what = story.flags.what?.[k]; if (DRAW[what]) { fitText(g, k.toUpperCase(), 62, 66, 90, 92, '#fff3d0'); DRAW[what](g, 138, 150, 168); } else fitText(g, k.toUpperCase(), 128, 138, 200, 190, '#fff3d0');
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
    const m = add(new THREE.PlaneGeometry(0.85, 0.85, 10, 1).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide }), x, 2, z - 0.12);
    return { m, k, pole, x, z, side: i ? -1 : 1 };
  }) : [];
  const long = gag === 2 ? longScroll(group, M, paper, C) : null;
  const lamp = new THREE.PointLight('#ffe4bd', 20, 13, 1.4); lamp.position.set(C.x - 1.4, 3.5, C.z - 2.3); group.add(lamp); // (a grey day: some light on the faces)
  const show = stageShow(gag >= 0 ? 'model' : story.show || (story.step === 'announce' || ['decree', 'treasury'].includes(story.id) ? story.id : ''), { group, M, C, seed, story, answer: story.answer, model: gag >= 0 ? buildings.model?.(TIERS.find((x) => x.id === story.tier)?.buildings?.[0]) : null }), mimes = story.flags ? choices({ group, M, C, story }) : null;
  const bands = story.id === 'football' ? crowd.map((g) => { const m = new THREE.Mesh(cylGeo(0.25, 0.33, 0.55, 26), g.side > 0 ? M.clothRed : M.clothBlue); m.position.y = 0.88; g.P.body.add(m); return m; }) : []; // (Reds on the left of the picture, Blues on the right, in their team's tabards)
  const labels = [...(crier ? [{ ...castTag(crier), P: K }] : []), ...crowd.filter((g) => g.c).map((g) => ({ ...castTag(g.c), P: g.P, up: g.up }))];
  const title = story.title || '';
  return {
    group,
    labels,
    crier: K,
    banner: `Hear ye! ${title}!`,
    focus: st.toWorld(C.x, 1.6, C.z + 1.5),
    cam(u) {
      // low over the crowd's heads, looking up at the crier, drifting in
      const k = ease(u);
      if (story.flags) return { pos: st.toWorld(C.x - 0.4 + 0.6 * k, 2.7, C.z - 6.7 + 0.6 * k), look: st.toWorld(C.x, 1.8, C.z + 0.6) }; // (wider: the two signs and who stands under each)
      if (show && story.id === 'pies') return { pos: st.toWorld(C.x - 1.0 + 0.3 * k, 2.15, C.z - 5.5 + 0.7 * k), look: st.toWorld(C.x - 0.42, 1.38, C.z + 0.3) }; // (near the one who eats)
      if (gag >= 0) { const z = ease(clamp01((u - 0.7) / 0.14)); return { pos: st.toWorld(C.x - 0.55 + 0.8 * k, 2.85 - 0.55 * z, C.z - 6.1 + 0.7 * k + 1.0 * z), look: st.toWorld(C.x, 1.42 - 0.2 * z, C.z + 0.6 - 0.4 * z) }; } // (nearer when the cloth is off)
      if (story.id === 'treasury' || (story.id === 'riddle' && story.step === 'answer')) return { pos: st.toWorld(C.x - 0.55 + 0.6 * k, 2.8, C.z - 6.9 + 0.4 * k), look: st.toWorld(C.x - 0.1, 1.45, C.z + 0.6) };
      if (['race', 'joust'].includes(story.id)) return { pos: st.toWorld(C.x - 0.3 + 0.6 * k, 2.3, C.z - 8.1), look: st.toWorld(C.x, 1.5, C.z + 0.6) }; // (far enough for the whole rider)
      if (story.id === 'crusade' && story.step === 'announce' && u < 0.17) { const q = u / 0.17; return { pos: st.toWorld(C.x - 0.5 + 0.2 * q, 2.0, C.z - 2.9 + 0.2 * q), look: st.toWorld(C.x, 1.15, C.z), fov: 48 }; } // (first the empty cushion, very near)
      if (story.id === 'football') return { pos: st.toWorld(C.x - 0.4 + 0.6 * k, 2.6, C.z - 7.1 + 0.4 * k), look: st.toWorld(C.x, 1.6, C.z + 0.6) };
      return { pos: st.toWorld(C.x - 0.55 + 0.8 * k, 2.85, C.z - 6.1 + (story.id === 'guild' ? 0.35 : 0.7) * k), look: st.toWorld(C.x, 1.42, C.z + 0.6) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      const ringing = u < READ, cheer = u > (gag < 0 ? DONE : 0.7);
      works?.(t);
      show?.(t, u, cheer);
      if (show && story.flags) { const k = ease(clamp01((u - DONE) / 0.05)); show.front.visible = k > 0; show.front.scale.setScalar(Math.max(0.01, k)); } // (what won is brought in when it has won)
      for (const { m, k, pole, x, z, side } of flags) { // they climb while he reads the count; the one that wins to the top
        const p = m.geometry.attributes.position, up = story.flags.count ? ease(clamp01((u - 0.28) / 0.34)) : 0.62 + 0.03 * Math.sin(t * 2);
        const lost = story.flags.count && story.flags[k] < 1 ? ease(clamp01((u - DONE) / 0.05)) : 0;
        m.position.y = lerp(1.75 + 1.95 * (story.flags.count ? story.flags[k] * up : up), 1.25, lost); m.rotation.z = 0.5 * lost * (k === 'a' ? 1 : -1); // (the one that lost comes down with a thump)
        if (!story.flags.count) { const a = k === 'a' ? 0.26 : 0.5, w = ease(clamp01((u - a) / 0.06)) * (1 - ease(clamp01((u - a - 0.18) / 0.06))); m.scale.setScalar(1 + 0.6 * w); m.position.set(x - 0.12 * side * w, m.position.y - 0.12 * w, z - 0.12 - 0.4 * w); m.rotation.z += 0.07 * w * Math.sin(t * 9); } // (first the one, then the other is held out to us)
        if (story.flags.count) { // ...and falls over with its pole; the one that won is lifted by those who asked for it
          const f = Math.min(1, Math.max(0, (u - DONE - 0.04) * (t1 - t0) / 0.7)) ** 2, a = story.flags[k] < 1 ? 1.42 * f : 0, h = m.position.y; pole.rotation.x = a; m.position.set(x, h * Math.cos(a), z + h * Math.sin(a)).add(new THREE.Vector3(0, 0.12 * Math.sin(a), -0.12 * Math.cos(a))); m.rotation.x = a;
          if (story.flags[k] >= 1) { const w = ease(clamp01((u - DONE - 0.02) / 0.07)); m.position.lerp(new THREE.Vector3(C.x + side * 1.3, 2.42 + 0.3 * Math.abs(Math.sin(t * 8)), C.z - 0.35), w); m.rotation.z = 0.06 * w * Math.sin(t * 8); m.scale.setScalar(1 + 0.15 * w); }
        }
        for (let i = 0; i < p.count; i++) p.setZ(i, 0.07 * Math.sin(t * 6 + p.getX(i) * 5) * (0.5 + Math.abs(p.getX(i))));
        p.needsUpdate = true;
      }
      bell.visible = ringing;
      scroll.visible = !ringing;
      if (ringing) {
        K.r.g.rotation.set(-2.2, 0, -0.25 + 0.35 * Math.sin(t * 16));
        K.l.g.rotation.set(-0.2, 0, 0.1);
      } else {
        // the scroll held open in front of the chest with both hands; read, it is rolled up and both arms go up
        const lift = ease(clamp01((u - DONE) / 0.1));
        scroll.visible = lift < 0.5;
        K.r.g.rotation.set(-1.25 - 1.5 * lift, 0, -0.12 + 0.5 * lift); K.l.g.rotation.set(-1.25 - 1.5 * lift, 0, 0.12 - 0.5 * lift);
      }
      K.body.rotation.set(0, 0, 0);
      if (gag >= 0 && !ringing) {
        const up = ease(clamp01((u - 0.7) / 0.08)), arms = (a, z = 0.12) => { K.r.g.rotation.set(lerp(a, -2.75, up), 0, lerp(-z, 0.38, up)); K.l.g.rotation.set(lerp(a, -2.75, up), 0, lerp(z, -0.38, up)); };
        if (gag === 0) {
          // read until the gust; then the scroll goes round and round and up, he reaches after it, jumps... and shouts the rest
          const gone = clamp01((u - 0.4) / 0.4), away = u > 0.4;
          scroll.visible = !away;
          stolen.visible = away && gone < 1;
          const a = gone * 9;
          stolen.position.set(C.x + 0.1 + Math.sin(a) * (0.3 + 1.1 * gone), 2.0 + 2.9 * gone * gone + 0.25 * Math.sin(gone * 14), C.z + 0.85 + (Math.cos(a) - 1) * (0.2 + 0.5 * gone));
          stolen.rotation.set(1.2 * Math.sin(a), a, 0.8 * Math.cos(a * 1.3));
          const pos = stolen.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.05 * Math.sin(t * 22 + pos.getY(i) * 9));
          pos.needsUpdate = true;
          leaves.forEach((m, i) => {
            const r = (k) => rand01(seed, 'gust', i, k), q = (u - 0.36 - r(0) * 0.12) / 0.4;
            m.visible = q > 0 && q < 1;
            m.position.set(C.x - 3.2 + 7 * q + Math.sin(q * 9 + i) * 0.4, 0.4 + r(1) * 2.4 + 1.4 * q, C.z + r(2) * 2 - 0.6);
            m.rotation.set(q * 14 + i, q * 11, i);
          });
          arms(-1.25 - (away ? 1.35 : 0));
          if (away && up < 1) { K.r.g.rotation.x = -2.9 + 0.3 * Math.sin(t * 13); K.body.rotation.set(0, 0.5 * Math.sin(t * 9), 0.12 * Math.sin(t * 11)); }
          K.root.position.y = 0.7 + (away && gone < 0.75 ? 0.22 * Math.abs(Math.sin(t * 9)) : 0);
        } else if (gag === 1) {
          // he opens the scroll, draws breath... nothing; a hand at the throat, a cough; a sip from the mug; then it comes out all at once
          const cough = u > 0.36 && u < 0.54, sip = u >= 0.54 && u < 0.7;
          scroll.visible = u < 0.54;
          mug.visible = sip;
          arms(-1.25);
          if (u < 0.36) K.body.rotation.x = -0.18 * Math.sin(clamp01((u - READ) / 0.11) * Math.PI);
          if (cough) { K.body.rotation.x = 0.28 * Math.abs(Math.sin(t * 9)); K.r.g.rotation.set(-1.9, 0, 0.55); }
          if (sip) { const k = ease((u - 0.54) / 0.05); K.l.g.rotation.set(-1.25 - 0.95 * k, 0, -0.35 * k); K.r.g.rotation.set(-0.3, 0, -0.1); K.body.rotation.x = -0.3 * k; }
        } else {
          // the end of the scroll slips out of the hands: over the red cloth, across the paving, through the crowd
          const run = ease(clamp01((u - 0.36) / 0.3));
          scroll.visible = u < 0.36;
          long(u < 0.36 ? -1 : run, t);
          arms(-1.25);
          if (u > 0.4 && up < 1) K.body.rotation.x = 0.35 * ease((u - 0.4) / 0.1) * (1 - up); // looks where it went
          if (up > 0) { K.r.g.rotation.x = lerp(-1.25, -2.75, up); K.l.g.rotation.set(-1.25, 0, 0.12); }
        }
      } else if (long) long(-1, t);
      crowd.forEach(({ P, ph, hero }, i) => {
        const b = t * 8 + ph;
        P.body.rotation.set(0, 0, 0);
        for (const e of [P.r.elbow, P.l.elbow]) if (e) { e.userData.rest ??= e.rotation.clone(); e.rotation.copy(e.userData.rest); }
        for (const l of P.legs) l.rotation.x = 0;
        if (gag === 2) {
          // the middle ones step out of its way and look down at it
          const x = P.root.position.x - C.x, hx = (P.root.userData.x0 ??= P.root.position.x), way = hx - C.x >= 0 ? 1 : -1, step = Math.max(0, 0.75 - Math.abs(hx - C.x));
          const k = ease(clamp01((u - 0.4 - (i < 5 ? 0 : 0.06)) / 0.09));
          P.root.position.x = hx + way * step * k;
          if (u > 0.42 && !cheer && Math.abs(x) < 1.6) P.body.rotation.set(0.3, way * -0.5, 0);
        }
        if (cheer) { P.r.g.rotation.set(-2.7 + 0.3 * Math.sin(b), 0, -0.2); P.l.g.rotation.set(i % 2 ? -2.6 : -0.3, 0, 0.2); P.root.position.y = 0.1 * Math.abs(Math.sin(b)); }
        else if (gag === 0 && u > 0.42) { P.r.g.rotation.set(-2.3 + 0.2 * Math.sin(b), 0, 0.15); P.l.g.rotation.set(-0.2, 0, 0.05); P.body.rotation.x = -0.18; P.root.position.y = 0; } // "there it goes!"
        else if (gag === 1 && u > 0.36) { P.body.rotation.x = 0.3 * ease((u - 0.36) / 0.08); P.r.g.rotation.set(-2.2, 0, -0.55); P.l.g.rotation.set(-0.2, 0, 0.05); P.root.position.y = 0; } // a hand to the ear
        else { P.r.g.rotation.set(-0.2, 0, -0.05); P.l.g.rotation.set(-0.2, 0, 0.05); P.root.position.y = 0; }
        if (hero) P.root.position.y = 0.78 + (u > 0.3 ? 0.08 * Math.abs(Math.sin(t * 7)) : 0);
        if (hero && !cheer) { const k = ease(clamp01((u - 0.3) / 0.08)), w = 0.25 * Math.sin(t * 9); P.r.g.rotation.set(-0.2 - 2.5 * k, 0, -0.35 * k + w * k); P.l.g.rotation.set(-0.2, 0, 0.9 * k); } // a hand on the hip, the other waves
        if (P.hat && i % 4 < 2) { /* (those beside the dais: a hat near the camera is a grey disc) */ const T = 1.15, q = hero && show?.act ? 0 : cheer ? ((t + ph) % T) / T : 0, /* (day 74: the winners' caps flew before their faces) */ a = clamp01((u - (gag < 0 ? DONE : 0.7)) / 0.04) * (1 - clamp01((u - 0.96) / 0.03)); P.hat.position.y = (P.hat.userData.y0 ??= P.hat.position.y) + a * 5.2 * q * (1 - q); P.hat.rotation.x = a * TAU * q; } // a cap thrown up, turning over, and caught
      });
      if (show?.act || mimes) { for (const e of [K.r.elbow, K.l.elbow]) if (e) { e.userData.rest ??= e.rotation.clone(); e.rotation.copy(e.userData.rest); } show?.act?.(t, u, cheer, { crowd, K, T: t1 - t0, C }); mimes?.(t, u, crowd, DONE); }
      for (const l of labels) l.pos.copy(l.P.root.position).setY(l.P.root.position.y + (l.up ?? 2.3)).applyMatrix4(group.matrix);
    },
  };
}

const lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;

/** The new building's site behind the dais: a wall half up, the scaffold, a block on the crane, two masons, a board with its name. */
function site({ group, M, C, tier }) {
  const id = TIERS.find((x) => x.id === tier)?.buildings?.[0], g = new THREE.Group();
  g.position.set(C.x - 1.95, 0, C.z + 3.5);
  group.add(g);
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row > 2 ? 2 : 0); i++) add(boxGeo(0.56, 0.33, 0.45), (i + row) % 2 ? M.stone : M.stoneDark, -1.15 + i * 0.58 + (row % 2) * 0.2, 0.17 + row * 0.345, 0.55);
  for (const x of [-1.4, 1.5]) for (const z of [-0.35, 0.05]) add(cylGeo(0.05, 0.06, 3.9, 6), M.woodDark, x, 1.95, z);
  for (const y of [1.45, 2.9]) { add(boxGeo(3.2, 0.07, 0.6), M.wood, 0.05, y, -0.15); add(cylGeo(0.04, 0.04, 3.2, 6).rotateZ(Math.PI / 2), M.woodDark, 0.05, y + 0.75, -0.4); }
  const crane = new THREE.Group();
  crane.position.set(0.9, 3.9, 0.3);
  g.add(crane);
  add(cylGeo(0.06, 0.07, 2.2, 6).rotateZ(Math.PI / 2), M.woodDark, 0, 0, 0, crane);
  const hang = new THREE.Group();
  hang.position.set(-0.95, 0, 0);
  crane.add(hang);
  add(cylGeo(0.012, 0.012, 1.7, 4), M.woodDark, 0, -0.85, 0, hang);
  add(boxGeo(0.5, 0.32, 0.4), M.stone, 0, -1.85, 0, hang);
  if (id && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const x = c.getContext('2d'), name = BUILDINGS[id].label.replace(/^the /, '');
    x.fillStyle = '#e9d9b0'; x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#4a2e1a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let px = 76;
    do x.font = `bold ${px}px Georgia, serif`; while (x.measureText(name).width > 480 && (px -= 4) > 20);
    x.fillText(name, 256, 68);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(1.7, 0.43).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), 0.4, 2.3, -0.5);
    add(boxGeo(1.8, 0.51, 0.04), M.woodDark, 0.4, 2.3, -0.46);
  }
  const masons = [[-0.6, 1.49, 1], [0.7, 2.94, -1]].map(([x, y, s], i) => {
    const P = person(M, JOBS[i ? 'mason' : 'carpenter']?.color || '#8a6d4f');
    P.root.position.set(x, y, -0.12);
    P.root.rotation.y = i ? Math.PI : 0.3 * s;
    P.r.hand.add(toolGeo('hammer', M));
    g.add(P.root);
    return P;
  });
  return (t) => {
    masons.forEach((P, i) => { const k = Math.abs(Math.sin(t * 5 + i)); P.r.g.rotation.set(-1.0 - 1.2 * k, 0, 0); P.l.g.rotation.set(-0.9, 0, 0.15); P.body.rotation.x = 0.2; });
    hang.rotation.z = 0.12 * Math.sin(t * 1.6);
  };
}

/** The scroll that never ends: from the crier's hands down the dais and along the paving toward the camera; (k 0..1 how far, t), k < 0 hides it. */
function longScroll(group, M, paper, C) {
  const pts = [[2.02, 0.74], [1.75, 0.78], [1.2, 0.8], [0.68, 0.8], [0.4, 0.66], [0.12, 0.45], [0.09, 0.1], [0.09, -4.6]].map(([y, z]) => new THREE.Vector3(C.x, y, C.z + z));
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const at = (s, out) => { let i = 1; while (i < pts.length - 1 && lens[i] < s) i++; return out.lerpVectors(pts[i - 1], pts[i], Math.min(1, (s - lens[i - 1]) / (lens[i] - lens[i - 1]))); };
  const N = 60, geo = new THREE.PlaneGeometry(0.44, 1, 1, N), strip = new THREE.Mesh(geo, paper);
  strip.receiveShadow = true; strip.frustumCulled = false;
  const roll = new THREE.Mesh(cylGeo(0.09, 0.09, 0.5, 12).rotateZ(Math.PI / 2), paper);
  roll.castShadow = true;
  // the lines of writing, dark strokes across the paper
  const ink = new THREE.MeshBasicMaterial({ color: '#5a4630', side: THREE.DoubleSide }), rows = Array.from({ length: 34 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2 + 0.14 * ((i * 7) % 5) / 4, 0.035), ink); group.add(m); return m; });
  group.add(strip, roll);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), total = lens.at(-1);
  return (k, t) => {
    strip.visible = roll.visible = k >= 0;
    const L = 0.35 + (total - 0.35) * Math.max(0, k), a = geo.attributes.position;
    for (let i = 0; i <= N; i++) {
      at((i / N) * L, p);
      for (const s of [0, 1]) a.setXYZ(i * 2 + s, C.x + (s ? 0.22 : -0.22), p.y + 0.012 * Math.sin(i * 1.7 + t * 2) + 0.012, p.z);
    }
    a.needsUpdate = true;
    geo.computeVertexNormals();
    at(L, p);
    roll.position.copy(p).y += 0.09;
    roll.rotation.x = -L * 9;
    rows.forEach((m, i) => {
      const s = 0.25 + i * 0.19;
      m.visible = k >= 0 && s < L - 0.1;
      at(s, p); at(s + 0.02, q);
      m.position.copy(p); m.position.x = C.x + (i % 3 - 1) * 0.02;
      const steep = Math.abs(q.y - p.y) > Math.abs(q.z - p.z);
      if (steep) { m.position.z -= 0.02; m.rotation.set(0, 0, 0); } else { m.position.y += 0.032; m.rotation.set(-Math.PI / 2, 0, 0); }
    });
  };
}
