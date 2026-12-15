// One-shot stories in the forest's clearing (owner 2026-12-14, the owner's pick of Claude's ideas; the ambush's set,
// ambush.js `frame`; all `draft` in src/sim/stories.js until approved), about 9 s each:
//  - duel: at dawn in the fog two named knights face each other, their seconds behind them; they close, the blades meet, one
//    is struck on the arm and goes down on one knee; the other lowers his sword and helps him to his feet (owner 2026-12-15).
//  - armsschool: a knight drills four named recruits with wooden swords; one whacks another on the head, one drops his
//    sword; the knight roars, sends them apart and they all drop to do push-ups (owner 2026-12-15).
//  (the knight errant's bridge was dropped by the owner 2026-12-15)
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';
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
    // owner 2026-12-15 ("le spade sono tenute male"): the blade out of the fist, not along the forearm
    const s = toolGeo('sword', M); s.rotation.x = Math.PI / 2; P.r.hand.add(s);
    F.group.add(P.root);
    return { P, c, tag: { ...castTag(c), ...(c.title ? { title: c.title } : {}), P } };
  });
  const seconds = (o.seconds || story.seconds || []).slice(0, 2).map((c) => { const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c); F.group.add(P.root); return { P, tag: { ...castTag(c, 'secondSub' in o ? o.secondSub : 'Second'), P } }; });
  const labels = [];
  // owner 2026-12-15: after the fight the winner helps the loser to his feet (HAND: he steps in and reaches; GRAB: the
  // loser takes his hand; UP: he stands)
  const CLOSE = 0.35, CLASH = [0.38, 0.6], STRIKE = 0.62, HAND = 0.72, GRAB = 0.8, UP = [0.82, 0.93];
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
      const step = ease(span(u, HAND, GRAB)); // the winner's step in
      D.forEach(({ P }, i) => {
        const s = i ? 1 : -1;
        const gap = 3.2 - 2.1 * close;
        const win = i !== loser;
        place(P, X, Z + s * (gap / 2 - (win ? 0.3 * step : 0)), i ? Math.PI : 0);
        const walking = (close > 0 && close < 1) || (win && step > 0 && step < 1);
        stride(P, walking ? t * 5 : 0, walking ? 0.4 : 0);
        // the clash: swords up and down in turn; then the strike, the loser on one knee, his sword dropped
        const ph = t * 9 + i * Math.PI;
        const fighting = u > CLASH[0] && u < CLASH[1];
        const down = i === loser ? span(u, STRIKE, STRIKE + 0.05) * (1 - ease(span(u, UP[0], UP[1]))) : 0;
        // on guard the blade points forward and up; in the clash it swings over the head and down; the winner's sword
        // lowered, its point to the ground
        P.r.g.rotation.set(fighting ? -2.2 + 0.9 * Math.sin(ph) : u > STRIKE ? (i === loser ? -0.2 : 0.35) : -0.9, 0, fighting ? 0.3 * Math.cos(ph) : u > STRIKE && win ? 0.15 : 0);
        P.l.g.rotation.set(i === loser && u > STRIKE ? -1.2 : -0.3, 0, i === loser && u > STRIKE ? -0.6 : 0.2); // a hand to his wounded arm
        P.r.hand.children[0].visible = !(i === loser && u > STRIKE + 0.03);
        kneel(P, down);
        P.root.position.y -= 0.45 * down;
        // the winner reaches out his left hand; the loser takes it with his right and is pulled up
        if (win && u > HAND) P.l.g.rotation.set(-0.6 - 0.7 * step + 0.5 * span(u, UP[0], UP[1]), 0, 0.15);
        if (!win && u > GRAB - 0.04) P.r.g.rotation.set(-1.9 + 0.9 * span(u, UP[0], UP[1]), 0, -0.15);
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
// Owner 2026-12-15: always a knight giving the orders (a named knight, else nobody's knight in plate), and he sends the
// recruits apart before the push-ups, so that nobody lies inside his neighbour: two rows of two, each lying along the row.
export function buildArmsSchool(args) {
  const { story, M } = args;
  const { F, X, Z, place, follow } = setUp(args);
  const kC = story.knight || { name: null, job: 'knight' };
  const K = castPerson(M, JOBS.knight.color, kC);
  plateArmor(K, M, { helmet: false });
  const kSword = toolGeo('sword', M); kSword.rotation.x = Math.PI / 2; K.r.hand.add(kSword);
  F.group.add(K.root);
  const kTag = { ...castTag(kC, kC.name ? 'Knight' : 'Master-at-arms'), P: K };
  // where each recruit drills (a row facing the camera) and where he does his push-ups (feet at the spot, head to +z)
  const DRILL = (i) => [X, Z - 2.0 + i * 1.1];
  const SPOT = [[X - 0.9, Z - 1.9], [X - 0.9, Z + 0.1], [X + 0.9, Z - 1.9], [X + 0.9, Z + 0.1]];
  const recruits = (story.recruits || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    const stick = new THREE.Mesh(boxGeo(0.05, 0.05, 0.8).translate(0, 0, 0.4), M.wood);
    P.r.hand.add(stick);
    F.group.add(P.root);
    return { P, stick, tag: { ...castTag(c, 'Recruit'), P, sub0: 'Recruit' }, i };
  });
  const labels = [];
  const BONK = 0.3, DROP = 0.38, ROAR = 0.46, SPREAD = [0.5, 0.64], PUSH = 0.68;
  return {
    group: F.group, labels, banner: null, phase: 0.2,
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < ROAR ? 'The school of arms' : u < PUSH ? 'Spread out!' : 'Twenty push-ups!'; },
    focus: F.W(X, 1.2, Z),
    // the knight on the screen's left (+z), the row to his right; higher for the push-ups, so both rows show
    cam: (u) => { const k = ease(span(u, SPREAD[0], PUSH)); return { pos: F.W(X + 9.2 + 0.6 * k, 2.8 + 1.6 * k, Z + 0.5), look: F.W(X + 0.2, 0.9 - 0.4 * k, Z + 0.45), fov: 56 }; },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the knight at the end of the row, looking along it; he roars, then points each recruit to his place
      const kx = X + 1.3 + 0.4 * Math.sin(t * 0.8) * (u < ROAR ? 1 : 0), kz = Z + 2.45;
      place(K, kx, kz, u < ROAR ? Math.PI : Math.PI + 0.5);
      stride(K, u < ROAR ? t * 3 : 0, u < ROAR ? 0.25 : 0);
      const pointing = u > SPREAD[0] && u < PUSH + 0.04;
      K.r.g.rotation.set(u > ROAR && u < SPREAD[0] ? -1.6 : pointing ? -1.5 : -0.5, 0, u > ROAR && u < SPREAD[0] ? -0.6 : pointing ? -0.5 + 0.9 * Math.sin(t * 2.2) : 0);
      K.l.g.rotation.set(u > ROAR && u < SPREAD[0] ? -1.6 : u > PUSH ? -0.1 : -0.3, 0, u > ROAR && u < SPREAD[0] ? 0.6 : u > PUSH ? 0.5 : 0);
      K.body.rotation.x = u > ROAR && u < SPREAD[0] ? -0.15 : 0;
      for (const r of recruits) {
        const { P, i } = r;
        const [dx, dz] = DRILL(i), [sx, sz] = SPOT[i];
        const go = ease(span(u, SPREAD[0] + 0.02 * i, SPREAD[1] + 0.02 * i));
        const push = span(u, PUSH, PUSH + 0.06);
        const ph = t * 6 + i * 0.9;
        place(P, dx + (sx - dx) * go, dz + (sz - dz) * go);
        stride(P, go > 0 && go < 1 ? t * 6 + i : 0, go > 0 && go < 1 ? 0.45 : 0);
        P.root.rotation.order = 'YXZ';
        if (push > 0) {
          // face down, arms under the shoulders, up and down, lying along the row (side-on to the camera)
          P.root.rotation.set(Math.PI / 2 * push, 0, 0);
          P.root.position.y += 0.25 * push + 0.08 * Math.max(0, Math.sin(t * 6 + i));
          P.r.g.rotation.set(-1.6, 0, 0); P.l.g.rotation.set(-1.6, 0, 0);
          r.stick.visible = false;
        } else if (go > 0) {
          // walking to his place (the wooden sword down), then turning to face along the row
          const yaw = go < 1 ? Math.atan2(sx - dx, sz - dz) : 0;
          P.root.rotation.set(0, yaw, 0);
          P.r.g.rotation.set(-0.3, 0, 0); P.l.g.rotation.set(-0.2, 0, 0.1);
          r.stick.visible = i !== 3;
        } else {
          P.root.rotation.set(0, Math.PI / 2, 0);
          const swing = -1.8 + 0.9 * Math.sin(ph);
          P.r.g.rotation.set(i === 1 && u > BONK - 0.03 && u < BONK + 0.06 ? -1.2 : swing, i === 1 && u > BONK - 0.03 && u < BONK + 0.06 ? 0.9 : 0, 0); // he swings sideways onto his neighbour's head
          P.l.g.rotation.set(i === 2 && u > BONK && u < ROAR ? -2.4 : -0.2, 0, 0.2); // ...who clutches his head
          r.stick.visible = !(i === 3 && u > DROP); // butterfingers
        }
        r.tag.sub = i === 2 && u > BONK && u < SPREAD[0] ? 'Ow!' : i === 3 && u > DROP && u < SPREAD[0] ? 'Oops...' : push > 0 ? 'Push-ups!' : r.tag.sub0;
      }
      labels.push(kTag, ...recruits.map((r) => r.tag));
      follow(labels);
    },
  };
}
