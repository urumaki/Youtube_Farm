// A one-shot story in the forest's clearing (owner 2026-12-14; the ambush's set, ambush.js `frame`; `draft` in src/sim/stories.js until
// approved), about 9 s. (The duel at dawn and the champions' duel were dropped by the owner 2026-12-24, the knight errant's bridge 2026-12-15.)
//  - armsschool: a knight drills four named recruits with wooden swords; one whacks another on the head, one drops his
//    sword; the knight roars, sends them apart and they all drop to do push-ups (owner 2026-12-15).
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, castTag, ease, clamp01, castPerson } from './common.js';
import { plateArmor } from '../outfits.js';
import { frame, CLEARING } from './ambush.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));

function setUp(args) {
  const F = frame(args);
  const X = CLEARING.x, Z = CLEARING.z;
  const tmp = new THREE.Vector3();
  const place = (P, x, z, yaw = 0, dy = 0) => { P.root.position.set(x, F.ground(x, z) + dy, z); P.root.rotation.y = yaw; };
  const follow = (labels) => { for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.35), tmp.z); } };
  return { F, X, Z, place, follow };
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
