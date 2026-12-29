// Browser entry. window.SK.setup(data) builds the kingdom; window.SK.frame(f) renders frame f of the
// 30 s video deterministically (t = f / 30). In viewer mode an orbit camera runs in real time.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { world, CASTLE } from '../../sim/world.js';
import { makeMaterials } from './materials.js';
import { buildTerrain, buildOverlay, buildWater } from './terrain.js';
import { buildCastle } from './castle.js';
import { buildHouses, buildAnimatedHouse } from './houses.js';
import { buildBuildings } from './buildings.js';
import { buildNature } from './nature.js';
import { buildLife } from './life.js';
import { buildEnvironment } from './env.js';
import { makePlan, evaluate, orbitPose, clearView, indoorScene, barScene, dungeonScene, mineScene, courtScene, AWAY_VARIANTS } from './timeline.js';
import { createOverlay } from './overlay.js';
import { buildWorkScene, sceneOf, rig, setStrideClock } from './work.js';
import { buildCaravan } from './caravan.js';
import { buildTavernInterior } from './tavern.js';
import { buildChurchInterior } from './church.js';
import { buildStory } from './stories/index.js';
import { partU, shotU, sceneClock, partTimes } from './split.js'; // owner 2026-12-22: the event in two parts
import { outsideGate } from './stories/raid.js';
import { buildFields, buildWheat } from './ambient.js';
import { buildWallWatch } from './wallwatch.js';
import { buildPasture, buildLaundry } from './everyday.js';
import { buildSparring, buildDummyDrill } from './drills.js';
import { buildGroup, buildMate, groupPlace } from './group.js';
import { cueOf } from './longPlan.js';
import { buildBoat, buildRiverbank, buildNightWatch, buildStroll } from './away.js';
import { povCamera } from './pov.js';
import { buildVisit } from './visit.js';
import { buildBakehouse } from './bakery.js';
import { buildSweepRoom, buildLectureRoom, buildLibraryRoom } from './room.js';
import { buildCourtJob, COURT_AT } from './court.js';
import { buildDungeon } from './dungeon.js';
import { buildMine } from './mine.js';
import { huntSpot } from '../../sim/wall.js';
import { buildQueue } from './queue.js';
import { heightAt, WATER_LEVEL } from '../../sim/world.js';
import { JOBS } from '../../sim/tiers.js';
import { pointInObb, grow } from '../../sim/geometry.js';
import { shopsOf, shopOf, SHOP_SCENES, COUNTING_HOUSE } from '../../sim/shops.js';
import { setCastLevels } from './stories/common.js';
import { setupHowto } from './howto/index.js';
import { setupQa } from './qa.js';

const FPS = 30;

function seasonOf(date) {
  const m = Number(date.slice(5, 7));
  return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
}

