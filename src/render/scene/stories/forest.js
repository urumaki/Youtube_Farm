// Three one-shot stories in the forest's clearing (owner 2026-12-14, the owner's pick of Claude's ideas; the ambush's set,
// ambush.js `frame`; all `draft` in src/sim/stories.js until approved), about 9 s each:
//  - duel: at dawn in the fog two named knights face each other, their seconds behind them; they close, the blades meet, one
//    is struck on the arm and goes down on one knee; the other lowers his sword and offers his hand.
//  - armsschool: a named sergeant drills four named recruits with wooden swords; one whacks another on the head, one drops
//    his sword; the sergeant roars and they all drop to do push-ups.
//  - bridge: a knight errant in green plate holds a plank bridge over a stream; named guards come at him one at a time and
//    he tips each one off into the water with a splash.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, particles } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, castPerson, person } from './common.js';
import { plateArmor } from '../outfits.js';
import { frame, CLEARING } from './ambush.js';
import { king } from './royal.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function setUp(args) {
  const F = frame(args);
  const X = CLEARING.x, Z = CLEARING.z;
  const tmp = new THREE.Vector3();
  const place = (P, x, z, yaw = 0, dy = 0) => { P.root.position.set(x, F.ground(x, z) + dy, z); P.root.rotation.y = yaw; };
  const follow = (labels) => { for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.35), tmp.z); } };
  return { F, X, Z, place, follow };
}
const kneel = (P, k) => { legPose(P, 0, -1.9 * k, 1.9 * k); legPose(P, 1, 1.05 * k, 0.52 * k); };

