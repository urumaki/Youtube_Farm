// A "how it works" Short (owner 2026-12-22, src/sim/howto.js, src/howto.js): the browser side. No town here: each shot is a small set of its
// own (set up in half a second; a frame costs about as much as a daily one, 1.2 to 2 s, nearly all of it pixels). window.SK.setup() comes here when data.mode is 'howto'; the shots' times come from the voice.
import * as THREE from 'three';
import { makeMaterials } from '../materials.js';
import { buildEnvironment } from '../env.js';
import { createHowtoOverlay } from './overlay.js';
import { buildCoins } from './coins.js';
import { buildArrows } from './arrows.js';
import { buildOwl } from './owl.js';
import { buildSword } from './sword.js';
import { buildArch } from './arch.js';
import { buildLeech } from './leech.js';
import { buildRock } from './rock.js';
import { buildInk } from './ink.js';
import { buildMill } from './mill.js';
import { buildFalcon } from './falcon.js';
import { buildStairs } from './stairs.js';
import { buildSleep } from './sleep.js';
import { buildToilet } from './toilet.js';
import { buildWoodpecker } from './woodpecker.js';
import { buildHoney } from './honey.js';
import { buildCrane } from './crane.js';
import { buildChest } from './chest.js';
import { buildOil } from './oil.js';
import { buildHelm } from './helm.js';
import { buildTrebuchet } from './trebuchet.js';
import { buildMail } from './mail.js';
import { buildMoat } from './moat.js';
import { buildArrowout } from './arrowout.js';
import { buildGatetrap } from './gatetrap.js';
import { buildCannon } from './cannon.js';
import { buildHalberd } from './halberd.js';
import { buildGreatsword } from './greatsword.js';
import { buildLinen } from './linen.js';
import { buildCrossbow } from './crossbow.js';
import { buildShield } from './shield.js';
import { buildPigface } from './pigface.js';
import { buildLance } from './lance.js';
import { buildFullplate } from './fullplate.js';
import { buildKingtalk } from './kingtalk.js';

export const BUILD = { kingtalk: buildKingtalk, arrowout: buildArrowout, gatetrap: buildGatetrap, cannon: buildCannon, halberd: buildHalberd, greatsword: buildGreatsword, linen: buildLinen, crossbow: buildCrossbow, shield: buildShield, pigface: buildPigface, lance: buildLance, fullplate: buildFullplate, coins: buildCoins, arrows: buildArrows, owl: buildOwl, sword: buildSword, arch: buildArch, leech: buildLeech, rock: buildRock, ink: buildInk, mill: buildMill, falcon: buildFalcon, stairs: buildStairs, sleep: buildSleep, moat: buildMoat, mail: buildMail, trebuchet: buildTrebuchet, helm: buildHelm, oil: buildOil, chest: buildChest, honey: buildHoney, crane: buildCrane, toilet: buildToilet, woodpecker: buildWoodpecker };
const FPS = 30;

/**
 * The shots of an episode, ready to play: [{ id, t0, t1, says, group, cam(u), update(t, u, s), notes, ... }].
 * update(t, u, s): t seconds since the shot began, u its share 0..1, s(k) the share at which its line k begins.
 */
export function buildShots(howto, args) {
  const made = BUILD[howto.id]({ ...args, teller: howto.teller });
  const shots = howto.shots.map((s) => {
    const shot = made[s.id];
    if (!shot) throw new Error(`episode ${howto.id} has no shot ${s.id}`);
    const share = (x) => (x - s.t0) / (s.t1 - s.t0), line = (k) => share(s.says[k][0]), plain = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
    // line.word('fuse'): the share at which the voice begins that word (its n-th time in the shot), so that a thing happens on its word
    line.word = (w, n = 0) => { const hit = s.says.flatMap((x) => x[2]).filter(([x]) => plain(x) === w)[n]; if (!hit) throw new Error(`episode ${howto.id}, shot ${s.id}: the voice never says "${w}"`); return share(hit[1]); };
    return { notes: [], phase: 0.15, indoor: 1, radius: 8, ...shot, ...s, line };
  });
  return shots.map((s) => (s.flash ? flashOf(s, shots) : s));
}

/**
 * An opening that shows the strongest moment of the story (owner 2026-12-23): `flash: { of, at, before }` plays a piece of the shot `of`, at its
 * own speed, from `before` seconds ahead of its share `at(line)`, without its labels: the question stands over it. `tilt` raises the look by so
 * many metres, to bring what matters out from under the question. A list plays one piece after the other, each but the last for its `lasts`
 * seconds (or, as a function of the line, its share of the shot); a piece without `of` is the shot's own cam, update, hits and labels. `part(t)` is the shot on screen: its group and its light.
 */
