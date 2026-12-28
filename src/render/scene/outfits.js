// What each villager wears for their job (owner 2026-10-28, after the jester's cap of 2026-10-23): a hat, helmet or hood
// in place of the plain cap, and over the tunic an apron, a tabard, a long robe or a few things of the trade. Shown in
// every scene (at work, in the caravan, the tavern, the church, the stories). The rig only gets the tunic colour, which
// is the job's own (JOBS[job].color, unique to each job), so the outfit is found by that colour.
// The head piece goes in P.hat (a group), so a scene that takes the hat off (a rider's helmet, the pillory) takes it off.
// Medieval only, nothing magic: no pointed wizard hats.
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { cylGeo, boxGeo } from './kit.js';

// body frame of the rig (work.js): the tunic is a cone from r 0.33 at y -0.09 to r 0.19 at y 0.81, the belt at y 0.46,
// the head at y 1.04 (r 0.17), the plain cap from y 1.17; the ground is at y -0.62 when standing
const tunicR = (y) => 0.33 - ((y + 0.09) / 0.9) * 0.14;

// materials made once per material set
function mats(M) {
  if (M.outfit) return M.outfit;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  M.outfit = {
    straw: std('#d9bf7a'), leather: std('#5b3b22'), leatherLight: std('#8a5f3a'), linen: std('#ece4cf'), white: std('#f4f0e6'),
    steel: std('#b9bec4', { roughness: 0.35, metalness: 0.75 }), steelBoth: std('#b9bec4', { roughness: 0.35, metalness: 0.75, side: THREE.DoubleSide }), mail: std('#8d9298', { roughness: 0.5, metalness: 0.6 }),
    black: std('#151214'), soot: std('#3a312c', { roughness: 0.95 }), felt: std('#3b2f28'), navy: std('#22344f'), wool: std('#7d2a24'),
    brown: std('#5e4630'), grey: std('#77746c'), canvas: std('#a59d88'), clay: std('#9a5f42'), blood: std('#8e2c25'),
    green: std('#3f5a2a'), purple: std('#4a2766'), blue: std('#24346e'), plume: std('#b3262e'), teal: std('#1f4f5a'), feather: std('#f2efe6'),
    veil: std('#e8e4d8', { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
    glass: std('#cfe3ea', { roughness: 0.1, metalness: 0.3 }),
    bandana: std('#5e1518', { side: THREE.DoubleSide }),
  };
  return M.outfit;
}

// head pieces (y up from the body's origin, the cap's place)
const HATS = {
  straw: (O) => [[cylGeo(0.36, 0.36, 0.03, 18).translate(0, 1.19, 0), O.straw], [cylGeo(0.16, 0.19, 0.17, 14).translate(0, 1.28, 0), O.straw],
    [cylGeo(0.195, 0.195, 0.04, 14).translate(0, 1.22, 0), O.brown]],
  wideFelt: (O, mat = O.felt) => [[cylGeo(0.33, 0.33, 0.03, 18).translate(0, 1.2, 0), mat], [cylGeo(0.17, 0.2, 0.2, 14).translate(0, 1.3, 0), mat]],
  kettle: (O) => [[new THREE.SphereGeometry(0.205, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.17, 0), O.steel],
    [cylGeo(0.32, 0.34, 0.03, 18).translate(0, 1.17, 0), O.steel]],
  // a bascinet with a nasal guard
  bascinet: (O) => [[new THREE.ConeGeometry(0.2, 0.36, 14).translate(0, 1.33, 0), O.steel], [cylGeo(0.2, 0.2, 0.12, 14).translate(0, 1.15, 0), O.steel],
    [boxGeo(0.035, 0.2, 0.03).translate(0, 1.06, 0.18), O.steel]],
  // a round steel cap with a plume
  plumed: (O) => [[new THREE.SphereGeometry(0.205, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1).translate(0, 1.15, 0), O.steel],
    [new THREE.SphereGeometry(0.07, 8, 6).scale(1, 2.2, 0.7).rotateX(-0.5).translate(0, 1.47, -0.06), O.plume]],
  toque: (O) => [[cylGeo(0.21, 0.17, 0.34, 14).translate(0, 1.33, 0), O.white], [new THREE.SphereGeometry(0.21, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, 1.5, 0), O.white]],
  // a soft beret, tilted, with a feather
  beret: (O, mat, feather = O.feather) => [[new THREE.SphereGeometry(0.24, 14, 8).scale(1, 0.32, 1).rotateZ(-0.15).translate(0.02, 1.22, 0), mat],
    [new THREE.ConeGeometry(0.035, 0.4, 6).rotateZ(0.7).translate(-0.17, 1.38, -0.05), feather]],
  // a close linen cap tied under the chin
  coif: (O, mat = O.linen) => [[new THREE.SphereGeometry(0.188, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.6).rotateX(-0.92).scale(1, 1.05, 1.05).translate(0, 1.05, -0.01), mat]], // (tilted back: level, it came down over the face)
  knit: (O, mat) => [[new THREE.SphereGeometry(0.19, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1).translate(0, 1.12, 0), mat],
    [cylGeo(0.195, 0.195, 0.06, 14).translate(0, 1.13, 0), mat]],
  // a hood, its point falling back, and the short cape on the shoulders (tipped back, open over the face: owner 2026-12-16,
  // the miner under "IS THIS YOU?" was a grey ball)
  hood: (O, mat) => [[new THREE.SphereGeometry(0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(-0.8).scale(1.02, 1.12, 1.08).translate(0, 1.05, -0.02), mat],
    [new THREE.ConeGeometry(0.07, 0.34, 8).rotateX(-1.9).translate(0, 1.18, -0.3), mat], [cylGeo(0.2, 0.33, 0.24, 14).translate(0, 0.8, 0), mat]],
  // the executioner's hood, down over the face
  // (2026-12-28: it was a tall cone, a wizard's: round and close on the head, two holes for the eyes, a cape on the shoulders)
  executioner: (O) => [[new THREE.SphereGeometry(0.2, 18, 12).scale(1.02, 1.12, 1.06).translate(0, 1.05, 0), O.black], [cylGeo(0.17, 0.33, 0.3, 14).translate(0, 0.8, 0), O.black],
    ...[-1, 1].map((s) => [new THREE.SphereGeometry(0.036, 10, 8).scale(1.25, 0.8, 0.5).translate(s * 0.078, 1.09, 0.196), O.white])],
  // a priest's shaven crown: a ring of hair round a bare top
  tonsure: (O) => [[new THREE.SphereGeometry(0.184, 18, 10, 0, Math.PI * 2, Math.PI * 0.24, Math.PI * 0.3).rotateX(-0.42).scale(1, 1.1, 1.05).translate(0, 1.05, -0.015), O.brown]],
  // a bishop's mitre: two flat peaks, one before and one behind, a gold band and a gold stripe up the front
  mitre: (O, gold) => {
    const s = new THREE.Shape(); s.moveTo(-0.2, 0); s.lineTo(-0.23, 0.2); s.quadraticCurveTo(-0.17, 0.36, 0, 0.5); s.quadraticCurveTo(0.17, 0.36, 0.23, 0.2); s.lineTo(0.2, 0); s.closePath();
    const peak = () => new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
    return [[peak().rotateX(-0.25).translate(0, 1.18, 0.14), O.linen], [peak().rotateX(0.25).translate(0, 1.18, -0.17), O.linen], [new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16, 1, true).translate(0, 1.24, 0), O.linen],
      [cylGeo(0.208, 0.208, 0.06, 16).translate(0, 1.18, 0), gold], [boxGeo(0.045, 0.4, 0.012).translate(0, 0.21, 0.036).rotateX(-0.25).translate(0, 1.18, 0.14), gold]];
  },
  // the scholar's round cap (a pileus)
  pileus: (O, mat) => [[new THREE.SphereGeometry(0.19, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, 1.15, 0), mat],
    [new THREE.ConeGeometry(0.03, 0.08, 6).translate(0, 1.32, 0), mat]],
  // a chaperon: a rolled band with the cloth hanging at the side
  chaperon: (O, mat) => [[new THREE.TorusGeometry(0.19, 0.07, 8, 16).rotateX(Math.PI / 2).translate(0, 1.2, 0), mat],
    [new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 1.21, 0), mat],
    [boxGeo(0.09, 0.32, 0.06).rotateZ(0.25).translate(0.2, 1.06, 0), mat]],
  flatCap: (O, mat) => [[cylGeo(0.2, 0.2, 0.08, 14).translate(0, 1.18, 0), mat], [boxGeo(0.22, 0.02, 0.12).translate(0, 1.15, 0.2), mat]],
  bare: () => [],
};

// on the body: aprons, tabards, robes, capes and the things of the trade
// (2026-12-24, the critic: a flat board stood off the round tunic and looked like a sign held in front: the cloth goes round it)
const wrapped = (top, bottom, half, turn = 0) => cylGeo(tunicR(top) + 0.014, tunicR(bottom) + 0.02, top - bottom, 12, 1, true, turn - half, half * 2).translate(0, (top + bottom) / 2, 0);
function apron(mat, top = 0.68, bottom = -0.06, w = 0.42) {
  const g = wrapped(top, bottom, w * 1.4);
  return [[g, mat], [cylGeo(0.012, 0.012, 0.4, 4).rotateZ(Math.PI / 2).translate(0, top - 0.02, tunicR(top) + 0.01), mat]];
}
const tabard = (mat, front = true) => {
  const top = 0.78, bottom = 0.02;
  return [[wrapped(top, bottom, 0.68), mat], ...(front ? [[wrapped(top, bottom, 0.68, Math.PI), mat]] : [])];
};
// a long robe from the belt to the ground (standing only: sitting, the tunic is enough)
// (wider than the tunic all the way down, so the tunic's hem never shows through)
const robe = (mat) => [[cylGeo(0.28, 0.42, 1.04, 16, 4, true).translate(0, -0.02, 0), mat], [cylGeo(0.255, 0.27, 0.08, 14).translate(0, 0.5, 0), mat]];
const mailCollar = (O) => [[cylGeo(0.2, 0.27, 0.16, 14).translate(0, 0.86, 0), O.mail]];
// a letter satchel at the left hip, its strap across the chest from the right shoulder
const satchel = (mat) => [[boxGeo(0.24, 0.2, 0.09).translate(-0.27, 0.3, 0.06), mat], [boxGeo(0.06, 0.7, 0.025).rotateZ(-0.66).rotateX(-0.16).translate(0, 0.5, 0.25), mat]];
const purse = (mat) => [[new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.2, 0.7).translate(0.2, 0.38, 0.18), mat]];
const quiver = (O) => [[cylGeo(0.07, 0.06, 0.55, 8).rotateZ(-0.35).translate(0.08, 0.7, -0.27), O.leather],
  ...[-0.03, 0.02, 0.07].map((x) => [new THREE.ConeGeometry(0.03, 0.09, 4).translate(x + 0.2, 1.02, -0.27), O.feather])];