// ------------------------------------------------------------------ the duel at dawn
// (`o`: the champions' duel uses it too, buildChampions below)
export function buildDuel(args, o = {}) {
  const { story, M } = args;
  const { F, X, Z, place, follow } = setUp(args);
  const fighters = (o.fighters || story.duelists || []).slice(0, 2);
  while (fighters.length < 2) fighters.push({ name: null, job: 'knight' });
  const D = fighters.map((c) => {
    const P = castPerson(M, c.color || JOBS[c.job]?.color || JOBS.guard.color, c);
    plateArmor(P, M, { helmet: !!c.helmet });
    if (c.cape) P.body.traverse((m) => { if (m.material === M.clothBlue) m.material = c.cape; });
    const s = toolGeo('sword', M); P.r.hand.add(s);
    F.group.add(P.root);
    return { P, c, tag: { ...castTag(c), ...(c.title ? { title: c.title } : {}), P } };
  });
  const seconds = (o.seconds || story.seconds || []).slice(0, 2).map((c) => { const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c); F.group.add(P.root); return { P, tag: { ...castTag(c, 'secondSub' in o ? o.secondSub : 'Second'), P } }; });
  const labels = [];
  const CLOSE = 0.35, CLASH = [0.38, 0.6], STRIKE = 0.62, HAND = 0.78;
  const loser = o.loser ?? story.loser ?? 1;
  const [b0, b1] = o.banners || ['A duel at dawn', 'Honour is satisfied'];
  const [wounded, victor, before] = o.subs || ['Wounded', 'The victor', 'Duelist'];
  const extra = o.add?.(F, place) || null;
  return {
    group: F.group, labels, banner: null, phase: o.phase ?? 0.04, fog: o.fog ?? 0.03,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < STRIKE ? b0 : b1),
    focus: F.W(X, 1.4, Z),
    cam: o.cam ? (u) => o.cam(u, F) : (u) => ({ pos: F.W(X + 7.5 - 2.0 * ease(u), 1.7, Z + 4.5 - 1.5 * u), look: F.W(X, 1.3, Z), fov: 50 }),
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      extra?.update(t, u, STRIKE, labels);
      const close = ease(span(u, 0.08, CLOSE));
      D.forEach(({ P }, i) => {
        const s = i ? 1 : -1;
        const gap = 3.2 - 2.1 * close;
        place(P, X, Z + s * gap / 2, i ? Math.PI : 0);
        stride(P, close > 0 && close < 1 ? t * 5 : 0, close > 0 && close < 1 ? 0.4 : 0);
        // the clash: swords up and down in turn; then the strike, the loser on one knee, his sword dropped
        const ph = t * 9 + i * Math.PI;
        const fighting = u > CLASH[0] && u < CLASH[1];
        const down = i === loser ? span(u, STRIKE, STRIKE + 0.05) : 0;
        P.r.g.rotation.set(fighting ? -2.2 + 0.9 * Math.sin(ph) : u > STRIKE ? (i === loser ? -0.2 : -0.7) : -1.0, 0, fighting ? 0.3 * Math.cos(ph) : 0);
        P.l.g.rotation.set(i === loser && u > STRIKE ? -1.2 : -0.3, 0, i === loser && u > STRIKE ? -0.6 : 0.2); // a hand to his wounded arm
        P.r.hand.children[0].visible = !(i === loser && u > STRIKE + 0.03);
        kneel(P, down);
        P.root.position.y -= 0.45 * down;
        // the winner offers his hand
        if (i !== loser && u > HAND) P.l.g.rotation.set(-1.3, 0, 0.1);
      });
      seconds.forEach(({ P }, i) => { const s = i ? 1 : -1; place(P, X + 1.6, Z + s * 3.4, s > 0 ? Math.PI : 0); P.r.g.rotation.set(-0.2, 0, 0); });
      for (const d of D) d.tag.sub = u > STRIKE ? (D.indexOf(d) === loser ? wounded : victor) : d.c.name ? before : d.c.sub ?? '';
      labels.push(...D.map((d) => d.tag), ...seconds.map((s) => s.tag));
      follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the champions (the challenge's second day)
// Owner 2026-12-14: the rival kingdom's challenge (the throne room's letter, hallstories.js) is settled the next day in
// the clearing: the kingdom's champion (a named knight or guard) against the rival's champion in black plate with a green
// cape and a closed helm (nobody's villager), before the King and the two banners; our champion wins, the rival yields.
export function buildChampions(args) {
  const { story, M } = args;
  const green = new THREE.MeshStandardMaterial({ color: '#24402a', roughness: 0.85 });
  const ours = story.champion || { name: null, job: 'knight' };
  const rival = { name: null, job: 'knight', title: 'The Rival Champion', sub: 'from across the border', helmet: true, cape: green };
  return buildDuel(args, {
    fighters: [ours, rival], loser: 1, seconds: story.crowd || [], secondSub: null, phase: 0.3, fog: 0.004,
    banners: ['The challenge: champion against champion', 'The kingdom wins the challenge!'],
    subs: ['Yields!', 'Champion of the kingdom', 'Our champion'],
    cam: (u, F) => ({ pos: F.W(CLEARING.x + 7.8 - 1.8 * ease(u), 2.0, CLEARING.z + 3.2 - 1.0 * u), look: F.W(CLEARING.x + 0.4, 1.3, CLEARING.z), fov: 52 }),
    add(F, place) {
      const X = CLEARING.x, Z = CLEARING.z;
      // the two banners on poles at either end, ours blue and gold, theirs green and black
      for (const [s, c1, c2] of [[-1, '#1f2a52', '#d4a52a'], [1, '#24402a', '#16181a']]) {
        const pole = new THREE.Mesh(cylGeo(0.05, 0.05, 3.4, 6).translate(0, 1.7, 0), M.woodDark);
        place({ root: pole }, X - 1.6, Z + s * 3.0);
        const cloth = new THREE.Mesh(boxGeo(0.9, 1.2, 0.02).translate(0.48, 2.7, 0), new THREE.MeshStandardMaterial({ color: c1, roughness: 0.8 }));
        const band = new THREE.Mesh(boxGeo(0.9, 0.18, 0.025).translate(0.48, 2.7, 0), new THREE.MeshStandardMaterial({ color: c2, roughness: 0.8 }));
        pole.add(cloth, band);
        F.group.add(pole);
      }
      // the King, standing behind the line, watching; arms up at the end
      const K = king(M, { seated: false });
      F.group.add(K.root);
      const kTag = { pos: V(0, 0, 0), title: 'The King', sub: '', P: K };
      return {
        update(t, u, STRIKE, labels) {
          place(K, X - 2.6, Z - 0.6, Math.PI / 2);
          stride(K, 0, 0);
          const won = u > STRIKE;
          K.r.g.rotation.set(won ? -2.8 + 0.15 * Math.sin(t * 8) : -0.3, 0, won ? -0.3 : 0);
          K.l.g.rotation.set(won ? -2.8 + 0.15 * Math.cos(t * 8) : -0.3, 0, won ? 0.3 : 0);
          labels.push(kTag);
        },
      };
    },
  });
}

// ------------------------------------------------------------------ the school of arms
export function buildArmsSchool(args) {
  const { story, M } = args;
  const { F, X, Z, place, follow } = setUp(args);
  const sgtC = story.sergeant || { name: null, job: 'guard' };
  const S = castPerson(M, JOBS.guard.color, sgtC);
  F.group.add(S.root);
  const sTag = { ...castTag(sgtC, 'Sergeant'), P: S };
  const recruits = (story.recruits || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    const stick = new THREE.Mesh(boxGeo(0.05, 0.05, 0.8).translate(0, 0, 0.4), M.wood);
    P.r.hand.add(stick);
    F.group.add(P.root);
    return { P, stick, tag: { ...castTag(c, 'Recruit'), P, sub0: 'Recruit' }, i };
  });
  const labels = [];
  const BONK = 0.4, DROP = 0.5, ROAR = 0.62, PUSH = 0.7;
  return {
    group: F.group, labels, banner: null, phase: 0.2,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < ROAR ? 'The school of arms' : 'Twenty push-ups!'),
    focus: F.W(X, 1.2, Z),
    cam: (u) => ({ pos: F.W(X + 7.5 - 1.0 * u, 2.6, Z + 1.0), look: F.W(X + 0.5, 0.8, Z), fov: 54 }),
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the sergeant before the row, pacing, then roaring with his arms out
      place(S, X + 2.2 + 0.5 * Math.sin(t * 0.8) * (u < ROAR ? 1 : 0), Z, -Math.PI / 2);
      stride(S, u < ROAR ? t * 3 : 0, u < ROAR ? 0.25 : 0);
      S.r.g.rotation.set(u > ROAR ? -1.6 : -0.3, 0, u > ROAR ? -0.6 : 0); S.l.g.rotation.set(u > ROAR ? -1.6 : -0.3, 0, u > ROAR ? 0.6 : 0);
      S.body.rotation.x = u > ROAR && u < PUSH ? -0.15 : 0;
      for (const r of recruits) {
        const { P, i } = r;
        const z = Z - 1.8 + i * 1.2;
        const push = span(u, PUSH, PUSH + 0.06);
        const ph = t * 6 + i * 0.9;
        place(P, X, z, Math.PI / 2);
        stride(P, 0, 0);
        if (push > 0) {
          // face down, arms under the shoulders, up and down
          P.root.rotation.order = 'YXZ';
          P.root.rotation.set(Math.PI / 2 * push, Math.PI / 2 * (1 - push), 0); // turned along the row, side-on to the camera
          P.root.position.y += 0.25 * push + 0.08 * Math.max(0, Math.sin(t * 6 + i));
          P.r.g.rotation.set(-1.6, 0, 0); P.l.g.rotation.set(-1.6, 0, 0);
          r.stick.visible = false;
        } else {
          P.root.rotation.set(0, Math.PI / 2, 0);
          const swing = -1.8 + 0.9 * Math.sin(ph);
          P.r.g.rotation.set(i === 1 && u > BONK - 0.03 && u < BONK + 0.06 ? -1.2 : swing, i === 1 && u > BONK - 0.03 && u < BONK + 0.06 ? 0.9 : 0, 0); // he swings sideways onto his neighbour's head
          P.l.g.rotation.set(i === 2 && u > BONK && u < ROAR ? -2.4 : -0.2, 0, 0.2); // ...who clutches his head
          r.stick.visible = !(i === 3 && u > DROP); // butterfingers
        }
        r.tag.sub = i === 2 && u > BONK && u < PUSH ? 'Ow!' : i === 3 && u > DROP && u < PUSH ? 'Oops...' : push > 0 ? 'Push-ups!' : r.tag.sub0;
      }
      labels.push(sTag, ...recruits.map((r) => r.tag));
      follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the knight errant at the bridge
export function buildBridge(args) {
  const { story, M } = args;
  const { F, X, Z, place, follow } = setUp(args);
  // the stream across the clearing (along x) and a plank bridge over it on the path (along z)
  // (laid just over the highest ground along it, so no hump of the terrain hides it)
  const wy = Math.max(...[-6, -3, 0, 3, 6].flatMap((dx) => [-1.2, 0, 1.2].map((dz) => F.ground(X + dx, Z + dz)))) + 0.04;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3d6e8a', roughness: 0.25, metalness: 0.1 }));
  water.position.set(X, wy, Z);
  F.group.add(water);
  for (const s of [-1, 1]) { const bank = new THREE.Mesh(boxGeo(12, 0.25, 0.4), M.stone || M.wood); bank.position.set(X, wy - 0.05, Z + s * 1.45); F.group.add(bank); }
  const deck = wy + 0.4;
  const bridge = new THREE.Group();
  for (let k = 0; k < 9; k++) { const p = new THREE.Mesh(boxGeo(1.3, 0.08, 0.38), M.wood); p.position.set(0, 0, -1.6 + k * 0.4); p.castShadow = true; bridge.add(p); }
  for (const s of [-0.62, 0.62]) { const r = new THREE.Mesh(boxGeo(0.08, 0.08, 3.6), M.woodDark); r.position.set(s, 0.5, 0); bridge.add(r); }
  bridge.position.set(X, deck, Z);
  F.group.add(bridge);
  const Kn = person(M, '#2f5a2a');
  plateArmor(Kn, M);
  const sword = toolGeo('sword', M); Kn.r.hand.add(sword);
  F.group.add(Kn.root);
  const kTag = { pos: V(0, 0, 0), title: 'A Knight Errant', sub: 'Guards the bridge', P: Kn };
  const comers = (story.guards || []).slice(0, 3).map((c, i) => {
    const P = castPerson(M, JOBS.guard.color, c);
    const sp = toolGeo('spear', M); P.r.hand.add(sp);
    F.group.add(P.root);
    return { P, tag: { ...castTag(c), P }, i };
  });
  const NS = 40, splash = particles(NS, '#e6f1f7', 0.16, false);
  F.group.add(splash);
  const labels = [];
  const turn = (i) => [0.12 + i * 0.27, 0.12 + i * 0.27 + 0.27]; // each guard's go
  return {
    group: F.group, labels, banner: null, phase: 0.22,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.4 ? 'A knight errant holds the bridge' : 'Into the stream!'),
    focus: F.W(X, 1.2, Z),
    cam: (u) => ({ pos: F.W(X + 7.5, 2.4, Z + 4.8 - 1.5 * u), look: F.W(X, 0.8, Z + 0.6), fov: 54 }),
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      Kn.root.position.set(X, deck, Z - 0.3);
      Kn.root.rotation.y = 0; // facing the town's side (+z)
      stride(Kn, 0, 0);
      let shove = 0;
      const sp = splash.geometry.attributes.position;
      for (let k = 0; k < NS; k++) sp.setXYZ(k, 0, -999, 0);
      for (const c of comers) {
        const [a, b] = turn(c.i);
        const f = span(u, a, b);
        const wait = V(X - 1.0 + c.i * 0.9, 0, Z + 4.2 + c.i * 0.4);
        if (f <= 0) { place(c.P, wait.x, wait.z, Math.PI); stride(c.P, 0, 0); c.P.r.g.rotation.set(-0.4, 0, 0); continue; }
        // on to the bridge, a poke with the spear, a shove from the knight's shield arm, over the rail into the water
        const onto = ease(span(f, 0, 0.35)), fall = span(f, 0.55, 0.8);
        const p = wait.clone().lerp(V(X, 0, Z + 0.6), onto);
        p.y = (onto > 0.6 ? deck : F.ground(p.x, p.z));
        if (fall > 0) { p.x += 1.5 * fall; p.y = deck - (deck - (water.position.y - 0.6)) * fall * fall; }
        c.P.root.position.copy(p);
        c.P.root.rotation.order = 'YXZ';
        c.P.root.rotation.set(0, Math.PI, -1.4 * fall);
        stride(c.P, onto > 0 && onto < 1 ? t * 7 : 0, onto < 1 ? 0.45 : 0);
        c.P.r.g.rotation.set(f > 0.35 && f < 0.55 ? -1.6 + 0.4 * Math.sin(t * 14) : fall > 0 ? -2.8 : -0.6, 0, 0);
        c.P.root.visible = f < 0.97;
        c.tag.sub = fall > 0.5 ? 'Splash!' : 'Guard';
        if (f > 0.45 && f < 0.6) shove = 1;
        if (fall > 0.7 && fall < 1) for (let k = 0; k < NS; k++) { const a2 = k * 2.4, r = 0.2 + (k % 5) * 0.12, h = Math.sin(((fall - 0.7) / 0.3) * Math.PI) * (0.3 + (k % 7) * 0.12); sp.setXYZ(k, X + 1.5 + Math.cos(a2) * r, water.position.y + h, Z + 0.6 + Math.sin(a2) * r); }
        labels.push(c.tag);
      }
      sp.needsUpdate = true;
      Kn.l.g.rotation.set(shove ? -1.6 : -0.6, 0, shove ? 0.5 : 0.2);
      Kn.r.g.rotation.set(-1.0 + 0.15 * Math.sin(t * 2), 0, 0);
      labels.push(kTag);
      follow(labels);
    },
  };
}
