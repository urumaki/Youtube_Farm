// The King's pardon (owner 2026-12-14: each time the parser is fixed for jobs it changed wrongly, an informant had lied to
// the King about those villagers; then the King pardons them and gives each 100 gold). Two shots in the throne room
// (throne.js's hall): 'lie', the informant kneels, the King reads his scroll, shakes his head, tears it in two and points
// to the door, and the informant scurries off down the carpet and out (comic: nobody hurt, a hood and quick little steps);
// then 'gold', the villagers stand in a row before the dais, the King comes down and puts a purse of gold in each one's
// hand from the open chest, they turn to the hall and hold it up under a shower of coins. The informant is nobody's
// villager: no name, never a commenter.
import * as THREE from 'three';
import { reach } from './masterpiece.js';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { appleHome } from '../../../sim/stories.js';
import { person, stride, legPose, castTag, ease, clamp01, flicker, castPerson } from './common.js';
import { rand01 } from '../../../sim/prng.js';

const KNEEL_Z = -5.2, KING = new THREE.Vector3(0, 0.6, -8.15);
const ROW_Z = -6.3; // where the pardoned stand, facing the throne
const CHEST = new THREE.Vector3(1.9, 0.6, -8.4); // on the dais, at the King's left hand

/** The purses are brown leather: white they read as snowballs or mittens. */
const brown = (g) => { g.traverse((m) => { if (m.isMesh) m.material = LEATHER; }); return g; }, LEATHER = new THREE.MeshStandardMaterial({ color: '#8a5a2e', roughness: 0.9 });
export function buildPardon(args) {
  const { story, M, seed } = args;
  const heroes = (story.heroes || []).slice(0, 4);
  if (!heroes.length) return null;
  const gold = story.step === 'gold';
  const group = new THREE.Group();
  group.position.set(0, CASTLE.ground - 60, 0); // under the castle, as the throne room
  group.visible = false;
  const toWorld = (v) => v.clone().add(group.position);
  const { flames, lights, fill } = throneHall(M, group, { apple: appleHome(args.state) });
  const K = king(M, { seated: false });
  K.root.position.copy(KING);
  group.add(K.root);
  const guards = [-1, 1].map((s) => { const g = bannerGuard(M); g.P.root.position.set(s * 2.6, 0.6, -9.1); group.add(g.P.root); return g.P; });
  const labels = [{ pos: toWorld(new THREE.Vector3(KING.x, KING.y + 2.45, KING.z)), title: 'The King', sub: '', fixed: true }];
  const tmp = new THREE.Vector3();
  const sn = Number(seed || 1);

  // the named villagers of the day line the carpet (and, on the first shot, the pardoned among them, at the front)
  const line = [...(gold ? [] : heroes), ...(story.crowd || [])].slice(0, 8);
  const crowd = line.map((c, i) => {
    const s = i % 2 ? 1 : -1, z = -4.4 + Math.floor(i / 2) * 2.1;
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    P.root.position.set(s * 2.0, 0, z);
    P.root.rotation.y = -s * Math.PI / 2 + s * 0.35;
    group.add(P.root);
    const tag = { ...castTag(c), P };
    labels.push(tag);
    return { P, i, hero: heroes.includes(c), tag };
  });

  if (!gold) return lieShot();
  return goldShot();

  // ------------------------------------------------------------------ 'lie': the informant found out
  function lieShot() {
    // the informant: a drab cloak and a round hood over the head, open at the face (no pointed hat: nothing like a wizard)
    const I = person(M, '#4b4650');
    const drab = new THREE.MeshStandardMaterial({ color: '#3a3540', roughness: 0.95, side: THREE.DoubleSide });
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.62).translate(0, 1.16, -0.02), drab);
    hood.castShadow = true;
    I.body.add(hood);
    if (I.hat) I.hat.visible = false; // the hood is all he wears on his head
    const cape = new THREE.Mesh(cylGeo(0.24, 0.4, 0.95, 14, 4, true).translate(0, 0.42, -0.04), drab);
    cape.castShadow = true;
    I.body.add(cape);
    group.add(I.root);
    const iTag = { pos: new THREE.Vector3(), title: 'The Informant', sub: 'He told the King...', P: I };
    labels.push(iTag);
    // the scroll, held open by the King, then torn in two halves that drop to the floor
    const paper = new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9, side: THREE.DoubleSide });
    const ink = new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: 1 });
    const halves = [-1, 1].map((s) => {
      const h = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.6).translate(s * 0.135, 0, 0), paper);
      m.castShadow = true;
      h.add(m);
      const rod = new THREE.Mesh(cylGeo(0.03, 0.03, 0.29, 10).rotateZ(Math.PI / 2).translate(s * 0.145, 0.3, 0), M.wood);
      h.add(rod);
      for (let i = 0; i < 5; i++) for (const z of [-0.006, 0.006]) h.add(new THREE.Mesh(boxGeo(0.2 - 0.05 * ((i * 2) % 3), 0.022, 0.004).translate(s * 0.13, 0.17 - 0.09 * i, z), ink)); // (writing on it: one written sheet, not two white cloths)
      group.add(h);
      return h;
    });
    const READ = 0.34, SHAKE = 0.46, TEAR = 0.52, POINT = 0.58, RUN = 0.62, FALL = 0.78;
    /** Where the liar is: running, then flat on his belly along the carpet, up again and out. */
    const runZ = (u) => { const a = clamp01((u - RUN) / (FALL - RUN)), b = clamp01((u - FALL) / 0.09), c = clamp01((u - FALL - 0.12) / (1 - FALL - 0.12)); return KNEEL_Z + 5.6 * a + 1.6 * (1 - (1 - b) ** 2) + 0.5 * c; }; // (one clear fall, and he stays down: he crawls to the door)
    return {
      group, labels, interior: true,
      banner: 'The informant lied!',
      focus: toWorld(new THREE.Vector3(0, 1.5, -7.2)),
      cam(u) {
        // (the critic, 2026-12-24: a back, then an empty carpet) from the dais on the liar's face; round to the King who tears
        // the scroll; then before the liar as he runs, the King pointing behind him, the hall on both sides
        if (u < READ) { const k = ease(u / READ); return { pos: toWorld(new THREE.Vector3(0.75 - 0.35 * k, 1.35 - 0.05 * k, -7.95 + 0.3 * k)), look: toWorld(new THREE.Vector3(0, 0.72, KNEEL_Z)), fov: 56 }; }
        if (u < RUN - 0.03) { const k = ease((u - READ) / (RUN - 0.03 - READ)); return { pos: toWorld(new THREE.Vector3(1.75 - 0.2 * k, 2.2, -3.0 - 0.8 * k)), look: toWorld(new THREE.Vector3(0.1, 1.55, -7.8)), fov: 56 }; }
        if (u >= FALL) { const z = runZ(u); return { pos: toWorld(new THREE.Vector3(2.9, 1.75, z + 3.1)), look: toWorld(new THREE.Vector3(0, 0.62, z + 0.7)), fov: 54 }; } // (flat on the carpet: seen from the side, whole)
        const z = runZ(u); return { pos: toWorld(new THREE.Vector3(0.75, 1.9, Math.min(9.6, Math.max(-2.6, z + 4.2)))), look: toWorld(new THREE.Vector3(0.05, 1.05, z - 0.6)), fov: 58 };
      },
      update(t, t0, t1) {
        const on = setOn(t, t0, t1);
        if (!on) return;
        const u = clamp01((t - t0) / (t1 - t0));
        // the King: reads the scroll, shakes his head, tears it, points at the door
        const shake = u > READ && u < SHAKE ? Math.sin((u - READ) * 90) * 0.35 : 0;
        K.body.rotation.y = shake * 0.6; // the whole crowned head and shoulders: no!
        const torn = u >= TEAR;
        if (!torn) {
          const lift = u < SHAKE ? 1 : 1 - clamp01((u - SHAKE) / 0.03) * 0.15;
          for (const [k, s] of [['r', 1], ['l', -1]]) reach(K, k, new THREE.Vector3(s * 0.27, 1.52 * lift, 0.52)); // (a hand on each side of it)
          halves.forEach((h, i) => { h.position.set(KING.x, KING.y + 1.25, KING.z + 0.55); h.rotation.set(-0.25, 0, 0); });
        } else {
          const f = clamp01((u - TEAR) / 0.1);
          halves.forEach((h, i) => {
            const s = i ? 1 : -1;
            h.position.set(KING.x + s * (0.15 + 0.5 * f), KING.y + 1.25 - 1.1 * f * f, KING.z + 0.55 + 0.4 * f);
            h.rotation.set(-0.25 + 1.3 * f, s * 0.8 * f, s * 2.2 * f);
          });
          K.r.elbow?.rotation.set(0, 0, 0); K.l.elbow?.rotation.set(0, 0, 0);
          const point = clamp01((u - POINT) / 0.05);
          K.r.g.rotation.set(-1.0 - 0.6 * point, 0, 0.1); // the right arm out along the carpet, to the door
          K.l.g.rotation.set(-0.3, 0, 0.15);
          K.root.rotation.y = 0;
        }
        // the informant: kneeling, up with a start once the scroll is torn, then off down the carpet at a scurry, past the
        // camera and out of the door
        const rise = clamp01((u - POINT) / 0.05), run = clamp01((u - RUN) / 0.34), fall = ease(clamp01((u - FALL + 0.015) / 0.035)), crawl = ease(clamp01((u - FALL - 0.12) / 0.03));
        const kneel = 1 - rise;
        const z = runZ(u), gulp = u < READ ? Math.sin(t * 2.4) : 0;
        I.root.position.set(0.15 * Math.sin(run * 14), -0.45 * kneel + 0.16 * fall, z); I.root.rotation.x = 1.45 * fall - 0.16 * crawl; /* (up on his elbows: he crawls) */
        I.root.rotation.y = rise < 0.5 ? Math.PI : 0; // to the throne, then round to the door
        if (run > 0) { stride(I, (t - t0) * 15, 0.75 * (1 - fall)); I.body.rotation.x = 0.3 * (1 - fall); const w = 0.35 * Math.sin(t * 24); I.r.g.rotation.set(-2.7 + w * (1 - fall) + 0.35 * crawl * Math.sin(t * 9), 0, -0.35); I.l.g.rotation.set(-2.7 - w * (1 - fall) - 0.35 * crawl * Math.sin(t * 9), 0, 0.35); if (crawl > 0) { legPose(I, 0, 0.45 * Math.sin(t * 9), 0.7 + 0.6 * Math.sin(t * 9)); legPose(I, 1, -0.45 * Math.sin(t * 9), 0.7 - 0.6 * Math.sin(t * 9)); } }
        else {
          legPose(I, 0, -1.9 * kneel, 1.9 * kneel); legPose(I, 1, 1.05 * kneel, 0.52 * kneel);
          I.body.rotation.x = 0.4 * kneel + (torn ? -0.4 : 0); I.body.rotation.z = u < READ ? 0.035 * Math.sin(t * 31) : 0; // he flinches back at the tear
          I.body.rotation.y = 0.55 * gulp; I.r.g.rotation.set(torn ? -2.6 : -1.15, 0, torn ? -0.2 : -0.5 - 0.05 * Math.sin(t * 26)); I.l.g.rotation.set(torn ? -2.6 : -1.15, 0, torn ? 0.2 : 0.5 + 0.05 * Math.sin(t * 26)); if (!torn) { const w = 0.03 * Math.sin(t * 17); I.root.updateWorldMatrix(true, true); reach(I, 'r', new THREE.Vector3(0.05, 0.98 + w, 0.44)); reach(I, 'l', new THREE.Vector3(-0.05, 0.98 - w, 0.44)); } else for (const k of ['r', 'l']) I[k].elbow?.rotation.set(0, 0, 0); // the hands wrung, the eyes to one side and the other; then hands up: caught!
        }
        I.root.visible = true;
        iTag.sub = torn ? 'He lied to the King!' : 'He told the King...';
        iTag.hidden = fall > 0.1;
        // the hall: the pardoned (whose names he had wrongly reported) look at each other, then point at him as he runs
        for (const { P, i, hero } of crowd) {
          const ph = t * 7 + i;
          if (u > RUN) { const d = I.root.position.clone().sub(P.root.position), side = Math.sign(P.root.position.x); P.root.rotation.y = Math.atan2(d.x, d.z); P.r.g.rotation.set(-1.45 + 0.12 * Math.sin(ph), 0, 0); P.l.g.rotation.set(hero ? -2.6 + 0.2 * Math.sin(ph) : -0.6 - 0.3 * Math.sin(ph * 2), 0, 0.2); P.root.position.x = side * 2.0; P.root.position.y = 0.12 * Math.abs(Math.sin(ph * 1.2)); }
          else { const side = Math.sign(P.root.position.x); P.root.rotation.y = -side * Math.PI / 2 + side * 0.35; P.root.position.y = 0; }
          if (u > RUN) continue;
          if (torn) { P.r.g.rotation.set(-0.8, 0, -0.5); P.l.g.rotation.set(-0.8, 0, 0.5); } // a gasp: hands to the face
          else { P.r.g.rotation.set(-0.15, 0, -0.2); P.l.g.rotation.set(-0.15, 0, 0.2); }
        }
        guards.forEach((P) => P.r.g.rotation.set(-0.35, 0, 0));
        flames.forEach((f, k) => flicker(f, t, k * 2));
        follow();
      },
    };
  }

  // ------------------------------------------------------------------ 'gold': pardoned, 100 gold each
  function goldShot() {
    const n = heroes.length;
    const xs = heroes.map((_, i) => (i - (n - 1) / 2) * 0.95);
    const row = heroes.map((c, i) => {
      const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
      P.root.position.set(xs[i], 0, ROW_Z);
      P.root.rotation.y = Math.PI;
      group.add(P.root);
      const tag = { ...castTag(c), P, sub0: castTag(c).sub };
      labels.push(tag);
      const purse = brown(toolGeo('sack', M));
      purse.scale.setScalar(0.42);
      purse.visible = false;
      P.r.hand.add(purse);
      return { P, tag, purse, at: 0.24 + 0.28 * (n > 1 ? i / (n - 1) : 0) };
    });
    // the chest, open, full of coins that shine
    const coinMat = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.9, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.6 });
    const chest = new THREE.Group();
    const cb = (geo, mat, parent = chest) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; parent.add(o); return o; };
    cb(boxGeo(1.0, 0.55, 0.65).translate(0, 0.28, 0), M.woodDark);
    for (const x of [-0.4, 0, 0.4]) cb(boxGeo(0.06, 0.57, 0.67).translate(x, 0.29, 0), M.iron);
    const lid = new THREE.Group();
    lid.position.set(0, 0.55, -0.32);
    lid.rotation.x = -1.9;
    chest.add(lid);
    cb(cylGeo(0.32, 0.32, 1.0, 12, 4, false).rotateZ(Math.PI / 2).scale(1, 0.5, 1).translate(0, 0, 0.32), M.woodDark, lid);
    for (let i = 0; i < 36; i++) cb(cylGeo(0.05, 0.05, 0.015, 10).translate(-0.4 + rand01(sn, 'pc', i) * 0.8, 0.53 + rand01(sn, 'pc', i, 1) * 0.04, -0.26 + rand01(sn, 'pc', i, 2) * 0.52), coinMat);
    chest.position.copy(CHEST);
    chest.rotation.y = -0.5;
    group.add(chest);
    const glow = new THREE.PointLight('#ffc860', 0, 5, 1.5);
    glow.position.set(0, 0.9, 0);
    chest.add(glow);
    // the shower of coins over the row once all have their purse
    const rain = Array.from({ length: 70 }, (_, i) => {
      const m = new THREE.Mesh(cylGeo(0.06, 0.06, 0.015, 10), coinMat);
      m.visible = false;
      group.add(m);
      return { m, x: (rand01(sn, 'pr', i) - 0.5) * 4.4, z: ROW_Z + (rand01(sn, 'pr', i, 1) - 0.5) * 2.6, f: rand01(sn, 'pr', i, 2), s: 0.35 + 0.25 * rand01(sn, 'pr', i, 3) };
    });
    const purseInKing = brown(toolGeo('sack', M));
    purseInKing.scale.setScalar(0.42);
    K.r.hand.add(purseInKing);
    const DOWN = 0.18, TURN = 0.6;
    guards.forEach((P, i) => P.root.position.set((i ? 1 : -1) * 3.7, 0.6, -9.9)); // out of the camera's way, by the walls
    return {
      group, labels, interior: true,
      banner: 'Pardoned by the King!',
      focus: toWorld(new THREE.Vector3(0, 1.4, ROW_Z - 0.6)),
      cam(u) {
        const k = ease(u);
        // from the side, off the dais: the purse goes from the King's hand to theirs, the faces toward us
        return { pos: toWorld(new THREE.Vector3(-3.2 + 0.6 * k, 2.95, -9.6)), look: toWorld(new THREE.Vector3(-0.2 + 0.25 * k, 1.15, ROW_Z - 0.2)), fov: 58 };
      },
      update(t, t0, t1) {
        const on = setOn(t, t0, t1);
        glow.intensity = on ? 3 : 0;
        if (!on) return;
        const u = clamp01((t - t0) / (t1 - t0));
        // the King: down off the dais, then along the row, a purse from the chest into each hand
        const down = ease(clamp01(u / DOWN));
        const giving = row.findIndex((h) => u < h.at + 0.04);
        const at = giving < 0 ? row.length - 1 : giving, last = giving < 0; // (all given: he steps aside, to the end of the row)
        const kx = u < DOWN ? 0 : xs[at] + 0.95 * ease(clamp01((u - row.at(-1).at - 0.04) / 0.08)) - (at ? (xs[at] - xs[at - 1]) * (1 - ease(clamp01((u - row[at - 1].at - 0.04) / 0.08))) : 0);
        K.root.position.set(kx, THREE.MathUtils.lerp(KING.y, 0.3, down), THREE.MathUtils.lerp(KING.z, ROW_Z - 1.0, down));
        if ((down > 0 && down < 1) || (!last && Math.abs(kx - xs[at]) > 0.05)) stride(K, t * 6, 0.3); else stride(K, 0, 0); K.root.rotation.y = -0.6 * (last ? ease(clamp01((u - row.at(-1).at - 0.1) / 0.06)) : 0);
        const handing = giving >= 0 && u > row[giving].at - 0.06;
        K.r.g.rotation.set(handing ? -1.35 : -0.5, 0, -0.1);
        K.l.g.rotation.set(-0.3, 0, 0.15);
        purseInKing.visible = giving >= 0 && u > DOWN;
        if (u > row.at(-1).at + 0.1) { K.r.g.rotation.set(-2.5 + 0.2 * Math.sin(t * 8), 0, -0.2); K.l.g.rotation.set(-2.5 - 0.2 * Math.sin(t * 8), 0, 0.2); }
        // the pardoned: a bow as the purse is given, then the purse held up high
        const turn = ease(clamp01((u - TURN) / 0.06));
        row.forEach((h, i) => {
          const got = u >= h.at;
          h.purse.visible = got;
          const bow = Math.exp(-(((u - h.at) / 0.04) ** 2));
          h.P.body.rotation.x = 0.35 * bow; h.P.root.rotation.y = Math.PI + 0.95 * turn; h.P.root.position.y = 0.14 * turn * Math.abs(Math.sin(t * 7 + i * 1.7));
          if (turn > 0.9) { h.P.r.g.rotation.set(-2.8 + 0.15 * Math.sin(t * 8 + i), 0, -0.25); h.P.l.g.rotation.set(-2.5, 0, 0.3); }
          else { h.P.r.g.rotation.set(got ? -1.2 : -0.15, 0, -0.1); h.P.l.g.rotation.set(-0.15, 0, 0.1); }
          h.tag.sub = got ? 'Pardoned! +100 gold' : h.tag.sub0;
        });
        const shower = clamp01((u - TURN) / 0.1);
        for (const c of rain) {
          const f = (t * c.s + c.f) % 1;
          c.m.visible = shower > c.f;
          c.m.position.set(c.x + 0.15 * Math.sin(t * 2 + c.f * 9), 4.2 - 4.1 * f, c.z);
          c.m.rotation.set(t * 5 + c.f * 6, 0, t * 3);
        }
        for (const { P, i } of crowd) {
          const cheer = u > TURN;
          P.r.g.rotation.set(cheer ? -2.7 + 0.3 * Math.sin(t * 8 + i) : -0.15, 0, -0.2);
          P.l.g.rotation.set(cheer && i % 2 ? -2.5 : -0.15, 0, 0.2);
        }
        guards.forEach((P) => P.r.g.rotation.set(-0.35, 0, 0));
        flames.forEach((f, k) => flicker(f, t, k * 2));
        follow();
      },
    };
  }

  function setOn(t, t0, t1) {
    const on = t >= t0 - 0.2 && t <= t1 + 0.2;
    group.visible = on;
    for (const l of lights) { l.visible = on; l.intensity = on ? (l === fill ? 14 : gold && l.position.z < -5 ? 5 : 10) * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0; }
    return on;
  }
  function follow() {
    for (const l of labels) if (!l.fixed && l.P) l.pos.copy(toWorld(tmp.copy(l.P.root.position).setY(l.P.root.position.y + 2.3)));
  }
}