async function setup(data) {
  if (data.mode === 'howto') return setupHowto(data); // owner 2026-12-22: a "how it works" Short, sets of its own and no town
  const t0 = performance.now();
  const { state, diff } = data;
  const viewer = data.mode === 'viewer', town = data.mode === 'qa'; // (owner 2026-12-29: the Q&A Short, the whole town with shots of its own, qa.js)
  const width = viewer ? window.innerWidth : data.width || 1080, height = viewer ? window.innerHeight : data.height || 1920;
  await Promise.all([document.fonts.load('700 40px Cinzel'), document.fonts.load('800 40px Inter')]).catch(() => {});

  const w = world(state.seed);
  const season = seasonOf(state.date);
  const renderer = new THREE.WebGLRenderer({ antialias: viewer, preserveDrawingBuffer: !viewer, powerPreference: 'high-performance' });
  renderer.setPixelRatio(viewer ? Math.min(2, window.devicePixelRatio) : 1);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true; // only for materials with planes of their own (the University's passage, stories/dayinlife.js)
  renderer.shadowMap.type = viewer ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById('stage').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(viewer ? 50 : 52, width / height, 1, 30000);
  const M = makeMaterials(state.seed);

  const terrain = buildTerrain(w, { season });
  terrain.userData.uniforms.overlayMap.value = buildOverlay(w, state);
  terrain.userData.uniforms.pavedMap.value = terrain.userData.uniforms.overlayMap.value.userData.paved;
  terrain.userData.uniforms.snow.value = diff.weather === 'snow' ? 0.85 : 0;
  scene.add(terrain);
  const water = buildWater(w);
  scene.add(water);
  const castle = buildCastle(M);
  scene.add(castle.group);

  // houses built or rebuilt today are animated individually in the video, and a few that got another storey
  const raisedToday = (diff.housesRaised || []).filter((id) => !diff.housesBuilt.includes(id)).slice(0, 6);
  // and the three houses that burn in the night raid (they turn black at the end, stories/raid.js)
  const burning = diff.story?.id === 'raid' && diff.story.step === 'attack' ? diff.story.houses.filter((id) => !diff.housesBuilt.includes(id) && !raisedToday.includes(id)) : [];
  // (owner 2026-11-07) the night of the raid: no houses outside the wall in front of the gate (stories/raid.js outsideGate)
  // (owner 2026-12-14) and the day of the siege (stories/gate.js): the army camps there
  const away = new Set(!viewer && ((diff.story?.id === 'raid' && diff.story.step === 'attack') || diff.story?.id === 'siege') ? outsideGate(state, w, diff.story) : []);
  const todays = viewer ? [] : [...diff.housesBuilt, ...diff.housesRebuilt].slice(0, 60).concat(raisedToday, burning).filter((id) => !away.has(id));
  const animatedIds = new Set([...todays, ...away]);
  const houses = buildHouses(state, w, M, { animatedIds });
  scene.add(houses.group);
  const animated = new Map();
  for (const id of todays) {
    const h = state.houses.find((x) => x.id === id);
    const a = buildAnimatedHouse(houses.shapes.get(id), h, state.seed, M, houses, { raised: raisedToday.includes(id) });
    animated.set(id, a);
    scene.add(a.group);
  }
  const buildings = buildBuildings(w, state, M, { season });
  scene.add(buildings.group);
  const nature = buildNature(w, state, M, { season });
  scene.add(nature.group);

  const plan = viewer || town ? null : makePlan({ state, diff, houses, animated, buildings, castle, times: data.times ?? null });
  // chimneys of animated houses start smoking once their roof is on
  const extraChimneys = [];
  if (plan) for (const tg of plan.targets) {
    const a = tg.kind === 'house' && animated.get(tg.id);
    if (a?.chimneyTop) extraChimneys.push({ pos: a.chimneyTop, dark: false, rate: 1, startAt: tg.t0 + (tg.t1 - tg.t0) * 0.8 });
  }
  for (const [id, a] of animated) if (a.chimneyTop && !plan?.targets.some((tg) => tg.id === id)) extraChimneys.push({ pos: a.chimneyTop, dark: false, rate: 1, startAt: (plan?.clock.update ?? 25) - 4 });
  const life = buildLife(w, state, M, castle, houses, buildings, { weather: diff.weather, extraChimneys });
  scene.add(life.group);
  if (town) return setupQa({ data, w, scene, camera, renderer, M, water, castle, houses, buildings, nature, life, width, height, begun: t0 });
  // named villagers are shown at work in their croft; today's named villagers arrive in a caravan
  const works = [];
  const ctx0 = {};
  let caravan = null, tavern = null, church = null;
  const stories = [];
  // villager shots seen through the villager's eyes (pov.js): the camera, the name label and the head that hides
  const povs = [];
  const povFor = (tg, rig, look) => {
    const p = povCamera(rig, look);
    tg.cam = p.cam;
    tg.labelPos = p.labelPos;
    tg.povRig = p;
    povs.push(tg);
  };
  const yFn = (x, z) => heightAt(w, x, z) + 0.03;
  const interiors = []; // villagers working inside a building (the baker's bakehouse), lit while the camera is in
  const ambientScene = (id, hero) => {
    const a = { w, M, seed: state.seed, hero };
    const watch = (o) => buildWallWatch({ castle, w, state, M, seed: state.seed, hero, ...o });
    return id === 'patrol' ? watch({ mode: 'day' }) : id === 'change' ? watch({ mode: 'change' })
      : id === 'sparring' ? buildSparring(a) : id === 'pasture' ? buildPasture(a) : id === 'laundry' ? buildLaundry(a)
        : id === 'wheat' ? buildWheat({ ...a, month: Number(state.date.slice(5, 7)) }) : buildFields(a);
  };
  const awayScene = (variant, hero, home, guest = null, later = 0) => {
    const ground = (x, z) => heightAt(w, x, z);
    // guards on the castle walls or the Second Wall: by day, at night, the changing of the guard
    const WATCH = { walls: ['castle', 'day'], wallnight: ['castle', 'night'], change: ['castle', 'change'], wall2: ['wall2', 'day'], wall2night: ['wall2', 'night'], wall2change: ['wall2', 'change'] };
    if (WATCH[variant]) return buildWallWatch({ where: WATCH[variant][0], mode: WATCH[variant][1], castle, w, state, M, seed: state.seed, hero, tag: false, later });
    // an everyday shot as the villager's own scene (owner 2026-10-23): the big name label where the small tag would be
    if (['fields', 'wheat', 'laundry'].includes(variant)) {
      const st = ambientScene(variant, hero);
      if (!st) return null;
      const tag = st.labels.shift();
      return { ...st, labels: [], banner: null, labelPos: tag?.pos ?? st.focus.clone().add(new THREE.Vector3(0, 1.6, 0)) };
    }
    // owner 2026-10-25: knights spar in the lists of the Tournament Ground once it stands, fishermen fish from the town's
    // dock (the pier's far end) or row out off its end
    const lists = ['knight', 'warrior', 'cavalier'].includes(hero.job) && done('tournament');
    const dock = done('dock'), pier = dock && dockPier(dock);
    return variant === 'sparring' ? buildSparring({ M, seed: state.seed, hero, tag: false, at: lists ? atLot(lists, -12, -7).anchor : null })
        : variant === 'boat' ? buildBoat({ w, M, hero, home: pier ? pier.origin : home, heightAt: ground, shift: pier ? 9 : 0 })
          : variant === 'rod' || variant === 'net' ? buildRiverbank({ w, M, hero, home, heightAt: ground, mode: variant, guest, dock: pier })
          : buildNightWatch({ w, M, hero, home, heightAt: ground });
  };
  // where a villager works: the croft behind the house, facing away from it; the Fletcher works in the yard of
  // the Fletcher's Workshop once it stands (owner 2026-10-23), with the street (and the camera) in front
  const shop = state.buildings.some((b) => b.id === 'fletcher_workshop' && b.status === 'done') ? buildings.items.fletcher_workshop : null;
  // and fighters drilling at the straw dummy do it in the castle's training yard (owner 2026-10-23); merchants at a market
  // stall, the tax collector at the Counting House door, the apothecary at the shop (`face`: the way they look, along
  // the front, so the camera on the street sees the queue in profile)
  // (`y` above the lot's level, `back`: the camera on the lot's back side, -z)
  // the ground under a spot: the top of a building's paved foundation or a square's sloping side, else the terrain
  const pads = Object.values(buildings.items).filter((it) => it.pad && it.lot?.hw > 0);
  const floorOf = (x, z) => {
    let y = yFn(x, z);
    for (const { lot, base, padH, flare } of pads) {
      const c = Math.cos(-lot.rot), s = Math.sin(-lot.rot), dx = x - lot.x, dz = z - lot.z;
      const out = Math.max(Math.abs(dx * c - dz * s) - lot.hw - 0.5, Math.abs(dx * s + dz * c) - lot.hd - 0.5);
      if (out <= 0) y = Math.max(y, base + 0.05);
      else if (out < flare) y = Math.max(y, base + 0.05 - (padH * out) / flare);
    }
    return y;
  };
  // a spot in front of a lot may be off its foundation, down on the grass (2026-10-24: the woodcutter in front of the sawmill
  // and his visitor stood 0.25 m up in the air)
  const atLot = (item, x, z, { y = 0, back = false } = {}) => {
    const { lot } = item, o = item.toWorld([0, 0, 0]), e = item.toWorld([1, 0, 0]), s = back ? -1 : 1;
    const floorAt = (px, pz) => (pointInObb(grow(lot, 0.4), px, pz) ? item.base + y : floorOf(px, pz));
    const anchor = item.toWorld([x, y, z]);
    anchor.y = floorAt(anchor.x, anchor.z);
    return { anchor, ax: -Math.sin(lot.rot) * s, az: Math.cos(lot.rot) * s, floorAt, face: Math.atan2(e.x - o.x, e.z - o.z) };
  };
  const done = (id) => state.buildings.some((b) => b.id === id && b.status === 'done') && buildings.items[id];
  // the dock's pier (buildings.js: a deck 0.75 m up, from the bank out over the water, `pier`), its end over the water
  const dockPier = (d) => {
    const { origin: [ox, oz], dir: [dx, dz], reach } = d.pier;
    const o = d.toWorld([ox, 0.75, oz]);
    const out = d.toWorld([ox + dx, 0.75, oz + dz]).sub(o).normalize(), along = d.toWorld([ox + dz, 0.75, oz - dx]).sub(o).normalize();
    return { origin: o, out, along, reach };
  };
  // owner 2026-10-23: the jobs with a workplace of their own work there once it stands, every scene of the job: the smith in
  // the forge's yard, the woodcutter by the sawmill's log pile, the mason on the quarry's top terrace by the cut blocks, the
  // miller at the windmill door, the executioner at the foot of the pillory (the camera on the market square); lot-local
  // spots in front of each building, the croft scene's props around them
  const PLACES = {
    blacksmith: ['forge', 1.6, 6.4], toolsmith: ['forge', 1.6, 6.4], woodcutter: ['sawmill', 0.8, 9.2],
    stonemason: ['quarry', -8, -12.4, { y: 0.2, back: true }], miller: ['windmill', 2.6, 5.4], executioner: ['pillory', 0.3, -3.0, { back: true }],
    // owner 2026-10-25: the potter, the tailor and the cobbler in front of their stalls on the market square, the scholar
    // on the University's lawn, the cooper, the bell founder and the clockmaker in front of their workshops on the ward squares
    potter: ['potter_stall', 0, 2.7], tailor: ['tailor_stall', 0, 2.7], cobbler: ['cobbler_stall', 0, 2.7],
    scholar: ['university', 6, -3, { y: 0.12 }], cooper: ['cooperage', 0, 3.6], bellfounder: ['bell_foundry', 0, 3.8], clockmaker: ['clock_tower', 0, 4.2],
    // owner 2026-10-29: the miner at the Mine's rock face, beside the adit
    miner: ['mine', 4.5, 2.6, { back: true }],
    // owner 2026-10-30: the librarian on the University's lawn, the other side of its gate from the scholar
    librarian: ['university', -6, -3, { y: 0.12 }],
    // owner 2026-11-25: the philosopher and the physicist on the University's lawn too, the adviser and the Diplomat on the
    // Town Hall's steps in front of its arcade
    philosopher: ['university', 6, 5, { y: 0.12 }], physicist: ['university', -6, 5, { y: 0.12 }],
    adviser: ['townhall', -5, 9.6], diplomat: ['townhall', 5, 9.6],
    // owner 2026-11-25: in front of the new Stables (brushing a horse; the lunge stays on the far grass), the Schoolhouse, the
    // Observatory and the Tannery
    stablehand: ['stables', -1.5, 6.4, { only: ['stable', null] }], teacher: ['schoolhouse', 3, 6.2], astronomer: ['observatory', 2.5, 5.6], tanner: ['tannery', 0, 5.4],
  };
  // farmers work in one of the fields (owner 2026-10-23), on the crop (its surface is 0.12 m above the ground); the
  // odd ones, which have no hay bales in summer and autumn (buildFields in buildings.js)
  const fieldCount = Math.min(w.fields.length, 2 + Math.ceil(state.villagers.filter((v) => v.job === 'farmer').length / 2));
  const atField = (id) => {
    const f = w.fields[1 + 2 * (Math.abs(id) % Math.min(2, Math.floor(fieldCount / 2)))], c = Math.cos(f.rot), s = Math.sin(f.rot);
    const lx = f.hw * (id % 2 ? 0.35 : -0.35), lz = f.hd * 0.5;
    const anchor = new THREE.Vector3(f.x + lx * c - lz * s, 0, f.z + lx * s + lz * c);
    anchor.y = heightAt(w, anchor.x, anchor.z) + 0.12;
    return { anchor, ax: -s, az: c, floorAt: (x, z) => yFn(x, z) + (pointInObb(f, x, z) ? 0.09 : 0), onField: true };
  };
  // market stalls: two stall scenes in one video never share a stall
  const stalls = new Map();
  const stallOf = (id) => {
    if (!stalls.has(id)) {
      const used = new Set(stalls.values());
      let k = Math.abs(id) % 8;
      while (used.has(k) && used.size < 8) k = (k + 1) % 8;
      stalls.set(id, k);
    }
    return stalls.get(id);
  };
  // an alley between two houses near the rat catcher's (owner 2026-10-23): beside a house, clear from its front to its
  // back, with the next house 1.5 to 3 m away; the camera at its street end
  const shapes = [...houses.shapes.values()], inverse = new Map();
  const inHouse = (p, skip, pad) => shapes.some((o) => {
    if (o === skip || Math.abs(o.x - p.x) > 14 || Math.abs(o.z - p.z) > 14) return false;
    if (!inverse.has(o)) inverse.set(o, o.matrix.clone().invert());
    const q = p.clone().applyMatrix4(inverse.get(o));
    return Math.abs(q.x) < o.W / 2 + pad && Math.abs(q.z) < o.D / 2 + pad;
  });
  const alleyBy = (sh) => {
    const near = shapes.filter((o) => Math.hypot(o.x - sh.x, o.z - sh.z) < 160).sort((a, b) => Math.hypot(a.x - sh.x, a.z - sh.z) - Math.hypot(b.x - sh.x, b.z - sh.z));
    for (const o of near.slice(0, 80)) for (const sd of [1, -1]) {
      const at = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(o.matrix);
      const x = sd * (o.W / 2 + 1.0);
      if ([-o.D / 2, 0.3, o.D / 2].some((z) => inHouse(at(x, z), o, 0.3))) continue;
      if (!inHouse(at(sd * (o.W / 2 + 3.0), 0), o, 0.05)) continue;
      const anchor = at(x, 0.3), street = at(x, -1).sub(at(x, 0)).setY(0).normalize();
      anchor.y = yFn(anchor.x, anchor.z);
      // the camera looks down the alley from its street end, slowly in
      const from = at(x, -o.D / 2 - 1.2), to = at(x, -o.D / 2 + 0.7), look = anchor.clone().setY(anchor.y + 0.8);
      from.y = yFn(from.x, from.z) + 1.7; to.y = yFn(to.x, to.z) + 1.5;
      const cam = (u) => ({ pos: from.clone().lerp(to, u * u * (3 - 2 * u)), look });
      return { anchor, ax: street.x, az: street.z, floorAt: null, cam };
    }
    return null;
  };
  // the far grass beyond the fields (as the flock at pasture, everyday.js): the shepherd's pen
  const farField = [...w.fields].sort((a, b) => b.z * -1 - a.z * -1 || b.x - a.x).slice(0, 6).sort((a, b) => b.x - a.x)[0];
  // the hunter: in a clearing in the woods outside the Second Wall, shooting outward toward the trees
  const hunt = huntSpot(w, state);
  const workPlace = (job, sh, variant = null, id = 0, gallery = false) => {
    // owner 2026-11-25: the trades at their shops (src/sim/shops.js): behind the shop front's counter on their group's house,
    // facing the street; the first tax group behind the Counting House's barred counter. A test render (the gallery: no
    // villager id) takes the trade's first shop
    const shop = shopOf(state, id, variant, job) ?? (gallery && (!SHOP_SCENES[job] || SHOP_SCENES[job].includes(variant ?? null)) ? shopsOf(state).find((x) => x.job === job) : null);
    if (shop?.house === COUNTING_HOUSE && done('counting_house')?.counter) {
      const it = done('counting_house'), at = atLot(it, it.counter[0], it.counter[2]);
      return { ...at, face: Math.atan2(at.ax, at.az), shop: true };
    }
    const front = shop && houses.shops.get(shop.house);
    if (front) return { anchor: front.counter.clone(), ax: front.ax, az: front.az, floorAt: () => front.base, face: front.face, shop: true };
    if (variant === 'counting' && buildings.items.counting_house) return atLot(buildings.items.counting_house, -2.3, 2.1);
    if (variant === 'shop' && buildings.items.apothecary_shop) return atLot(buildings.items.apothecary_shop, -1.6, 2.4);
    if (variant === 'booth' && buildings.items.physician_booth) return atLot(buildings.items.physician_booth, -1.6, 2.6);
    // owner 2026-11-04: the Dungeon's corridor under its stair head in the castle courtyard, deep under the ground (dungeon.js)
    if (dungeonScene(variant) && buildings.items.dungeon) {
      const it = buildings.items.dungeon, e = it.toWorld([0, 0, 1]).sub(it.toWorld([0, 0, 0])).setY(0).normalize();
      return { anchor: it.toWorld([0, 0, 0]), ax: e.x, az: e.z, floorAt: () => it.base - 14, face: undefined };
    }
    // owner 2026-11-10: the Mine's gallery, deep under its hill (mine.js)
    if (mineScene(variant) && buildings.items.mine) {
      const it = buildings.items.mine, e = it.toWorld([0, 0, 1]).sub(it.toWorld([0, 0, 0])).setY(0).normalize();
      return { anchor: it.toWorld([0, 0, 0]), ax: e.x, az: e.z, floorAt: () => it.base - 18, face: undefined };
    }
    // owner 2026-11-14: the Judge in the courtroom of the Hall of Justice (a room of its own under the castle, court.js); the
    // Bailiff at the foot of its steps, beside the door
    if (courtScene(job, variant)) return { anchor: COURT_AT.clone(), ax: 0, az: 1, floorAt: () => COURT_AT.y, face: undefined };
    if (variant === 'doorway' && buildings.items.court) return { ...atLot(buildings.items.court, 2.4, 4.9), face: undefined };
    // the priest blesses one of the fields
    if (variant === 'bless' && fieldCount > 1) return atField(id);
    // the crier up on the Crier's Stand, calling to the square
    if (variant === 'stand' && buildings.items.crier_stand) return { ...atLot(buildings.items.crier_stand, 0.1, 0.25, { y: 0.77 }), face: undefined };
    // owner 2026-10-25: the baker bakes inside the town's Bakery (the bakehouse room inside its walls, door to the front),
    // the beekeeper tends the skeps of the Apiary from the end of its bench, knights cut at the straw dummy in the lists
    const bakery = job === 'baker' && done('bakery');
    if (bakery && indoorScene(job, variant)) {
      const at = atLot(bakery, -2.7, -0.2), e = bakery.toWorld([1, 0, 0]).sub(bakery.toWorld([0, 0, 0]));
      return { ...at, ax: e.x, az: e.z, face: undefined };
    }
    const apiary = job === 'beekeeper' && !['honey', 'swarm', 'smoke'].includes(variant) && done('apiary'); // owner 2026-11-17: those two in the croft
    if (apiary) {
      const e = apiary.toWorld([1, 0, 0]).sub(apiary.toWorld([0, 0, 0]));
      return { ...atLot(apiary, 2.55, 0.1), face: Math.atan2(-e.x, -e.z), as: 'apiary' };
    }
    const lists = variant === 'dummy' && ['knight', 'warrior', 'cavalier'].includes(job) && done('tournament');
    if (lists) return { ...atLot(lists, 12, -7), face: undefined };
    // owner 2026-11-01: the sailor on the middle pier of the Harbor (deck 0.73 m up, buildings.js harbor), facing along the
    // quay, the moored cog behind him (the camera on the other side of the pier)
    const harbor = job === 'sailor' && done('harbor');
    if (harbor) {
      const e = harbor.toWorld([1, 0, 0]).sub(harbor.toWorld([0, 0, 0])).normalize();
      const anchor = harbor.toWorld([-0.4, 0, 17.5]).setY(harbor.base + 0.73);
      return { anchor, ax: e.x, az: e.z, floorAt: () => harbor.base + 0.73 };
    }
    // owner 2026-11-08: the innkeeper unloads kegs in front of the tavern's door, the miner works the windlass on the far side
    // of the Mine's yard from its own (clear of the plank way, the cart and the spoil heap), the engineer's model trebuchet in front of the Engineers' Workshop
    if (variant === 'delivery' && done('tavern')) return { ...atLot(done('tavern'), 1.6, 7.4), face: undefined };
    if (variant === 'windlass' && done('mine')) return { ...atLot(done('mine'), 3.8, 9.2), face: undefined };
    // owner 2026-11-17: the cart out of the adit along the plank way (the scene's frame is the lot's, 2 m out from the adit), seen
    // from the front and to the side of the ore pile
    if (variant === 'adit' && done('mine')) {
      const it = done('mine'), o = it.toWorld([0, 0, 0]), ez = it.toWorld([0, 0, 1]).sub(o), cam = it.toWorld([0.84, 0, 0.55]).sub(o); // (from the side: the lot's own cart of ore stood cut in the corner)
      return { ...atLot(it, 0, 2.0), ax: cam.x, az: cam.z, face: Math.atan2(ez.x, ez.z) };
    }
    // owner 2026-12-14: the judge reads the law in the University's library, where the librarian's own room stands
    if (variant === 'library' && done('university')) return { ...atLot(done('university'), ...PLACES.librarian.slice(1)), face: undefined };
    if (variant === 'trebuchet' && done('engineer_workshop')) return { ...atLot(done('engineer_workshop'), 0.4, 5.6), face: undefined };
    const place = PLACES[job] && (!PLACES[job][3]?.only || PLACES[job][3].only.includes(variant ?? null)) && done(PLACES[job][0]);
    if (place) return { ...atLot(place, ...PLACES[job].slice(1)), face: undefined };
    if (job === 'farmer' && fieldCount > 1 && state.buildings.some((b) => b.id === 'fields')) return atField(id);
    if (variant === 'stall' && buildings.items.market) {
      // behind the counter of one of the eight stalls (buildings.js), facing the middle of the square
      const m = buildings.items.market, k = stallOf(id), side = k < 4 ? -1 : 1, x = [-15, -5, 5, 15][k % 4];
      const anchor = m.toWorld([x, 0.05, side * 11.65]), mid = m.toWorld([x, 0, 0]);
      const d = new THREE.Vector3().subVectors(mid, anchor).setY(0).normalize();
      return { anchor, ax: d.x, az: d.z, floorAt: () => m.base + 0.05, face: Math.atan2(d.x, d.z) };
    }
    // the bard and the jester perform in the market square, between the north stalls and the road
    if ((variant === 'square' || variant === 'proclaim' || variant === 'preach') && buildings.items.market) {
      const m = buildings.items.market, x = [-11, 11, -3, 3][Math.abs(id) % 4];
      const anchor = m.toWorld([x, 0.05, -6.5]), d = m.toWorld([x, 0.05, 0]).sub(anchor).setY(0).normalize();
      return { anchor, ax: d.x, az: d.z, floorAt: () => m.base + 0.05 };
    }
    if (variant === 'alley') { const a = alleyBy(sh); if (a) return a; }
    if ((variant === 'pen' || variant === 'pasture') && farField) {
      const anchor = new THREE.Vector3(farField.x + farField.hw + 12, 0, farField.z + (variant === 'pen' ? 2 : -5));
      anchor.y = yFn(anchor.x, anchor.z);
      return { anchor, ax: 0, az: 1, floorAt: null };
    }
    // owner 2026-11-13: the stablehand lunges a horse on the grass beyond the fields, a way along from the shepherd's pen
    if (variant === 'lunge' && farField) {
      const anchor = new THREE.Vector3(farField.x + farField.hw + 13, 0, farField.z - 12);
      anchor.y = yFn(anchor.x, anchor.z);
      return { anchor, ax: 0.94, az: 0.34, floorAt: null };
    }
    // the falconer in the same clearing, a few steps to one side, the falcon flying out over the grass
    if (variant === 'meadow') {
      const { ox, oz } = hunt, anchor = new THREE.Vector3(hunt.x - ox * 4 + oz * 4, 0, hunt.z - oz * 4 - ox * 4);
      anchor.y = yFn(anchor.x, anchor.z);
      // facing out over the grass, the falcon's loop in front of him (work.js); the camera side on, far enough back to
      // keep the falconer and the whole loop in the picture
      const mid = anchor.clone().add(new THREE.Vector3(ox * 0.95, 1.75, oz * 0.95)), side = new THREE.Vector3(oz, 0, -ox);
      const from = mid.clone().addScaledVector(side, 6.6), to = mid.clone().addScaledVector(side, 6.0);
      from.y = Math.max(from.y + 0.4, yFn(from.x, from.z) + 1.4); to.y = Math.max(to.y + 0.3, yFn(to.x, to.z) + 1.4);
      const cam = (u) => ({ pos: from.clone().lerp(to, u * u * (3 - 2 * u)), look: mid });
      return { anchor, ax: side.x, az: side.z, floorAt: null, face: Math.atan2(ox, oz), cam };
    }
    if (variant === 'boar' || variant === 'stag') {
      const { ox, oz } = hunt, anchor = new THREE.Vector3(hunt.x - ox * 3, 0, hunt.z - oz * 3);
      anchor.y = yFn(anchor.x, anchor.z);
      // side on (2026-12-27): the hunter, the arrow's whole flight and the animal in one picture (acts.js shoot)
      return { anchor, ax: -ox, az: -oz, floorAt: null };
    }
    // owner 2026-12-20: the Explorer's table stands in the hunter's clearing, the camera looking out to the trees: behind him there is
    // room for the camp his levels buy (levels7.js), in a croft the house is 4 m away
    if (job === 'explorer' && ['chart', 'lookout', 'mule'].includes(variant ?? 'chart')) { // (2026-12-27: the lookout too, it looked at a house wall)
      const { ox, oz } = hunt, anchor = new THREE.Vector3(hunt.x - ox * 3, 0, hunt.z - oz * 3);
      anchor.y = yFn(anchor.x, anchor.z);
      return { anchor, ax: -ox, az: -oz, floorAt: null };
    }
    // the engineer in front of a building going up, the plan in hand
    if (variant === 'site') {
      const id0 = (state.pendingConstruction || []).map((p) => p.building).find((b) => buildings.items[b]?.lot?.hw > 0);
      if (id0) return { ...atLot(buildings.items[id0], 0, buildings.items[id0].lot.hd + 3.5), face: undefined };
    }
    if (variant === 'dummy' && castle.training) {
      const { at, view, floor } = castle.training;
      return { anchor: at.clone(), ax: view[0], az: view[1], floorAt: () => floor };
    }
    if (job === 'fletcher' && shop) {
      const { lot } = shop;
      const floorAt = (x, z) => (pointInObb(grow(lot, 0.4), x, z) ? shop.base : yFn(x, z));
      return { anchor: shop.toWorld([0.2, 0, 3.6]), ax: -Math.sin(lot.rot), az: Math.cos(lot.rot), floorAt };
    }
    const c = Math.cos(sh.rot), s = Math.sin(sh.rot);
    const ax = -s * sh.side, az = c * sh.side; // from the house toward its croft
    const anchor = new THREE.Vector3(sh.x + ax * (sh.D / 2 + 4.2), 0, sh.z + az * (sh.D / 2 + 4.2));
    anchor.y = yFn(anchor.x, anchor.z);
    return { anchor, ax, az, floorAt: null };
  };
  // the work scene in a croft: the bakehouse for bakers, the straw dummy for fighters, else work.js; people queueing in
  // front of a few (queue.js)
  // what a titled villager sells while they keep the trade the title goes with (owner 2026-12-02: the Potato Merchant)
  // trade levels (owner 2026-12-02, levels.js): the villager's level, and the trade whose pieces they show (an apprentice
  // wears the pieces of the trade they wait for)
  const levelOf = (id) => Math.max(0, Math.min(10, Number(state.names?.[id]?.level) || 0));
  const ladderOf = (id, job) => (job === 'apprentice' && state.names?.[id]?.wants) || job;
  setCastLevels((id, job) => { const level = levelOf(id); return level ? { job: ladderOf(id, job), level } : null; });
  const goodsOf = (id) => { const n = state.names?.[id]; return n?.title && n.titleJob === n.job && /potato/i.test(n.title) ? 'potatoes' : null; };
  const workScene = (o) => {
    const ws = workSceneOnly(o), q = sceneOf(o.job, o.variant).queue;
    if (!q) return ws;
    const queue = buildQueue(q, { M, seed: state.seed, id: o.id, stay: !!sceneOf(o.job, o.variant).stay });
    ws.group.add(queue.group);
    ws.group.updateMatrixWorld(true);
    ws.focus = ws.group.localToWorld(queue.mid.clone());
    const update = ws.update;
    ws.update = (t, ...a) => { update(t, ...a); queue.update(t); };
    return ws;
  };
  const workSceneOnly = ({ job, variant, anchor, ax, az, away, id, face, t0 = 0, t1 = t0 + 3, floorAt = null, onField = false, level = levelOf(id), shop = false }) => {
    // the Dungeon (owner 2026-11-04): the other named prisoners in the cells, the latest to ask first
    if (dungeonScene(variant)) {
      const cellmates = Object.entries(state.names || {}).filter(([k, n]) => n.job === 'prisoner' && Number(k) !== id)
        .sort((a, b) => (b[1].requestDay ?? 0) - (a[1].requestDay ?? 0)).map(([, n]) => ({ name: n.name }));
      return buildDungeon({ variant, anchor, away, M, seed: state.seed, id, heightAt: floorAt || ((x, z) => heightAt(w, x, z)), cellmates, t0, t1, level });
    }
    // the Mine's gallery (owner 2026-11-10): the other named miners at the cart and the walls, the latest to ask first
    if (mineScene(variant)) {
      const mates = Object.entries(state.names || {}).filter(([k, n]) => (state.villagers[k]?.job ?? n.job) === 'miner' && Number(k) !== id && Number(k) < state.villagers.length)
        .sort((a, b) => (b[1].requestDay ?? 0) - (a[1].requestDay ?? 0)).map(([, n]) => ({ name: n.name }));
      return buildMine({ anchor, away, M, seed: state.seed, id, heightAt: floorAt || ((x, z) => heightAt(w, x, z)), mates, t0, t1 });
    }
    if (courtScene(job, variant)) return buildCourtJob({ variant, M, seed: state.seed, id });
    // inside a building (the Bakery) the room stands on its floor
    if (indoorScene(job, variant)) {
      const build = { chimneysweep: buildSweepRoom, scholar: buildLectureRoom, librarian: buildLibraryRoom, judge: buildLibraryRoom }[job] || buildBakehouse;
      return build({ job, variant, anchor, away, t0, M, seed: state.seed, id, heightAt: floorAt || ((x, z) => heightAt(w, x, z)), rig, color: JOBS.scholar.color, level });
    }
    const make = variant === 'dummy' ? buildDummyDrill : buildWorkScene;
    // scenes by the house (the beggar against its back wall): `home` metres out from the wall, facing the croft
    const { home, homeTurn = 0 } = sceneOf(job, variant);
    if (home !== undefined) {
      const at = anchor.clone().addScaledVector(new THREE.Vector3(ax, 0, az), home - 4.2);
      at.y = yFn(at.x, at.z);
      return make({ job, variant, anchor: at, face: Math.atan2(ax, az) + homeTurn, M, seed: state.seed, id, goods: goodsOf(id), level, ladder: ladderOf(id, job), toCam: new THREE.Vector3(ax, 0, az), shop });
    }
    // turned 1.1 rad from the camera side (a profile view of the work), or as the scene asks
    return make({ job, variant, anchor, face: face !== undefined && face !== null ? face + (sceneOf(job, variant).faceBy ?? 0) : Math.atan2(ax, az) + (sceneOf(job, variant).turn ?? 1.1), M, seed: state.seed, id, t0, onField, goods: goodsOf(id), level, ladder: ladderOf(id, job), toCam: new THREE.Vector3(ax, 0, az), shop });
  };
  if (plan) for (const tg of plan.targets) {
    if (tg.kind === 'villager' && tg.pov === 'stroll') {
      // a walk down the street near home, through their eyes (owner 2026-10-29)
      const st = buildStroll({ w, M, hero: { id: tg.id, name: tg.label.title, job: tg.sceneJob }, home: houses.shapes.get(state.villagers[tg.id].house), heightAt: (x, z) => heightAt(w, x, z) });
      st.setWindow(tg.t0, tg.t1);
      scene.add(st.group);
      stories.push({ st, tg });
      povFor(tg, st.rig, st.look);
      tg.pos.copy(st.focus);
    } else if (tg.kind === 'villager' && barScene(tg.variant) && buildings.items.tavern) {
      // the innkeeper or brewer behind the bar of the tavern (owner 2026-10-23), a visitor at the counter
      // or the bard playing in the corner by the fireplace
      const bar = tg.variant === 'inn' ? buildTavernInterior({ item: buildings.items.tavern, M, seed: state.seed, minstrel: { name: tg.label.title } })
        : buildTavernInterior({ item: buildings.items.tavern, M, seed: state.seed, keepers: [{ name: tg.label.title, job: tg.sceneJob }], bar: true, guest: tg.guest || null });
      interiors.push({ ws: bar, tg });
      tg.cam = bar.cam;
      tg.pos.copy(bar.focus);
      tg.labelPos.copy(bar.labelPos);
      if (tg.guest) tg.labelPos2 = bar.labelPos2;
    } else if (tg.kind === 'villager' && AWAY_VARIANTS.has(tg.variant)) {
      // away from the croft, with the big name label: a guard on the castle walls, sparring in the courtyard
      // or on the night watch; a fisherman out in a boat
      const hero = { id: tg.id, name: tg.label.title, job: tg.sceneJob, level: levelOf(tg.id), ladder: ladderOf(tg.id, tg.sceneJob) };
      const st = awayScene(tg.variant, hero, houses.shapes.get(state.villagers[tg.id].house), tg.guest, tg.levelUp ? 0.17 : 0);
      if (!st) { tg.missing = true; continue; }
      // a guest the scene has no place for gets no name tag (only the river scenes take one)
      if (tg.guest) { if (st.labelPos2) tg.labelPos2 = st.labelPos2; else tg.label2 = null; }
      st.setWindow?.(tg.t0, tg.t1);
      scene.add(st.group);
      tg.cam = st.cam;
      tg.labelPos = st.labelPos;
      tg.pos.copy(st.focus);
      if (st.work) tg.work = st.work;
      stories.push({ st, tg });
    } else if (tg.kind === 'villager') {
      const v = state.villagers[tg.id];
      const { anchor, ax, az, floorAt, face, cam, as, onField, shop } = workPlace(tg.sceneJob || v.job, houses.shapes.get(v.house), tg.variant, tg.id);
      tg.away = Math.atan2(az, ax);
      const ws = workScene({ job: tg.sceneJob || v.job, variant: as ?? tg.variant, anchor, ax, az, away: tg.away, id: tg.id, face, t0: tg.t0, t1: tg.t1, floorAt, onField, shop });
      scene.add(ws.group);
      if (ws.room) { scene.add(ws.room); interiors.push({ ws, tg }); tg.cam = (u) => ws.cam(u, !!tg.guest); } else { ws.shot = tg; ws.at = anchor.clone(); works.push(ws); }
      if (cam) tg.cam = cam; // a place with its own camera (down an alley)
      tg.work = ws;
      tg.pos.copy(ws.focus);
      // where the villager stands (timeline.js keepActor: in the frame, never in the camera's face)
      if (ws.rig?.root && !ws.room) { ws.rig.root.updateWorldMatrix(true, false); tg.actor = ws.rig.root.getWorldPosition(new THREE.Vector3()); tg.act = !!ws.cfg?.act; }
      tg.labelPos.copy(ws.labelPos);
      if (ws.liveLabel) tg.labelPos = ws.labelPos; // the Dungeon's guard walks: his label goes with him
      if (ws.labels?.length) { tg.labels = ws.labels; tg.keepLabel = true; } // the named prisoners in the other cells
      // at work, through their eyes: between the work and the hands, so both are in the view
      if (tg.pov === 'work') povFor(tg, ws.rig, (eye, fwd, out) => ws.workPoint(out).lerp(ws.rig.r.hand.getWorldPosition(povEye).lerp(ws.rig.l.hand.getWorldPosition(povHand), 0.5), 0.5));
      if (ws.radius) tg.radius = ws.radius;
      if (ws.arc) { tg.arc = ws.arc; tg.camStyle = null; }
      if (ws.levelRadius) tg.radius = Math.max(tg.radius, ws.levelRadius); // a shop front's pieces (levels.js)
      if (tg.guest && tg.pair === 'mate') {
        // two of one trade at the same work (owner 2026-12-29, group.js)
        const job = tg.sceneJob || v.job, others = Object.values(buildings.items).filter((it) => it.lot?.hw > 0 && !it.lot.plaza);
        const free = (x, z) => heightAt(w, x, z) > WATER_LEVEL + 0.3 && !inHouse(new THREE.Vector3(x, yFn(x, z), z), null, 0.5) && !others.some((it) => pointInObb(grow(it.lot, 0.2), x, z));
        const mate = buildMate({ host: ws, person: tg.guest, sceneJob: job, M, away: tg.away, yFn: floorAt || yFn, free, t0: tg.t0, t1: tg.t1,
          make: (at) => workScene({ job, variant: as ?? tg.variant, anchor: at, ax, az, away: tg.away, id: tg.guest.id, face, t0: tg.t0, t1: tg.t1, floorAt, onField }) });
        scene.add(mate.group);
        stories.push({ st: mate, tg });
        Object.assign(tg, { labelPos2: mate.labelPos2, work: mate.work, radius: mate.radius, arc: mate.arc, camStyle: null, actor: null });
        tg.pos.copy(mate.focus);
      } else if (tg.guest) {
        // a second named villager walks in: frame them both, a little wider
        const visit = buildVisit({ host: ws, hostJob: tg.sceneJob || v.job, guest: tg.guest, pair: tg.pair, away: tg.away, M, yFn: ws.floorAt || floorAt || yFn, t0: tg.t0, t1: tg.t1 });
        scene.add(visit.group);
        stories.push({ st: visit, tg });
        tg.labelPos2 = visit.labelPos2;
        if (visit.work) tg.work = visit.work;
        tg.pos.lerp(visit.stand.clone().setY(visit.stand.y + 1.1), 0.4);
        tg.radius = visitRadius(ws, visit);
      }
      // further back for two: not into the house next door (21 December made again, 2026-12-29)
      if (tg.guest && !tg.cam) { const view = clearView(tg, (p) => inHouse(p, null, 0.3)); Object.assign(tg, view, view.arc === tg.arc ? {} : { camStyle: null }); }
    } else if (tg.kind === 'group') {
      const st = buildGroup({ people: tg.people, M, yFn: floorOf, place: groupPlace({ w, market: !!buildings.items.market }) });
      st.setWindow(tg.t0, tg.t1);
      scene.add(st.group);
      Object.assign(tg, { labels: st.labels, room: st.room, cam: st.cam });
      tg.pos.copy(st.focus);
      stories.push({ st, tg });
    } else if (tg.kind === 'caravan') {
      caravan = buildCaravan({ w, named: diff.named.map((n) => ({ name: n.name, job: n.job })), M, seed: state.seed, yFn });
      if (!caravan) { tg.missing = true; continue; }
      scene.add(caravan.group);
      tg.labels = caravan.labels;
      tg.track = (t) => caravan.headAt(t, tg.t0);
      tg.banner = `The caravan: ${caravan.count} newcomer${caravan.count === 1 ? '' : 's'}`;
      tg.caravan = caravan;
    } else if (tg.kind === 'tavern') {
      tavern = buildTavernInterior({ item: buildings.items.tavern, M, seed: state.seed, patrons: tg.patrons, keepers: tg.keepers, musician: tg.musician, act: tg.act });
      tavern.tg = tg; tg.work = tavern.work;
      tg.labels = tavern.labels;
      tg.cam = tavern.cam;
      tg.banner = { wrestle: 'Who is stronger?', keg: 'The new keg!', dance: 'Dance night at the tavern', tale: 'The one that got away' }[tg.act] || 'The Tavern';
    } else if (tg.kind === 'church') {
      church = buildChurchInterior({ item: buildings.items[tg.id], kind: tg.id, M, seed: state.seed, clergy: tg.clergy, worshippers: tg.worshippers, act: tg.act });
      church.tg = tg; tg.work = church.work;
      tg.labels = church.labels;
      tg.cam = church.cam;
      tg.banner = { snore: 'Asleep in the front pew', candles: 'A light for everyone', dove: 'A dove in the church', choir: 'One sings a little longer' }[tg.act] || (tg.id === 'cathedral' ? 'The Cathedral' : 'The Chapel');
    } else if (tg.kind === 'event') {
      // the event in two parts (split.js): one scene, built with its first shot, that both its shots film
      const second = tg.part === 'a' ? plan.targets.find((x) => x.part === 'b') : null;
      const st = tg.part === 'b' ? tg.scene : buildStory({ story: tg.story, w, state, M, buildings, houses, animated, nature, yFn, seed: state.seed, water });
      if (!st) { tg.missing = true; continue; } // (a shot with nothing to show and its lines leave the longer Short together)
      if (tg.part !== 'b') {
        scene.add(st.group);
        if (second) st.clock = sceneClock(tg, second);
        st.setWindow?.(st.clock?.t0 ?? tg.t0, st.clock?.t1 ?? tg.t1);
        if (second) second.scene = st;
      }
      const whole = (f) => (f && tg.part ? (u) => f(partU(tg, u)) : f);
      tg.labels = (tg.part === 'a' && st.firstLabels) || st.labels;
      tg.cam = tg.part ? whole((u) => st.cam(u)) : st.cam;
      tg.banner = tg.part === 'a' ? '' : st.banner; // (the title tells how it ends: on the second part only)
      if (st.reveal && tg.part !== 'a') tg.tagFrom = shotU(tg, st.reveal);
      tg.call = st.call; // (the large gold caption of the timed events: overlay.js)
      // a banner that changes in the shot (the pie contest's winner, owner 2026-12-14)
      if (st.liveBanner && tg.part !== 'a') Object.defineProperty(tg, 'banner', { get: () => st.banner, configurable: true });
      if (st.phase !== undefined) tg.phase = st.phase;
      else if (tg.part === 'b') tg.phase = 0; // the same moment as the first part: its daylight, not the evening that begins at 16 s
      if (st.interior) tg.interior = true; // inside a building (the hen in the tavern): its own lamps, no ground clamp
      if (st.fog) tg.fog = st.fog; // a thicker fog for this shot
      if (st.deep) tg.deep = st.deep; // the moonlit dark of midnight (the smugglers' harbour), not dusk
      if (st.work) tg.work = tg.part ? partWork(st, tg) : st.work; // arrows hitting the targets
      if (st.focus) tg.pos.copy(st.focus);
      // a small line at the bottom; "Subscribe to join..." only once, on the video's last story shot (owner 2026-11-07: not on
      // every shot)
      const lastEvent = Math.max(...plan.targets.filter((x) => x.kind === 'event').map((x) => x.t0));
      // (in a longer Short tomorrow is promised at the close, longScript.js PROMISE)
      if (st.footer && !(plan.own && /^Subscribe to see what happens/.test(st.footer)) && tg.part !== 'a' && (!/^Subscribe to join/.test(st.footer) || tg.t0 === lastEvent)) { tg.footer = st.footer; tg.quote = st.quote; }
      // the big name label over one person (a villager's day, dayinlife.js), from a part of the shot on
      if (st.label) Object.assign(tg, { label: st.label, labelPos: st.labelPos, labelFrom: st.labelFrom });
      if (st.phaseAt) tg.phaseAt = whole(st.phaseAt); // the light changing through the shot
      if (st.eclipseAt) tg.eclipseAt = whole(st.eclipseAt); // the moon over the sun through the shot (eclipse.js)
      if (st.low) tg.low = true; // filmed from eye level and below, like the villagers at work
      if (st.interiorAt) tg.interiorAt = whole(st.interiorAt); // from inside a building to outside
      stories.push({ st, tg });
    } else if (tg.kind === 'ambient') {
      const st = ambientScene(tg.id, tg.hero);
      if (!st) { tg.missing = true; continue; }
      scene.add(st.group);
      tg.labels = st.labels;
      tg.cam = st.cam;
      tg.banner = st.banner;
      tg.pos.copy(st.focus);
      if (st.work) tg.work = st.work;
      stories.push({ st, tg });
    }
  }
  // builders at each building going up (owner 2026-10-24). The vertical frame is narrow, so they stand in a loose group on
  // the line from the camera (halfway through its move round the building, timeline.js) to the building, low in the frame;
  // never inside a building (they step back out of it toward the camera), over water, in a house or on another lot. Seen
  // only during the building's shot
  const crews = [];
  const SPOTS = [[-0.9, 0], [0.8, 0.1], [0.05, -0.08], [-0.4, 0.17], [1.3, 0.06]]; // across the view (x D/8) and deeper (x D/10), at least 1.7 m and 1.3 m
  if (plan) for (const tg of plan.targets) {
    const item = tg.kind === 'building' && tg.builders?.length && buildings.items[tg.id], lot = item?.lot;
    if (!lot || !(lot.hw > 0) || lot.onWater) continue;
    const others = Object.values(buildings.items).filter((it) => it !== item && it.lot?.hw > 0 && it !== buildings.items[lot.onPlaza]);
    const r = tg.radius, a = tg.front + 0.2, f = tg.pos;
    const cam = new THREE.Vector3(f.x + Math.cos(a) * r, 0, f.z + Math.sin(a) * r);
    const dir = new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a)), side = new THREE.Vector3(-dir.z, 0, dir.x);
    // the ground 16 degrees below the middle of the frame for a small building, 11 for the others (their name tags stay
    // above the captions)
    const H = f.y + r * 0.5 - floorOf(f.x, f.z), D = H / Math.tan(Math.atan((r * 0.5 + 2) / r) + (tg.low ? 0.17 : r < 20 ? 0.28 : 0.19));
    const wide = Math.max(D / 8, 1.7), deep = Math.max(D / 10, 1.3);
    const labels = [];
    tg.builders.forEach((b, i) => {
      const [across, deeper] = SPOTS[i % SPOTS.length];
      const spot = cam.clone().addScaledVector(dir, D + deep * 10 * deeper).addScaledVector(side, wide * across);
      // squares (the wards, the market) are open paving: builders may stand on them
      for (let k = 0; k < 60 && !lot.plaza && pointInObb(grow(lot, 1.2), spot.x, spot.z); k++) spot.addScaledVector(dir, -0.5);
      if (heightAt(w, spot.x, spot.z) < WATER_LEVEL + 0.3 || inHouse(spot, null, 0.8) || others.some((it) => pointInObb(grow(it.lot, 0.3), spot.x, spot.z))) return;
      spot.y = floorOf(spot.x, spot.z);
      const [job, variant] = b.role.split(':');
      // side on to the camera, half of them each way (the one with the plan looks toward the building)
      const turn = (sceneOf(job, variant).turn ?? 1.1) * (i % 2 ? -1 : 1);
      const ws = buildWorkScene({ job, variant, anchor: spot, face: Math.atan2(-dir.x, -dir.z) + turn, M, seed: state.seed, id: b.id, color: JOBS[b.job]?.color, t0: tg.t0 });
      ws.group.visible = false;
      scene.add(ws.group);
      crews.push({ ws, tg });
      labels.push({ pos: spot.clone().setY(spot.y + 2.1), title: b.name, sub: b.sub });
    });
    if (labels.length) tg.labels = labels;
  }
  // test renders (--gallery): every work scene and visit asked for, one at a time, in the croft behind the
  // first named villager's house (kept clear like in the video)
  if (data.gallery) {
    const sh = houses.shapes.get(state.villagers[Number(Object.keys(state.names || {})[0] ?? 0)].house);
    const ax = -Math.sin(sh.rot) * sh.side, az = Math.cos(sh.rot) * sh.side;
    const anchor = new THREE.Vector3(sh.x + ax * (sh.D / 2 + 4.2), 0, sh.z + az * (sh.D / 2 + 4.2));
    anchor.y = yFn(anchor.x, anchor.z);
    const away = Math.atan2(az, ax);
    ctx0.galleryAway = away;
    ctx0.gallery = data.gallery.map((g, i) => {
      if (AWAY_VARIANTS.has(g.variant) || g.job === 'ambient') { // scenes with their own camera, played over 3 s
        const st = g.job === 'ambient' ? ambientScene(g.variant, { id: 9100 + i, name: 'Test', job: 'peasant' }) : awayScene(g.variant, { id: 9100 + i, name: 'Test', job: g.job, level: g.level ?? 0 }, sh, g.guest ? { job: g.guest } : null);
        st.setWindow?.(0, 3);
        scene.add(st.group);
        return { ws: { group: st.group, update: (t) => st.update(t, 0, 3) }, st, focus: st.focus };
      }
      if (barScene(g.variant) && buildings.items.tavern) {
        const bar = g.variant === 'inn' ? buildTavernInterior({ item: buildings.items.tavern, M, seed: state.seed, minstrel: { name: 'Test' } })
          : buildTavernInterior({ item: buildings.items.tavern, M, seed: state.seed, keepers: [{ name: 'Test', job: g.job }], bar: true, guest: g.guest ? { name: 'Guest', job: g.guest } : null });
        return { ws: { group: bar.group, room: bar.group, update: bar.update, cam: bar.cam }, focus: bar.focus };
      }
      const at = workPlace(g.job, sh, g.variant, i, true), gAway = Math.atan2(at.az, at.ax);
      const ws = workScene({ job: g.job, variant: at.as ?? g.variant, anchor: at.anchor, ax: at.ax, az: at.az, away: gAway, id: 9100 + i, face: at.face, floorAt: at.floorAt, onField: at.onField, level: g.level ?? 0, shop: at.shop });
      scene.add(ws.group);
      if (ws.room) scene.add(ws.room);
      const visit = g.guest ? buildVisit({ host: ws, hostJob: g.job, guest: { job: g.guest }, pair: g.pair, away: gAway, M, yFn: ws.floorAt || at.floorAt || yFn, t0: 0, t1: 3 }) : null;
      if (visit) scene.add(visit.group);
      return { ws, visit, away: gAway, variant: g.variant, cam: at.cam, focus: visit ? ws.focus.clone().lerp(visit.stand.clone().setY(visit.stand.y + 1.1), 0.4) : ws.focus };
    });
  }
  const env = buildEnvironment(renderer, scene, camera, { viewer, weather: diff.weather, seed: state.seed, width: width * renderer.getPixelRatio(), height: height * renderer.getPixelRatio(), quality: data.quality || (viewer ? 'high' : 'medium') });
  const overlay = viewer ? null : createOverlay(document.getElementById('stage'), data);

  // owner 2026-10-29: two villagers of a job with one workplace (two blacksmiths at the forge) get the same spot there
  // (PLACES): each is only seen in their own shot, never one inside the other
  for (const a of works) for (const b of works) if (a !== b && a.shot && b.shot && a.at.distanceTo(b.at) < 1.5) a.ownShotOnly = true;
  // a longer Short has up to eight scenes (owner 2026-12-29): each is there in its own shot only, or the hunter stood behind the falconer and two
  // bakers one inside the other in the same bakehouse
  if (diff.long) for (const a of works) if (a.shot) a.ownShotOnly = true;
  const ctx = { ...ctx0, renderer, scene, camera, env, plan, castle, houses, animated, buildings, nature, life, water, M, overlay, data, w, works, interiors, caravan, tavern, church, stories, crews, povs };
  ctx.stats = {
    setupMs: Math.round(performance.now() - t0), houses: state.houses.length, animated: animated.size, trees: nature.count,
    walkers: life.walkers, guards: life.guards, targets: plan?.targets.map((t) => `${t.kind}:${t.id ?? ''}`), clock: plan?.clock,
    // what each shot shows, for the sound effects track
    cues: plan?.targets.map((t, i) => ({
      ...cueOf(t), pan: i % 2 ? 0.25 : -0.25,
      hasChapel: state.buildings.some((b) => (b.id === 'chapel' || b.id === 'cathedral') && b.status === 'done'),
      strikes: t.work ? t.work.strikeTimes(t.t0, t.t1) : [], strikeSound: t.work?.sound ?? null, hits: t.work?.hits ? t.work.hits(t.t0, t.t1) : null,
    })) ?? [],
  };
  window.__ctx = ctx;
  if (viewer) startViewer(ctx);
  return ctx.stats;
}