function flashOf(s, shots) {
  const mine = s.t1 - s.t0, list = [s.flash].flat(); let start = 0;
  const parts = list.map((f) => {
    const t0 = start, len = typeof f.lasts === 'function' ? f.lasts(s.line) * mine : f.lasts ?? mine - t0; start += len;
    if (!f.of) return { o: s, t0, t1: t0 + len, cam: (t) => s.cam(t / mine, t), update: (t) => s.update(t, t / mine, s.line, mine), hits: () => s.hits?.(s.line, mine) || [] };
    const o = shots.find((x) => x.id === f.of), d = o.t1 - o.t0, from = Math.max(0, Math.min(d - len, f.at(o.line) * d - f.before)), share = (t) => Math.max(0, Math.min(1, (from + t - t0) / d));
    return { o, t0, t1: t0 + len, update: (t) => o.update(from + t - t0, share(t), o.line, d), hits: () => (o.hits?.(o.line, d) || []).map(([u, k]) => [(t0 + u * d - from) / mine, k]),
      cam: (t) => { const c = f.cam ? f.cam(share(t)) : o.cam(share(t), from + t - t0); return f.tilt ? { ...c, look: c.look.clone().setY(c.look.y + f.tilt) } : c; } };
  }), at = (t) => parts.find((p) => t < p.t1 - 1e-6) || parts.at(-1);
  return { ...parts.at(-1).o, id: s.id, t0: s.t0, t1: s.t1, says: s.says, line: s.line, name: null, notes: list.at(-1).of ? [] : s.notes, part: (t) => at(t).o,
    cam: (u) => at(u * mine).cam(u * mine), update: (t) => at(t).update(t),
    hits: () => parts.flatMap((p) => p.hits().filter(([u]) => u >= 0 && u < 0.97 && u * mine >= p.t0 && u * mine < p.t1)) };
}

/** Puts shot `s` in its place for time t of the video. */
export function play(s, t) {
  const d = s.t1 - s.t0, u = Math.max(0, Math.min(1, (t - s.t0) / d));
  s.update?.(t - s.t0, u, s.line, d);
  return u;
}

export async function setupHowto(data) {
  const begun = performance.now(), width = 1080, height = 1920;
  await Promise.all([document.fonts.load('700 40px Cinzel'), document.fonts.load('900 40px Inter')]).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const root = document.getElementById('stage');
  root.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 30000);
  const M = makeMaterials(data.seed);
  const shots = buildShots(data.howto, { M, seed: data.seed });
  for (const s of shots) { s.group.visible = false; if (!s.group.parent) scene.add(s.group); }
  const env = buildEnvironment(renderer, scene, camera, { weather: 'clear', seed: data.seed, width, height, quality: data.quality || 'medium' });
  env.sun.shadow.normalBias = 0.02; // the town's 0.6 m would eat the shadows of things this small
  const overlay = createHowtoOverlay(root, data);

  const frame = (f) => {
    const t = f / FPS, s = shots.find((x) => t < x.t1) || shots.at(-1), on = s.part ? s.part(t - s.t0) : s;
    for (const x of shots) if (x.group !== on.group) x.group.visible = false;
    on.group.visible = true;
    const u = play(s, t), c = s.cam(u, t - s.t0);
    env.sun.castShadow = on.indoor < 1; // indoors the sun is out: no shadows to draw for it
    camera.fov = c.fov || 42;
    camera.position.copy(c.pos);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    M.setNight(Math.max(env.set(on.phase, c.look, on.radius, t, on.indoor, on.fog || 0, 0, on.deep || 0), on.indoor));
    env.composer.render();
    overlay.update(t, s, u, camera);
    return { section: s.id };
  };
  const stats = {
    setupMs: Math.round(performance.now() - begun), howto: data.howto.id,
    cues: shots.map((s) => ({ kind: 'event', id: `howto_${data.howto.id}_${s.id}`, t0: s.t0, t1: s.t1, pan: 0, hits: (s.hits?.(s.line, s.t1 - s.t0) || []).map(([u, k]) => [s.t0 + u * (s.t1 - s.t0), k]) })),
  };
  const at = (k) => { const s = shots.find((x) => x[k]); return s && s.t0 + s[k](s.line) * (s.t1 - s.t0); }, from = at('freeze');
  if (from !== undefined) stats.hush = [from, at('thaw') + 0.25]; // the world stands still: so does the music
  window.__ctx = { data, scene, camera, renderer, env, shots, stats, frame };
  return stats;
}