const chain = (O, gold) => [[new THREE.TorusGeometry(0.2, 0.025, 6, 20).rotateX(Math.PI / 2 - 0.35).translate(0, 0.76, 0.06), gold],
  [new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.58, 0.26), gold]];
const tape = (O) => [[boxGeo(0.035, 0.5, 0.012).rotateX(-0.22).translate(0.09, 0.56, 0.262), O.straw], [boxGeo(0.035, 0.42, 0.012).rotateX(-0.22).translate(-0.09, 0.6, 0.255), O.straw],
  [cylGeo(0.2, 0.2, 0.035, 14, 4, true).translate(0, 0.83, 0), O.straw]];
const spectacles = (O) => [-0.06, 0.06].map((x) => [new THREE.TorusGeometry(0.035, 0.008, 6, 12).translate(x, 1.06, 0.18), O.felt]);
const veil = (O) => [[cylGeo(0.36, 0.3, 0.42, 16, 4, true).translate(0, 0.98, 0), O.veil]];
const soot = (O, P) => { P.head.material = O.soot; return []; };

// job -> [head piece, body pieces, robe?]; a job not listed keeps the plain cap
const OUTFITS = {
  peasant: (O) => [HATS.coif(O, O.canvas)],
  farmer: (O) => [HATS.straw(O)],
  woodcutter: (O) => [HATS.knit(O, O.wool)],
  fisherman: (O) => [HATS.knit(O, O.navy)],
  blacksmith: (O) => [HATS.bare(), apron(O.leather, 0.8, -0.1, 0.46)],
  baker: (O) => [HATS.toque(O), apron(O.white)],
  guard: (O) => [HATS.kettle(O), mailCollar(O)],
  stonemason: (O) => [HATS.coif(O, O.grey), apron(O.canvas)],
  merchant: (O, M) => [HATS.wideFelt(O, O.blue), purse(M.gold)],
  innkeeper: (O) => [HATS.coif(O), apron(O.white)],
  miller: (O) => [HATS.coif(O, O.white), apron(O.white, 0.6)],
  carpenter: (O) => [HATS.flatCap(O, O.brown), apron(O.leatherLight, 0.6, 0.0)],
  // 2026-12-27: the warrior had the butcher's colour, and so the butcher's apron: a steel helmet, a mail collar, a leather cuirass and a baldric
  warrior: (O) => [HATS.bascinet(O), [...mailCollar(O), [new THREE.CylinderGeometry(0.262, 0.3, 0.42, 16, 1, true).translate(0, 0.6, 0), O.leather], [boxGeo(0.08, 0.6, 0.02).rotateZ(0.6).rotateX(-0.08).translate(0, 0.6, 0.3), O.brown], [cylGeo(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2).translate(0, 0.6, 0.315), O.steel]]],
  knight: (O, M) => [HATS.bascinet(O), [...mailCollar(O), ...tabard(M.clothBlue)]],
  cavalier: (O, M) => [HATS.plumed(O), [...mailCollar(O), ...tabard(M.clothRed, false)]],
  scholar: (O) => [HATS.pileus(O, O.black), [], O.black],
  physician: (O) => [HATS.pileus(O, O.wool), [], O.wool],
  apothecary: (O) => [HATS.coif(O), apron(O.linen)],
  bard: (O, M) => [HATS.beret(O, M.clothRed)],
  taxcollector: (O, M) => [HATS.chaperon(O, O.black), purse(M.gold), O.purple],
  tailor: (O) => [HATS.beret(O, O.felt, O.plume), tape(O)],
  potter: (O) => [HATS.coif(O, O.canvas), apron(O.clay)],
  cobbler: (O) => [HATS.flatCap(O, O.felt), apron(O.leather, 0.55, -0.02)],
  cooper: (O) => [HATS.knit(O, O.brown), apron(O.leather)],
  beekeeper: (O) => [[...HATS.straw(O), ...veil(O)]],
  bellfounder: (O) => [HATS.flatCap(O, O.leather), apron(O.leather, 0.8, -0.1, 0.46)],
  clockmaker: (O) => [HATS.pileus(O, O.felt), [...spectacles(O), ...apron(O.leatherLight, 0.55, 0.05, 0.36)]],
  crier: (O, M) => [HATS.beret(O, M.clothBlue), tabard(M.clothBlue, false)],
  executioner: (O) => [HATS.executioner(O), apron(O.leatherLight, 0.6, 0.0)],
  fletcher: (O) => [HATS.beret(O, O.green, O.plume), quiver(O)],
  beggar: (O) => [HATS.hood(O, O.grey)],
  brewer: (O) => [HATS.knit(O, O.brown), apron(O.leatherLight)],
  apprentice: (O) => [HATS.coif(O)],
  ratcatcher: (O) => [HATS.hood(O, O.brown)],
  chimneysweep: (O, M, P) => [[...HATS.flatCap(O, O.black), ...soot(O, P)]],
  falconer: (O) => [HATS.beret(O, O.brown), [[cylGeo(0.105, 0.1, 0.3, 8).translate(0, -0.5, 0), O.leather, 'l']]],
  cook: (O) => [HATS.toque(O), apron(O.white)],
  hunter: (O) => [HATS.hood(O, O.green), quiver(O)],
  butcher: (O) => [HATS.coif(O, O.white), [...apron(O.white), [boxGeo(0.12, 0.08, 0.01).translate(0.06, 0.25, 0.3), O.blood]]],
  engineer: (O) => [HATS.flatCap(O, O.leather), apron(O.leatherLight, 0.5, 0.05, 0.36)],
  shepherd: (O) => [HATS.hood(O, O.brown)],
  tanner: (O) => [HATS.bare(), apron(O.leather, 0.8, -0.1, 0.46)],
  teacher: (O) => [HATS.pileus(O, O.navy), [], O.navy],
  philosopher: (O) => [HATS.bare(), [], O.linen],
  barber: (O) => [HATS.coif(O, O.white), apron(O.white, 0.6, 0.05)],
  astronomer: (O) => [[...HATS.coif(O, O.white), ...HATS.pileus(O, O.navy)], [], O.blue], // (a scholar's cap over a coif: under a pointed hood he was taken for a wizard)
  stablehand: (O) => [HATS.straw(O)],
  adviser: (O, M) => [HATS.chaperon(O, O.purple), chain(O, M.gold), O.purple],
  miner: (O) => [HATS.hood(O, O.grey), apron(O.leather, 0.55, -0.02)],
  // owner 2026-10-30: the librarian in a brown cap (no robe, the owner says)
  librarian: (O) => [HATS.pileus(O, O.brown)],
  // owner 2026-11-01: the sailor in a red knitted cap
  sailor: (O) => [HATS.knit(O, O.wool)],
  // owner 2026-11-13: the messenger in a feathered red beret with a leather satchel, the
  // street sweeper in a grey knitted cap and a canvas apron, the diplomat in a broad navy hat, a gold chain and a long robe
  messenger: (O, M) => [HATS.beret(O, M.clothRed), satchel(O.leather)],
  // owner 2026-12-14: the mercenary in a dark hood over a mail collar, a purse for his pay
  mercenary: (O, M) => [HATS.hood(O, O.black), [...mailCollar(O), ...purse(M.gold)]],
  // owner 2026-12-19: the Explorer in a hood and a long brown travel cloak, a leather satchel at the hip (the staff is held, leaned or slung
  // in each scene, work.js)
  explorer: (O) => [HATS.hood(O, O.brown), [[boxGeo(0.48, 0.86, 0.035).rotateX(0.1).translate(0, 0.36, -0.3), O.brown], ...satchel(O.leather)]],
  sweeper: (O) => [HATS.knit(O, O.grey), apron(O.canvas)],
  diplomat: (O, M) => [HATS.wideFelt(O, O.navy), chain(O, M.gold), O.navy],
  // owner 2026-11-15: the Physicist in a dark teal cap and robe
  physicist: (O) => [HATS.pileus(O, O.teal), [], O.teal],
  // owner 2026-11-14: the Judge in a white coif, a gold chain and a long scarlet robe; the Bailiff in a black cap and a blue
  // tabard
  judge: (O, M) => [HATS.coif(O, O.white), chain(O, M.gold), M.clothRed],
  bailiff: (O, M) => [HATS.flatCap(O, O.black), tabard(M.clothBlue, false)],
  // owner 2026-10-25: clergy (a red stole; the bishop a mitre with a gold band)
  priest: (O, M) => [HATS.tonsure(O), [[boxGeo(0.16, 0.85, 0.04).translate(0, 0.42, 0.29), M.clothRed]]],
  bishop: (O, M) => [HATS.mitre(O, M.gold), [[boxGeo(0.16, 0.85, 0.04).translate(0, 0.42, 0.29), M.clothRed]]],
  // owner 2026-10-23: the jester's cap (two-coloured horns with bells)
  jester: (O, M) => [jesterCap(M)],
  // owner 2026-11-04: the prisoner bareheaded in a drab tunic, a rope for a belt
  prisoner: (O) => [[], [[cylGeo(0.24, 0.245, 0.05, 12).translate(0, 0.47, 0), O.brown]]],
};
const BY_COLOR = new Map(Object.entries(OUTFITS).map(([job, f]) => [JOBS[job].color.toLowerCase(), f]));
// owner 2026-10-30: the raiders of the night raid (stories/raid.js), no job of the kingdom: black clothes, a black bandana
// knotted round the head with its ends hanging at the back, a dark red one over the nose and mouth
export const BANDIT = '#1b181a';
BY_COLOR.set(BANDIT, (O) => [[[new THREE.SphereGeometry(0.195, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(1, 0.95, 1.05).translate(0, 1.05, -0.01), O.black],
  [new THREE.SphereGeometry(0.06, 8, 6).translate(0, 1.13, -0.19), O.black],
  [boxGeo(0.07, 0.2, 0.02).rotateX(0.25).rotateZ(0.2).translate(-0.04, 1.02, -0.22), O.black], [boxGeo(0.06, 0.17, 0.02).rotateX(0.25).rotateZ(-0.25).translate(0.05, 1.03, -0.21), O.black]],
  [[new THREE.CylinderGeometry(0.175, 0.2, 0.19, 14, 1, true, -Math.PI * 0.6, Math.PI * 1.2).translate(0, 0.95, 0.01), O.bandana],
    [new THREE.ConeGeometry(0.09, 0.14, 3).rotateX(Math.PI).scale(1, 1, 0.4).translate(0, 0.8, 0.17), O.bandana],
    [cylGeo(0.19, 0.2, 0.04, 14).translate(0, 0.86, 0), O.black]]]);

/** Puts on the outfit of the job whose colour the tunic has (nothing for a colour that is no job's). */
export function dress(P, color, M, { seated = false, ground = false } = {}) {
  const f = BY_COLOR.get(String(color).toLowerCase());
  if (!f) return;
  const O = mats(M);
  const [head, body = [], robeMat = null] = f(O, M, P);
  const mesh = ([geo, mat], parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m; };
  if (head) {
    // the head piece takes the plain cap's place in P.hat
    for (const c of [...P.hat.children]) c.visible = false;
    for (const part of head) mesh(part, P.hat);
  }
  for (const part of body) {
    const side = part[2] === 'l' ? P.l : part[2] === 'r' ? P.r : null;
    // owner 2026-11-25: a glove or a cuff below the elbow goes with the forearm
    if (side?.elbow) { part[0].computeBoundingBox(); const y = (part[0].boundingBox.min.y + part[0].boundingBox.max.y) / 2; if (y < -0.33) { mesh([part[0].clone().translate(0, 0.32, 0), part[1]], side.elbow); continue; } }
    mesh(part, side ? side.g : P.body);
  }
  if (robeMat && !seated && !ground) for (const part of robe(robeMat)) mesh(part, P.body);
}

/**
 * Plate armour for the new Knight of the Grand Joust (owner 2026-11-01): from the crowning in the throne room on (throne.js)
 * and as he rides the lists after it (grandjoust.js). A polished breastplate with a gold ridge and belt, pauldrons,
 * vambraces and gauntlets, a blue surcoat skirt and cape, and (standing) greaves and an open-faced helmet with a blue and
 * white plume. Seated on a horse: no skirt or greaves, a shorter cape, and the rider's own helmet (no `helmet`).
 */
export function plateArmor(P, M, { seated = false, helmet = true } = {}) {
  const O = mats(M);
  const mesh = ([geo, mat], parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m; };
  const body = [
    [cylGeo(0.205, 0.27, 0.44, 16).translate(0, 0.62, 0), O.steel], // the breastplate
    [new THREE.SphereGeometry(0.21, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.5, 0.95).translate(0, 0.83, 0), O.steel],
    [boxGeo(0.035, 0.42, 0.03).rotateX(-0.15).translate(0, 0.62, 0.25), M.gold], // its ridge
    [cylGeo(0.11, 0.17, 0.1, 14).translate(0, 0.9, 0), O.steel], // the gorget
    [cylGeo(0.272, 0.276, 0.05, 16).translate(0, 0.42, 0), M.gold], // the belt
    [cylGeo(0.28, 0.31, 0.1, 16).translate(0, 0.35, 0), O.steel], // the faulds
    [cylGeo(0.3, 0.33, 0.1, 16).translate(0, 0.26, 0), O.steel],
    // the cape from the shoulders, falling clear of the back
    seated ? [boxGeo(0.56, 0.75, 0.025).rotateX(0.12).translate(0, 0.47, -0.33), M.clothBlue] : [boxGeo(0.56, 1.1, 0.025).rotateX(0.12).translate(0, 0.3, -0.34), M.clothBlue],
    [new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.84, -0.22), M.gold],
  ];
  if (!seated) body.push([cylGeo(0.32, 0.37, 0.36, 16, 1, true).translate(0, 0.03, 0), M.clothBlue]); // the surcoat skirt
  for (const part of body) mesh(part, P.body);
  for (const arm of [P.r, P.l]) for (const part of [
    [new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.05, 0.95, 1.15), O.steel], // the pauldron
    [cylGeo(0.125, 0.135, 0.07, 12).translate(0, -0.1, 0), O.steel],
    [new THREE.SphereGeometry(0.1, 10, 8).translate(0, -0.3, 0), O.steel], // the elbow
    [cylGeo(0.088, 0.098, 0.26, 10).translate(0, -0.46, 0), O.steel], // the vambrace
    [new THREE.SphereGeometry(0.075, 8, 6).scale(1, 1.2, 1).translate(0, -0.66, 0), O.steel], // the gauntlet
  ]) mesh(part, arm.g);
  // the walking legs bend at the knee (work.js, leg.userData.knee, 0.3 below the hip): the greave and the sabaton go with the shin
  for (const leg of P.legs || []) {
    const knee = leg.userData.knee || leg, dy = leg.userData.knee ? 0.3 : 0;
    for (const [part, at] of [
      [[cylGeo(0.095, 0.1, 0.22, 10).translate(0, -0.12, 0), O.steel], leg], // the cuisse
      [[new THREE.SphereGeometry(0.1, 10, 8).translate(0, -0.26 + dy, 0), O.steel], knee], // the knee
      [[cylGeo(0.095, 0.1, 0.26, 10).translate(0, -0.42 + dy, 0), O.steel], knee], // the greave
      [[boxGeo(0.15, 0.09, 0.27).translate(0, -0.56 + dy, 0.04), O.steel], knee], // the sabaton
    ]) mesh(part, at);
  }
  if (helmet) {
    for (const c of [...P.hat.children]) c.visible = false;
    for (const part of [
      [new THREE.SphereGeometry(0.205, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.1, 1.05).translate(0, 1.08, 0), O.steel],
      // the sides and the back, open at the face
      [new THREE.SphereGeometry(0.21, 16, 8, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, Math.PI / 2, 0.55).translate(0, 1.08, 0), O.steelBoth],
      [new THREE.TorusGeometry(0.21, 0.018, 6, 20).rotateX(Math.PI / 2).translate(0, 1.09, 0), M.gold],
      [new THREE.SphereGeometry(0.08, 8, 6).scale(1, 2.8, 0.8).rotateX(-0.6).translate(0.04, 1.42, -0.1), O.feather], // the plume
      [new THREE.SphereGeometry(0.07, 8, 6).scale(1, 2.6, 0.8).rotateX(-0.75).translate(-0.05, 1.4, -0.14), M.clothBlue],
    ]) mesh(part, P.hat);
  }
}