// the timed sounds of an event in two parts (split.js): each part has those it shows
const partWork = (st, tg) => {
  const { clock, work } = st, of = (f) => partTimes(tg, clock, f?.(clock.t0, clock.t1) || []);
  return { ...work, strikeTimes: () => of(work.strikeTimes), ...(work.hits ? { hits: () => of(work.hits) } : {}) };
};

// interiors film with a wider lens (bakery.js); the usual lens everywhere else
function setFov(camera, fov) {
  camera.userData.fov0 ??= camera.fov;
  const f = fov || camera.userData.fov0;
  if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); }
}

// the two of them fill the picture whatever the distance they stand at (7.8 m always, until 2026-12-24: small figures, and at the
// University a column of the arcade went by in front)
const visitRadius = (ws, visit) => Math.min(7.8, Math.max(6.2, (0.63 * Math.hypot(visit.stand.x - ws.group.position.x, visit.stand.z - ws.group.position.z) + 0.5) / 0.216, (ws.radius ?? 0) > 7 ? 7.4 : 0));

const povEye = new THREE.Vector3(), povHand = new THREE.Vector3();

/** A soft warm light from beside the camera on whoever works before it: on a grey day faces and hands were dark (2026-12-25). `k` 0..1. */
function workFill(ctx, k) {
  const l = ctx.workLight ??= (() => { const x = new THREE.PointLight('#fff0dc', 0, 18, 1); ctx.scene.add(x); return x; })(), c = ctx.camera;
  l.intensity = 9 * k;
  if (k > 0) l.position.set(1.4, 1.3, 0.2).applyQuaternion(c.quaternion).add(c.position);
}
function applyFrame(ctx, t) {
  setStrideClock(t); // the walkers' breathing and turning (work.js stride)
  const { plan, camera, env, castle, animated, buildings, life, water, M, houses, nature, overlay, renderer } = ctx;
  for (const ws of ctx.works || []) {
    // exactly its own shot: no margin, or the two overlap at the cut from one to the other
    if (ws.ownShotOnly) ws.group.visible = t >= ws.shot.t0 && t < ws.shot.t1;
    ws.update(t);
  }
  for (const { ws, tg } of ctx.crews || []) {
    ws.group.visible = t >= tg.t0 - 0.1 && t <= tg.t1 + 0.1;
    if (ws.group.visible) ws.update(t);
  }
  const ct = ctx.caravan && plan.targets.find((x) => x.kind === 'caravan');
  if (ct) ctx.caravan.update(t, ct.t0, ct.t1);
  // (one newcomer walked hidden behind a passer-by, day 73: with few of them nobody else is on that stretch of road)
  const gt = plan.targets.find((x) => x.kind === 'group' && t >= x.t0 - 0.1 && t <= x.t1 + 0.1);
  if (gt) life.clearRound(gt.pos, 16); // (the group stands in the square: nobody walks through it)
  else life.clearRound(ct && ct.count <= 3 && t >= ct.t0 - 0.1 && t <= ct.t1 + 0.1 ? ctx.caravan.headAt((ct.t0 + ct.t1) / 2, ct.t0).pos : null, 13);
  let quiet = false; // a guard scene on the castle walls is on: no other guards walking through it
  let empty = false; // the night of the raid: nobody in the streets but its own people
  for (const { st, tg } of ctx.stories || []) {
    // (an event in two parts plays on its own clock: updated once a frame, with its first shot; split.js)
    const c = st.clock;
    if (!c) st.update(t, tg.t0, tg.t1);
    else if (tg.part === 'a') st.update(c.at(t), c.t0, c.t1);
    if (st.quietCastle && t >= tg.t0 - 0.1 && t <= tg.t1 + 0.1) quiet = true;
    if (st.quietTown && t >= tg.t0 - 0.1 && t <= tg.t1 + 0.1) empty = true;
    if (st.bannerAt && tg.part !== 'a') tg.banner = c ? st.bannerAt(c.at(t), c.t0, c.t1) : st.bannerAt(t, tg.t0, tg.t1); // a title that changes (the New Year countdown)
  }
  const ev = evaluate(plan, t);
  const indoor = ev.active?.interiorAt ? ev.active.interiorAt(ev.activeU) : ev.active?.kind === 'tavern' || ev.active?.kind === 'church' || ev.active?.interior ? 1 : 0;
  const inside = indoor > 0;
  if (ctx.tavern) ctx.tavern.update(t, ev.active?.kind === 'tavern', ctx.tavern.tg.t0, ctx.tavern.tg.t1);
  if (ctx.church) ctx.church.update(t, ev.active?.kind === 'church', ctx.church.tg.t0, ctx.church.tg.t1);
  for (const { ws, tg } of ctx.interiors || []) {
    ws.update(t, ev.active === tg, tg.t0, tg.t1);
    if (ctx.data.diff.long) for (const g of [ws.group, ws.room]) if (g) g.visible = ev.active === tg;
  }
  // flights between shots can dip into a hill: keep the camera a few metres above the ground (less in the
  // villager shots, which film people from eye level and below)
  const low = !ev.flying && (ev.active?.kind === 'villager' || !!ev.active?.low);
  const ground = heightAt(ctx.w, ev.camera.pos.x, ev.camera.pos.z) + (low ? 0.6 : 3);
  if (!inside && ev.camera.pos.y < ground) ev.camera.pos.y = ground;
  setFov(camera, ev.camera.fov);
  camera.position.copy(ev.camera.pos);
  if (ev.camera.up) camera.up.copy(ev.camera.up); else camera.up.set(0, 1, 0); // a shot that looks straight down turns its own way
  camera.lookAt(ev.camera.look);
  // through a villager's eyes the camera is a few centimetres from the hands and the tool: a near plane to match, and the
  // head it sits in taken away (pov.js)
  const pov = !ev.flying && ev.active?.povRig ? ev.active : null;
  for (const tg of ctx.povs || []) tg.povRig.hide(tg === pov && camera.position.distanceTo(tg.povRig.eye(povEye)) < 0.45);
  const near = pov ? 0.05 : ev.camera.near || 1; // a shot's own near plane (close to a face or into a head, dayinlife.js)
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  const eclipse = ev.active?.eclipseAt && ev.section === 'update' ? ev.active.eclipseAt(ev.activeU) : 0;
  const night = env.set(ev.phase, ev.camera.look, ev.shadowRadius, t, indoor, ev.flying ? 0 : ev.active?.fog || 0, eclipse, ev.flying ? 0 : ev.active?.deep || 0);
  // (a scene's own light, by day in place of the sun: in the evening it burnt a hat and the washing white)
  for (const { st } of ctx.stories || []) if (st.fill) st.fill.intensity = (st.fill.userData.full ??= st.fill.intensity) * (1 - 0.8 * night);
  workFill(ctx, ev.active?.kind === 'villager' && ev.section === 'update' && !inside && !pov && !ev.active.cam ? THREE.MathUtils.clamp((t - ev.active.t0) / 0.5, 0, 1) * THREE.MathUtils.clamp((ev.active.t1 - t) / 0.3, 0, 1) * (1 - 0.55 * night) : 0);
  // (a longer Short's quiet shot is at dusk: near the camera the glow burnt the white sheep and the straw, 29 December)
  if (plan.own && ['villager', 'ambient'].includes(ev.active?.kind)) env.bloom.strength *= 0.3;
  M.setNight(night);
  castle.update(t, { bridgeOpen: ev.bridge });
  for (const [id, a] of animated) a.set(ev.progress.has('h' + id) ? ev.progress.get('h' + id) : 1);
  for (const [k, p] of ev.progress) if (k[0] === 'b') {
    const id = k.slice(1);
    const it = buildings.items[id];
    const bd = ctx.data.state.buildings.find((b) => b.id === id);
    if (!it || !bd) continue;
    const target = bd.status === 'done' ? 1 : Math.max(0.08, 1 - (ctx.data.state.pendingConstruction.find((x) => x.building === id)?.daysLeft ?? 0) / (bd.daysTotal || 1));
    const start = bd.status === 'done' ? (bd.daysTotal ? Math.max(0, target - 0.25) : 1) : 0;
    it.setProgress(start + (target - start) * p);
  }
  water.userData.uniforms.time.value = t;
  life.update(t, { night, camera, inside, wind: [1, 0.35], viewportH: renderer.domElement.height });
  life.hideGuards(quiet || empty || !!ctx.galleryQuiet);
  life.hideWalkers(empty);
  // from high up every house in full detail (owner 2026-12-16: in the wide shot whole blocks turned from plain boxes to
  // houses as the camera moved; about 1 s more a frame)
  houses.updateLod(camera, ev.flying || ev.section === 'wide' || ev.section === 'cta' ? Infinity : undefined);
  nature.updateLod(camera);
  env.composer.render();
  overlay?.update(t, ev, camera);
  return ev;
}

/** Debug/thumbnail: render time t from an arbitrary camera pose. */
async function shot(pos, look, t = 10, phase, interior = 0, fov) {
  const ctx = window.__ctx;
  const ev = applyFrame(ctx, t);
  setFov(ctx.camera, fov);
  ctx.camera.position.set(...pos);
  ctx.camera.lookAt(...look);
  ctx.camera.updateMatrixWorld();
  const night = ctx.env.set(phase ?? ev.phase, new (ctx.camera.position.constructor)(...look), interior ? 12 : 160, t, interior);
  ctx.M.setNight(night);
  workFill(ctx, ctx.galleryFill ? 1 - 0.55 * night : 0);
  ctx.houses.updateLod(ctx.camera);
  ctx.nature.updateLod(ctx.camera);
  ctx.env.composer.render();
  document.getElementById('ov') && (document.getElementById('ov').style.display = 'none');
  return true;
}

/** Test renders: gallery scene i at time t, seen from `angle` around it (the croft shots' side). */
async function galleryShot(i, t, turn = 0.25) {
  const ctx = window.__ctx;
  const angle = (ctx.gallery[i].away ?? ctx.galleryAway) + turn;
  // only the scene asked for: hide the video's own work scenes (the first one is in this same croft)
  for (const ws of [...ctx.works, ...ctx.interiors.map((x) => x.ws)]) { ws.group.visible = false; if (ws.room) ws.room.visible = false; }
  ctx.gallery.forEach((g, k) => { g.ws.group.visible = k === i; if (g.ws.room) g.ws.room.visible = k === i; if (g.visit) g.visit.group.visible = k === i; });
  const g = ctx.gallery[i];
  ctx.galleryQuiet = false;
  applyFrame(ctx, 10);
  for (const { st } of ctx.stories) st.group.visible = false;
  g.ws.update(t, !!g.ws.room);
  g.visit?.update(t);
  if (g.visit) g.visit.group.visible = true;
  if (g.st) {
    g.st.group.visible = true;
    ctx.galleryQuiet = !!g.st.quietCastle; // shot() below applies the frame again
    const c = g.st.cam(Math.min(1, t / 3));
    return shot(c.pos.toArray(), c.look.toArray(), 10, g.st.phase);
  }
  if (g.cam) { const c = g.cam(Math.min(1, t / 3)); return shot(c.pos.toArray(), c.look.toArray(), 10); }
  if (g.ws.room) { // inside the bakehouse or the tavern: its own camera and lights (the gallery shot lasts 3 s)
    const c = g.ws.cam(Math.min(1, t / 3), !!g.visit);
    return shot(c.pos.toArray(), c.look.toArray(), 10, undefined, 1, c.fov);
  }
  // as the video films it (timeline.js orbitPose): the same distance, the same slow turn over the shot's 3 s
  const R = g.visit ? visitRadius(g.ws, g.visit) : Math.max(g.ws.radius ?? 6.1, g.ws.levelRadius ?? 0), root = g.ws.rig?.root;
  const c = orbitPose({ kind: 'villager', away: angle - turn, variant: g.variant, pos: g.focus.clone(), radius: R, arc: g.ws.arc, act: !!g.ws.cfg?.act, actor: root ? root.getWorldPosition(new THREE.Vector3()) : null }, Math.min(1, t / 3));
  ctx.galleryFill = true;
  try { return await shot(c.pos.toArray(), c.look.toArray(), 10); } finally { ctx.galleryFill = false; }
}