/**
 * A Crusader's armour (owner 2026-11-07, stories/crusade.js): the Knight's plate (plateArmor) with a white surcoat and cape
 * instead of the blue, a white tabard over the breastplate with a red cross, a red and white plume, a long sword in the
 * right hand and a white kite shield with the red cross on the left arm. Returns { sword, shield }.
 */
let paladinMats = null;
export function paladinArmor(P, M, { shield = true } = {}) {
  plateArmor(P, M);
  paladinMats ??= {
    white: new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.75, side: THREE.DoubleSide }),
    red: new THREE.MeshStandardMaterial({ color: '#b3202a', roughness: 0.6 }),
  };
  const O = paladinMats;
  P.root.traverse((m) => { if (m.isMesh && m.material === M.clothBlue) m.material = O.white; });
  const mesh = ([geo, mat], parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m; };
  for (const part of [
    [boxGeo(0.44, 0.62, 0.03).rotateX(-0.12).translate(0, 0.58, 0.27), O.white], // the tabard
    [boxGeo(0.09, 0.42, 0.035).rotateX(-0.12).translate(0, 0.6, 0.29), O.red], // its cross
    [boxGeo(0.32, 0.08, 0.035).rotateX(-0.12).translate(0, 0.67, 0.285), O.red],
  ]) mesh(part, P.body);
  // the plume red and white
  P.hat.traverse((m) => { if (m.isMesh && m.material === O.white) m.material = O.red; });
  const sword = new THREE.Group();
  mesh([boxGeo(0.06, 0.95, 0.02).translate(0, -0.62, 0.06), M.iron || M.gear], sword); // the blade, along the arm
  mesh([boxGeo(0.26, 0.04, 0.05).translate(0, -0.14, 0.06), M.gold], sword); // the cross guard
  mesh([cylGeo(0.025, 0.025, 0.16, 6).translate(0, -0.05, 0.06), M.woodDark], sword);
  P.r.hand.add(sword);
  let kite = null;
  if (shield) {
    kite = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.26, 0.28); shape.lineTo(0.26, 0.28); shape.lineTo(0.24, -0.05); shape.quadraticCurveTo(0.12, -0.38, 0, -0.5);
    shape.quadraticCurveTo(-0.12, -0.38, -0.24, -0.05); shape.lineTo(-0.26, 0.28);
    mesh([new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }), O.white], kite);
    mesh([boxGeo(0.07, 0.62, 0.02).translate(0, -0.08, 0.05), O.red], kite);
    mesh([boxGeo(0.4, 0.07, 0.02).translate(0, 0.1, 0.05), O.red], kite);
    kite.position.set(-0.12, -0.35, 0.05);
    kite.rotation.y = -Math.PI / 2; // on the outside of the forearm, facing out
    P.l.g.add(kite);
  }
  return { sword, shield: kite };
}