async function frame(f) {
  const ctx = window.__ctx;
  if (ctx.frame) return ctx.frame(f); // (howto/index.js)
  const ev = applyFrame(ctx, f / FPS);
  return { section: ev.section };
}

function startViewer(ctx) {
  const { renderer, camera, env, M, life, water, castle, houses, nature } = ctx;
  const controls = new OrbitControls(camera, renderer.domElement);
  camera.position.set(190, 120, 190);
  controls.target.set(60, 8, 0);
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 15;
  controls.maxDistance = 2600;
  controls.enableDamping = true;
  window.__controls = controls; // for debugging views from the console
  const slider = document.getElementById('time');
  const start = performance.now();
  const loop = () => {
    const t = (performance.now() - start) / 1000;
    controls.update();
    const phase = slider ? Number(slider.value) / 100 : 0.3;
    const dist = camera.position.distanceTo(controls.target);
    const night = env.set(phase, controls.target, Math.min(700, Math.max(90, dist * 0.9)), t);
    M.setNight(night);
    castle.update(t, { bridgeOpen: 1 });
    water.userData.uniforms.time.value = t;
    life.update(t, { night, camera, wind: [1, 0.35], viewportH: renderer.domElement.height });
    houses.updateLod(camera);
    nature.updateLod(camera);
    const t1 = performance.now();
    renderer.info.autoReset = false;
    renderer.info.reset();
    env.composer.render();
    const info = renderer.info.render;
    window.__info = { calls: info.calls, triangles: info.triangles, frameMs: Math.round(performance.now() - t1), frames: (window.__info?.frames || 0) + 1 };
    requestAnimationFrame(loop);
  };
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    env.composer.setSize(window.innerWidth * renderer.getPixelRatio(), window.innerHeight * renderer.getPixelRatio());
  });
  loop();
}

/**
 * The video's thumbnail (owner 2026-10-26): the castle and the town behind, a villager close in the foreground cut off at the
 * waist (about 40% of the picture), waving, with the name tag above the head blurred so nobody can read it ("is it me?"),
 * and a short title on top. opts: { job, title, sub, phase }.
 */
async function thumb({ job = 'guard', title = 'IS THIS YOU?', sub = '', phase = 0.45 } = {}) {
  const ctx = window.__ctx;
  const { camera, scene, M, castle, buildings } = ctx;
  applyFrame(ctx, 10);
  for (const { st } of ctx.stories) st.group.visible = false;
  for (const ws of [...ctx.works, ...ctx.interiors.map((x) => x.ws)]) { ws.group.visible = false; if (ws.room) ws.room.visible = false; }
  // from the market square (or the well) back toward the castle, a little above the roofs
  const from = (buildings.items.market || buildings.items.well).focus.clone();
  const keep = castle.keep.clone();
  const away = from.clone().sub(keep).setY(0).normalize();
  const pos = from.clone().addScaledVector(away, 14).setY(from.y + 7), look = keep.clone().setY(keep.y + 6);
  setFov(camera, undefined);
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  // the villager in camera space: from the waist (the bottom edge) to the top of the hat about 55% up the frame,
  // on the right, facing the camera
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), aspect = camera.aspect;
  const WAIST = 0.95, TOP = 2.05, d = (TOP - WAIST) / (1.08 * tan);
  const yWaist = -1.0 * tan * d, xc = 0.2 * tan * aspect * d;
  const P = rig(M, JOBS[job]?.color || JOBS.guard.color);
  P.root.position.copy(camera.localToWorld(new THREE.Vector3(xc, yWaist - WAIST, -d)));
  P.root.lookAt(camera.position.x, P.root.position.y, camera.position.z);
  P.r.g.rotation.set(-2.95, 0, 0.28); // waving, the arm up beside the head
  P.l.g.rotation.set(-0.15, 0, 0.12);
  P.body.rotation.z = 0.05;
  scene.add(P.root);
  P.root.updateMatrixWorld(true);
  const night = ctx.env.set(phase, look, 160, 10, 0);
  M.setNight(night);
  ctx.houses.updateLod(camera);
  ctx.nature.updateLod(camera);
  ctx.env.composer.render();
  // the overlay: the blurred name tag over the head, the title on top
  document.getElementById('ov') && (document.getElementById('ov').style.display = 'none');
  const head = P.root.localToWorld(new THREE.Vector3(0, TOP - 0.02, 0)).project(camera);
  const W = window.innerWidth, H = window.innerHeight;
  const box = document.createElement('div');
  box.id = 'thumb';
  box.innerHTML = `<style>
    #thumb{position:absolute;inset:0;pointer-events:none;font-family:'Inter',sans-serif}
    #thumb .title{position:absolute;left:0;right:0;top:150px;text-align:center;font-family:'Cinzel',serif;font-weight:700;font-size:118px;line-height:1.02;color:#fff4d6;text-shadow:0 7px 0 #6b4a12,0 12px 34px rgba(0,0,0,.85);padding:0 50px}
    #thumb .sub{position:absolute;left:0;right:0;top:420px;text-align:center;font-family:'Cinzel',serif;font-weight:700;font-size:50px;color:#e3b23c;text-shadow:0 4px 14px rgba(0,0,0,.9)}
    #thumb .tag{position:absolute;transform:translate(-50%,-100%);padding:10px 26px 12px;border-radius:24px;background:rgba(18,29,71,.85);border:5px solid #e3b23c;white-space:nowrap;text-align:center;line-height:1.05;filter:blur(12px)}
    #thumb .tag .t{font-family:'Cinzel',serif;font-weight:700;font-size:64px;color:#fff4d6}
    #thumb .tag .s{font-weight:700;font-size:34px;color:#e3b23c;letter-spacing:2px;text-transform:uppercase}
  </style><div class="title"></div><div class="sub"></div><div class="tag"><div class="t">Villager 1880</div><div class="s"></div></div>`;
  box.querySelector('.title').textContent = title;
  box.querySelector('.sub').textContent = sub;
  box.querySelector('.tag .s').textContent = JOBS[job]?.label || job;
  const tag = box.querySelector('.tag');
  tag.style.left = `${Math.round((head.x * 0.5 + 0.5) * W)}px`;
  tag.style.top = `${Math.round((-head.y * 0.5 + 0.5) * H)}px`;
  document.body.appendChild(box);
  await document.fonts.ready;
  return true;
}

window.SK = { setup, frame, shot, galleryShot, thumb, CASTLE };
if (window.__KINGDOM__) {
  setup(window.__KINGDOM__).then((s) => { window.__ready = s; }).catch((e) => { console.error(e); window.__error = String(e?.stack || e); });
}