/**
 * A Noble's clothes (owner 2026-11-07: light blue, with a cloak): on a person made with NOBLE as its colour (a light blue
 * tunic, no job's outfit). A light blue cloak with a white fur collar from the shoulders, a gold clasp and chain, a gold
 * belt, and a soft light blue cap with a white feather.
 */
export const NOBLE = '#9ccaf0';
let nobleMats = null;
export function nobleAttire(P, M) {
  nobleMats ??= {
    cloak: new THREE.MeshStandardMaterial({ color: '#79b0e2', roughness: 0.8, side: THREE.DoubleSide }),
    fur: new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 1 }),
    cap: new THREE.MeshStandardMaterial({ color: '#86bbe8', roughness: 0.85 }),
  };
  const O = nobleMats;
  const mesh = ([geo, mat], parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m; };
  for (const part of [
    // the cloak: an open cone round the back, from the shoulders to below the knees
    [new THREE.CylinderGeometry(0.34, 0.47, 1.18, 18, 1, true, Math.PI / 2 - 0.25, Math.PI + 0.5).translate(0, 0.27, -0.02), O.cloak],
    [new THREE.TorusGeometry(0.22, 0.065, 8, 20).rotateX(Math.PI / 2).scale(1.15, 1, 1).translate(0, 0.86, -0.01), O.fur], // the fur collar
    [new THREE.SphereGeometry(0.045, 8, 6).translate(0, 0.84, 0.2), M.gold], // the clasp
    [new THREE.TorusGeometry(0.13, 0.012, 5, 18, Math.PI).rotateZ(Math.PI).rotateX(-0.35).translate(0, 0.78, 0.13), M.gold], // the chain
    [cylGeo(0.236, 0.242, 0.06, 14).translate(0, 0.46, 0), M.gold], // the belt
  ]) mesh(part, P.body);
  for (const c of [...P.hat.children]) c.visible = false;
  for (const part of [
    [new THREE.SphereGeometry(0.23, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.05, 0.45, 1.05).translate(0, 1.15, 0), O.cap],
    [cylGeo(0.2, 0.21, 0.05, 14).translate(0, 1.15, 0), O.cap],
    [new THREE.SphereGeometry(0.05, 8, 6).scale(0.8, 3.2, 0.8).rotateX(-0.5).rotateZ(-0.4).translate(0.14, 1.32, -0.08), O.fur], // the feather
  ]) mesh(part, P.hat);
}

function jesterCap(M) {
  const parts = [[cylGeo(0.215, 0.2, 0.1, 12).translate(0, 1.17, 0), M.gold]];
  // three floppy horns (left, right, back), each going up and out and then drooping, a bell at each tip
  const horn = (dir, mat) => {
    const seg = (from, a, h, r0, r1) => {
      const geo = cylGeo(r1, r0, h, 8).translate(0, h / 2, 0);
      if (dir[2]) geo.rotateX(-a * dir[2]); else geo.rotateZ(a * dir[0]);
      parts.push([geo.translate(from.x, from.y, from.z), mat]);
      return from.clone().add(new THREE.Vector3(-Math.sin(a) * h * dir[0], Math.cos(a) * h, -Math.sin(a) * h * dir[2]));
    };
    const tip = seg(seg(new THREE.Vector3(0, 1.2, 0), 0.75, 0.26, 0.11, 0.06), 2.1, 0.2, 0.06, 0.025);
    parts.push([new THREE.SphereGeometry(0.045, 8, 6).translate(tip.x, tip.y, tip.z), M.gold]);
  };
  horn([1, 0, 0], M.clothRed); horn([-1, 0, 0], M.greens); horn([0, 0, 1], M.clothRed);
  return parts;
}
