// The Q&A Short (owner 2026-12-29, src/sim/howto.js `qa`): the one who answers is put together in Blender (pictures made by scripts/blender/littleman.py),
// the mouse asks for the rendered view and the kingdom stands round him as he stood there; then he walks through the town with those who ask,
// sits on the Harbor's pier with the last two, and casts a line: in the water, slowly, the kingdom shows. The town is the real one
// (main.js setup() comes here when data.mode is 'qa'); every frame is a pure function of its time.
import * as THREE from 'three';
import { buildEnvironment } from './env.js';
import { heightAt, WATER_LEVEL } from '../../sim/world.js';
import { JOBS } from '../../sim/tiers.js';
import { CREATOR } from '../../sim/howto.js';
import { rand01 } from '../../sim/prng.js';
import { CSS, SAFE } from './overlay.js';
import { person, castPerson, gait, setCastLevels, stride, strideLength, legPose, apart, ease, clamp01 } from './stories/common.js';
import { reach } from './stories/masterpiece.js';
import { horseModel } from './horse.js';
import { sheep } from './beasts.js';
import { setStrideClock, nod } from './work.js';
import { V, lerp, mesh, rod, std, featherGeo } from './howto/kit.js';

const FPS = 30, SPEED = 1.25, W = 1080, H = 1920, TAU = Math.PI * 2;
const ramp = (x, a, b) => ease((x - a) / (b - a));

/** Where he walks: a road, from `s` metres along it, and which way. The shots of one walk follow one another without a jump. */
export const WALKS = [
  { road: 'east', from: 9, shots: ['ask', 'war', 'sea'], phase: [0.1, 0.16] },
  { road: 'noble_avenue', from: 60, shots: ['choice', 'less', 'rebel'], phase: [0.18, 0.22] },
  { road: 'northeast', from: 70, shots: ['never', 'discord'], phase: [0.24, 0.3] },
  { road: 'southeast', from: 60, shots: ['site', 'voices'], phase: [0.32, 0.36] },
  { road: 'southeast', from: 190, shots: ['crown', 'jobs'], phase: [0.3, 0.33] },
  { road: 'southeast', from: 300, shots: ['hall', 'fly'], phase: [0.4, 0.44] },
];
export const PIER = ['guns', 'last', 'end'];
/** Where the camera goes for the answer. */
const ANSWER_CAM = { war: 'near', choice: 'side', less: 'low', discord: 'near', site: 'high', voices: 'near', crown: 'across', jobs: 'low', hall: 'near' };
/** From these places a passer-by would walk before the camera. */
const CLEAR = new Set(['side', 'across', 'near', 'low', 'high']);
/** Long robes: short steps, or the shoes come through the hem. */
const ROBES = new Set(['adviser', 'taxcollector']);
/** These come running up from behind; the others wait by the way. */
const RUNS = new Set(['site', 'hall']);
/** Light from the camera's side where the street is in the shade. */
const FILL = { choice: 0.6, less: 0.3, never: 0.9, discord: 0.5, crown: 1.0, jobs: 0.9, hall: 0.6, fly: 0.6, guns: 0.5, last: 0.5, end: 0.8 };
const DUSK = [0.48, 0.6];

export async function setupQa({ data, w, scene, camera, renderer, M, water, castle, houses, buildings, nature, life, width, height, begun }) {
  const { state } = data, qa = data.howto, shots = qa.shots;
  const env = buildEnvironment(renderer, scene, camera, { weather: 'clear', seed: state.seed, width, height, quality: data.quality || 'medium' });
  setCastLevels((id, job) => { const level = Math.max(0, Math.min(10, Number(state.names?.[id]?.level) || 0)); return level ? { job, level } : null; });
  const line = (s) => (k) => s.says[k][0] - s.t0, over = (s) => (k) => s.says[k][1] - s.t0;

  // ------------------------------------------------ the people
  const group = new THREE.Group();
  scene.add(group);
  const me = person(M, CREATOR.color);
  group.add(me.root);
  const jobOf = (id) => state.names?.[id]?.job || state.villagers.find((v) => v.id === id)?.job || 'peasant';
  const cast = new Map();
  for (const s of shots) if (s.asks && !cast.has(s.asks)) {
    const id = s.asks, job = jobOf(id), P = castPerson(M, JOBS[job].color, s.id === 'guns' ? null : { id, job }); // (on the pier no spear before everybody's face)
    group.add(P.root);
    cast.set(id, { id, job, name: state.names[id].name, P });
  }
  // who keeps the secret: a guard without a name
  const hush = person(M, JOBS.guard.color);
  gait(hush, 'hush'); hush.root.scale.setScalar(1.04);
  group.add(hush.root);
  // the first man to fly: a wing of cloth and feathers on each arm
  const wings = [];
  { const P = cast.get(shots.find((s) => s.id === 'fly').asks).P, cloth = std('#e9dfc6', { side: THREE.DoubleSide });
    for (const [S, sx] of [[P.r, 1], [P.l, -1]]) { const g = new THREE.Group(), away = V(-0.75 * sx, 0, -0.66).normalize(), up = V(0, 1, 0), m4 = new THREE.Matrix4().makeBasis(away, up.clone().cross(away), up); S.g.add(g); wings.push(g);
      mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 6), M.woodDark, g, 0, -0.38, -0.1);
      for (let i = 0; i < 7; i++) { const f = mesh(featherGeo(0.62 - 0.03 * i, 0.16).applyMatrix4(m4), cloth, g, 0, 0.02 - i * 0.12, -0.08); f.castShadow = i % 2 === 0; } } }

  // ------------------------------------------------ the walks
  for (const k of WALKS) {
    const pts = w.roads.find((r) => r.id === k.road).pts, cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const raw = (s) => { let i = 1; while (i < pts.length - 1 && cum[i] < s) i++; const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; };
    // the road's line without its corners
    const soft = (s) => { let x = 0, z = 0; for (let j = -3; j <= 3; j++) { const p = raw(s + j * 1.2); x += p[0] / 7; z += p[1] / 7; } return [x, z]; };
    k.at = (s, side = 0) => { const a = soft(s - 0.5), b = soft(s + 0.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, p = soft(s), x = p[0] - dz * side, z = p[1] + dx * side;
      return { p: V(x, heightAt(w, x, z) + 0.05, z), dx, dz, yaw: Math.atan2(dx, dz) }; };
    const mine = shots.filter((s) => k.shots.includes(s.id));
    k.t0 = mine[0].t0; k.t1 = mine.at(-1).t1;
  }
  const screen = qa.screen, click = screen?.click ?? 0, alive = screen?.alive ?? 0;
  const begins = shots[0].t1 - 0.45; // he has stood there in Blender: only now does he walk
  const gone = (k, t) => { const t0 = k.t0 || begins, x = Math.max(0, t - (k.t0 ? t0 : begins)); return k.from + (k.t0 ? SPEED * x : SPEED * (x < 0.8 ? (x * x) / 1.6 : x - 0.4)); };
  const pace = (k, t) => (k.t0 ? 1 : clamp01((t - begins) / 0.8));

  /** Puts P at `s` along a walk, `side` metres to the right of its middle line, walking (`amp` 0: standing), turned by `turn`. */
  const put = (P, k, s, side, amp = 0.5, turn = 0, ph = 0, arms = true) => {
    const q = k.at(s, side);
    P.root.visible = true;
    P.root.position.copy(q.p);
    P.root.rotation.set(0, q.yaw + turn, 0);
    P.body.rotation.set(0, 0, 0);
    for (const S of [P.r, P.l]) { S.g.rotation.set(0, 0, 0); S.elbow.rotation.set(0, 0, 0); }
    stride(P, (s / strideLength(0.5)) * TAU + ph, amp, { arms });
    return q;
  };
  /** Talking hands: how much each is up (0..1), a slow pattern of its own, `on` in and out. */
  const hands = (P, t, on, seed, { both = 0.5, lead = 'r' } = {}) => {
    const wave = (k) => 0.5 + 0.5 * Math.sin(t * 2.3 + seed + k) * Math.sin(t * 1.37 + 2 * seed - k);
    for (const [side, sx, k] of [['r', 1, 0], ['l', -1, 2]]) {
      const up = on * (side === lead ? 0.35 + 0.65 * wave(k) : both * wave(k)), sw = 0.05 * Math.sin(t * 5 + k);
      reach(P, side, V(sx * lerp(0.36, 0.27 + 0.12 * wave(k + 1), up), lerp(0.8, 1.2 + 0.1 * wave(k + 3), up), lerp(0.04 + sw, 0.42, up)));
    }
  };
  const voiceOn = (s, i, t) => { const [a, b] = s.says[i]; return Math.min(ramp(t, a - 0.12, a + 0.2), 1 - ramp(t, b - 0.05, b + 0.35)); };
  const speaks = (s, t, who) => { let on = 0; s.says.forEach((_, i) => { if (s.asks && i === 0 ? who === 'them' : who === 'me') on = Math.max(on, voiceOn(s, i, t)); }); return on; };

  // a horse at the roadside ("I made all the animals again"), tied by the way he walks
  const seaShot = shots.find((s) => s.id === 'sea'), nag = horseModel(std('#8a5a34')).g;
  group.add(nag);
  const lamb = sheep(), ewe = lamb.g || lamb.root || lamb;
  group.add(ewe);

  // what his parser writes: a list of jobs and names, held up for all to see
  const list = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 560; cv.height = 440;
  { const g = cv.getContext('2d'); g.fillStyle = '#ead9ae'; g.fillRect(0, 0, 560, 440); g.fillStyle = '#3a2413'; g.font = '700 44px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.fillText('jobs.txt', 280, 62); g.textAlign = 'left';
    [...cast.values()].filter((c) => c.name.length < 14).slice(0, 5).forEach((c, i) => { g.font = '700 38px Inter, Arial, sans-serif'; g.fillText(c.name, 30, 136 + i * 66, 290); g.font = '500 34px Inter, Arial, sans-serif'; g.fillText(JOBS[c.job].label, 345, 136 + i * 66, 190); }); }
  const paper = new THREE.CanvasTexture(cv); paper.colorSpace = THREE.SRGBColorSpace; paper.anisotropy = 8;
  mesh(new THREE.PlaneGeometry(0.58, 0.455), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.95 }), list); mesh(new THREE.PlaneGeometry(0.58, 0.455).rotateY(Math.PI), std('#d8c594'), list, 0, 0, -0.002);
  for (const y of [0.228, -0.228]) mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 8).rotateZ(Math.PI / 2), M.woodDark, list, 0, y, 0);
  group.add(list);
  const listAt = (s) => lerp(line(s)(1), over(s)(1), 0.34);
  // in the shade of the streets, a little light from where we look
  const fill = new THREE.DirectionalLight('#ffe9cf', 0); fill.castShadow = false; scene.add(fill, fill.target);

  // ------------------------------------------------ the pier
  const it = buildings.items.harbor, deck = it.base + 0.73, seat = (x) => it.toWorld([x, 0, 25.5]).setY(deck), out = it.toWorld([0, 0, 26.5]).sub(it.toWorld([0, 0, 25.5])).setY(0).normalize(), right = V(-out.z, 0, out.x), yawOut = Math.atan2(out.x, out.z);
  const edge = seat(0), spot = edge.clone().addScaledVector(out, 5.2).addScaledVector(right, 0.5).setY(WATER_LEVEL);
  const pole = new THREE.Group(), poleM = std('#7d5a34');
  mesh(new THREE.CylinderGeometry(0.008, 0.022, 2.6, 7).translate(0, 1.15, 0), poleM, pole);
  mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 8), M.gear, pole);
  group.add(pole);
  const twine = Array.from({ length: 10 }, () => rod(group, std('#efe9da', { roughness: 1 }), 0.006, 4));
  const float = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.07, 12, 10), std('#c23b22'), float); mesh(new THREE.SphereGeometry(0.072, 12, 6, 0, TAU, 0, Math.PI / 2.3), std('#f4efe2'), float); mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), M.woodDark, float, 0, 0.1, 0);
  group.add(float);
  const drops = Array.from({ length: 14 }, () => mesh(new THREE.SphereGeometry(0.03, 6, 5), std('#dff0fa', { roughness: 0.2 }), group));

  // the kingdom in the water: seen from its own camera into a texture, shown on the river where the float lies, at the picture's own place
  const view = new THREE.PerspectiveCamera(46, W / H, 2, 30000), eye = V(262, 104, 150), aimAt = V(34, 16, 0);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const uniforms = { map: { value: rt.texture }, res: { value: new THREE.Vector2(W, H) }, at: { value: spot.clone() }, r: { value: 0 }, wob: { value: 1 }, t: { value: 0 }, a: { value: 1 } };
  const glsl = (alpha) => ({
    uniforms, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform sampler2D map; uniform vec2 res; uniform vec3 at; uniform float r, wob, t, a; varying vec3 vW;
      void main(){
        float d = length(vW.xz - at.xz);
        vec2 uv = gl_FragCoord.xy / res;
        vec2 dir = normalize(vW.xz - at.xz + 1e-4);
        float rings = sin(d * 7.0 - t * 5.0) * exp(-d * 0.35);
        uv += wob * (vec2(dir.x, -dir.y) * rings * 0.012 + vec2(sin(vW.z * 5.0 + t * 1.7) + sin(vW.x * 3.1 - t * 1.1), sin(vW.x * 4.3 + t * 1.3)) * 0.0028);
        vec3 c = texture2D(map, clamp(uv, 0.001, 0.999)).rgb;
        c = mix(c, c * vec3(0.78, 0.9, 1.0), wob * 0.6) + wob * max(rings, 0.0) * 0.05;
        gl_FragColor = vec4(c, ${alpha});
      }`,
  });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(90, 30).rotateX(-Math.PI / 2), new THREE.ShaderMaterial(glsl('a * smoothstep(r, r * 0.55 - 0.05, d + 0.25 * sin(atan(dir.y, dir.x) * 5.0 + t) * min(1.0, r))')));
  patch.position.copy(edge).addScaledVector(out, 14.6).setY(WATER_LEVEL + 0.12);
  patch.rotation.y = yawOut;
  const full = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...glsl('a'), uniforms: { ...uniforms, a: { value: 0 }, wob: uniforms.wob }, depthTest: false, vertexShader: 'varying vec3 vW; void main(){ vW = vec3(position.x * 4.0, 0.0, position.y * 7.0) + vec3(0.0); gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  full.material.uniforms.at = { value: V(0, 0, 0) };
  full.frustumCulled = false; full.renderOrder = 50;
  scene.add(patch, full);

  const overlay = createQaOverlay(document.getElementById('stage'), data, { shots, cast });

  // ------------------------------------------------ one frame
  const showOnly = () => { for (const c of group.children) c.visible = false; };
  const facing = (P, target, max = 0.9) => { // the head turned toward somebody (the hat with it)
    const d = target.clone().sub(P.root.position), a = Math.atan2(d.x, d.z) - P.root.rotation.y, y = Math.atan2(Math.sin(a), Math.cos(a));
    const h = Math.max(-max, Math.min(max, y));
    P.head.rotation.y = h; P.hat.rotation.y = h;
  };

  function walking(k, s, t) {
    const T = t - s.t0, S = gone(k, t), amp = 0.5 * pace(k, t), i = k.shots.indexOf(s.id);
    // who came along before on this walk goes behind
    const before = k.shots.slice(0, i).map((id) => shots.find((x) => x.id === id).asks).filter((id) => id && id !== s.asks);
    const them = s.asks && cast.get(s.asks), again = s.asks && i > 0 && shots.find((x) => x.id === k.shots[i - 1]).asks === s.asks;
    const q = put(me, k, S, -0.45, amp, 0, 0, false);
    const mine = speaks(s, t, 'me');
    if (s.id === 'ask') {
      // as he stood in Blender; now he is alive: a hop, one arm up, and it comes down as he sets off
      const j = t - alive, hop = j > 0.1 && j < 0.42 ? 0.13 * Math.sin((Math.PI * (j - 0.1)) / 0.32) : 0, q1 = clamp01((j - 0.12) / 0.4), hand = q1 < 0.72 ? 1.045 * ((x) => x * x * x * (x * (6 * x - 15) + 10))(q1 / 0.72) : 1.045 - 0.045 * ((x) => x * x * (3 - 2 * x))((q1 - 0.72) / 0.28);
      const down = 1 - ramp(t, begins - 0.1, begins + 0.4), C = k.at(k.from, 0);
      if (t < begins) { me.root.position.copy(C.p); me.body.rotation.set(0, 0, 0); }
      else me.root.position.copy(k.at(S, -0.45 * ramp(t, begins, begins + 1.2)).p);
      me.r.g.rotation.set(0, 0, (2.6 * hand + 0.24 * Math.sin((j - 0.52) * 12) * (j > 0.52 ? 1 : 0)) * down);
      return { S, q };
    }
    if (s.id === 'war') me.root.position.copy(k.at(S, -0.45 * ramp(t, begins, begins + 1.2)).p);
    hands(me, t, mine * (s.id === 'rebel' ? 1 - ramp(T, over(s)(1) - 1.2, over(s)(1) - 0.8) : 1), 1, { both: 0.12 });
    if (them) {
      // waiting by the way, then beside him
      const t2 = again || s.id === 'rebel' ? 9 : T, lead = 1.3, join = Math.max(0, (lead - 0) / SPEED), wait = again ? 0 : 1 - ramp(t2, join - 0.5, join + 0.5), s2 = again ? S : t2 < join ? Math.max(S + 0.05, gone(k, s.t0) + lead) : S + 0.05 * (1 - ramp(t2, join, join + 1));
      const side = lerp(0.45, 0.72, wait), runs = RUNS.has(s.id), up = runs ? 1 - ramp(T, 0, 1.2) : 0;
      if (s.id === 'fly') put(them.P, k, S + 0.35, 1.2, 0.5, 0, 1.1, false);
      else if (runs) put(them.P, k, S - 2.8 * up, 0.5 + 0.25 * up, 0.5 + 0.35 * up, 0, 1.1, false);
      else put(them.P, k, s2, side, (ROBES.has(jobOf(s.asks)) ? 0.26 : 0.5) * (1 - wait), -Math.PI * 0.8 * wait, 1.1, false);
      hands(them.P, t, Math.max(speaks(s, t, 'them'), 0), s.asks % 7, { both: 0.3, lead: 'l' });
      facing(them.P, me.root.position.clone(), 1.1);
      facing(me, them.P.root.position.clone(), 0.75);
      if (s.id === 'fly') {
        const f = (T < over(s)(1) ? 1 : 1 + 0.6 * ramp(T, over(s)(1), over(s)(1) + 0.3)) * (0.35 + 0.65 * Math.abs(Math.sin(T * 0.9))), b = 1.15 + 0.75 * Math.sin(T * 9) * f;
        them.P.r.g.rotation.set(0, 0, b); them.P.l.g.rotation.set(0, 0, -b); for (const A of [them.P.r, them.P.l]) A.elbow.rotation.set(0, 0, 0);
        them.P.root.position.y += 0.1 * Math.max(0, -Math.sin(T * 9 + 0.5)) * f;
      }
    }
    if (before.length) { const P = cast.get(before.at(-1)).P, sx = s.id === 'rebel' ? 1.75 : s.id === 'fly' || s.id === 'jobs' ? -2.6 : -1.65; put(P, k, gone(k, s.t0) - 1.7, sx, 0, 0, 0, false); hands(P, t, 0, 3); facing(P, me.root.position.clone(), 0.5); reach(P, 'r', V(0.5 + 0.12 * Math.sin(T * 9), 1.75, 0.25)); }
    if (s.id === 'sea') {
      const s0 = gone(k, s.t0 + line(s)(3) + 0.5), h = k.at(s0 - 3.0, -3.0), h2 = k.at(s0 - 1.3, -2.5);
      nag.visible = ewe.visible = T > line(s)(2) - 0.1; nag.position.copy(h.p); nag.rotation.set(0, h.yaw + 0.25, 0); ewe.position.copy(h2.p); ewe.rotation.set(0, h2.yaw + 0.9, 0);
      const look = ramp(T, line(s)(3) + 0.4, line(s)(3) + 1.0);
      if (look > 0) { reach(me, 'r', V(lerp(0.36, 0.76, look), lerp(0.85, 1.25, look), lerp(0.1, 0.12, look))); me.head.rotation.y = me.hat.rotation.y = lerp(me.head.rotation.y, 0.8, look); }
    }
    if (s.id === 'never' && T >= listAt(s) && T < line(s)(2) - 0.1) {
      const y = 1.27 + 0.01 * Math.sin(T * 3);
      for (const [side, sx] of [['r', 1], ['l', -1]]) reach(me, side, V(sx * 0.3, y + 0.05, 0.43));
      list.visible = true; me.root.updateWorldMatrix(true, false); list.position.copy(me.root.localToWorld(V(0, y, 0.47))); list.rotation.set(0, me.root.rotation.y, 0);
      me.head.rotation.y = me.hat.rotation.y = 0;
    }
    if (s.id === 'rebel') {
      // "Although...": the guard behind him has heard enough
      const g0 = over(s)(1) - 0.35, near = ramp(T, g0 - 0.9, g0), grab = ramp(T, g0, g0 + 0.22), drag = Math.max(0, T - g0 - 0.35);
      put(hush, k, S - lerp(1.6, -0.3, near) - 0.9 * drag, lerp(-2.4, -1.06, near), lerp(0.5, 0.25, near), -1.65 * near, 0.4, false);
      if (grab > 0) {
        put(me, k, S - 0.9 * drag, -0.45, 0.35, 0, 0, false);
        me.body.rotation.x = -0.16 * grab;
        for (const [side, sx] of [['r', 1], ['l', -1]]) reach(me, side, side === 'l' ? V(-0.3 - 0.08 * Math.sin(T * 21), 1.25 + 0.25 * Math.sin(T * 17), 0.35 * grab + 0.05) : V(0.33, 0.74, 0.02 + 0.03 * Math.sin(T * 9)));
        // his hand over the mouth
        const mouth = me.body.localToWorld(V(-0.03, 0.98, 0.25));
        hush.root.updateWorldMatrix(true, true);
        const from = V(-0.34, 0.95, 0.2), to = hush.root.worldToLocal(mouth.clone());
        reach(hush, 'l', from.clone().lerp(to, grab)); reach(hush, 'r', V(0.36, 0.8, 0.08));
        me.head.rotation.y = me.hat.rotation.y = 0.25 * Math.sin(T * 14);
      } else hands(hush, t, 0, 3);
    }
    return { S, q };
  }

  /** The camera of a walking shot: from the front, now and then from the side, always at people's height. */
  function walkCam(k, s, t, S) {
    const T = t - s.t0, u = T / (s.t1 - s.t0), odd = shots.indexOf(s) % 2 ? 1 : -1;
    const front = (dist, side, up, look = 1.22, fov = 47, mid = 0) => { const c = k.at(S + dist, side), l = k.at(S, mid); return { pos: c.p.setY(Math.max(c.p.y, l.p.y - 0.2) + up), look: l.p.setY(l.p.y + look), fov }; };
    if (s.id === 'ask') {
      const v = screen?.view ?? { dist: 4.6, up: 4, tan: 0.857, region: [0, 30, 1080, 1865] }, C = k.at(k.from, 0), a = THREE.MathUtils.degToRad(v.up), back = ramp(t, begins - 0.2, s.t1 + 0.5);
      const look = C.p.clone().setY(C.p.y + v.look?.[2] || 1), pos = C.p.clone().add(V(C.dx * Math.cos(a), Math.sin(a), C.dz * Math.cos(a)).multiplyScalar(v.dist)); look.y = C.p.y + (v.look?.[2] ?? 1); pos.y += v.look?.[2] ?? 1;
      return { pos, look, fov: THREE.MathUtils.radToDeg(2 * Math.atan((v.tan * H) / v.region[3])) - 4 * back };
    }
    if (s.id === 'sea' && T > line(s)(2) - 0.1 && T < line(s)(3) - 0.1) return front(3.4, 4.0, 1.5, 1.45, 47);
    if (s.id === 'sea' && T >= line(s)(3) - 0.1) return front(5.4, 1.1, 1.6, 1.4, 54);
    if (s.id === 'never' && T >= listAt(s) && T < line(s)(2) - 0.1) return front(lerp(3.3, 3.0, ramp(T, listAt(s), line(s)(2))), -0.3, 1.5, 1.42, 38, -0.5);
    if (s.id === 'never' && T > line(s)(1) - 0.1 && T < line(s)(2) - 0.1) return front(4.2, -2.5, 1.5, 1.45, 46);
    if (s.id === 'never' && T >= line(s)(3) - 0.1) return front(6.8, 0.8, 2.3, 1.4, 46);
    if (s.id === 'rebel') { const g = ramp(T, over(s)(1) - 1.3, over(s)(1) - 0.4); return front(lerp(5.2, 4.4, g), 0.3, 1.55, 1.48, 45, -0.35 * g); }
    if (s.id === 'fly') return front(6.1, 0.7, 1.4, 1.5, 52, 0.5);
    // the question with both in the picture; the answer from another place, never the same twice running
    const a0 = line(s)(1) - 0.12, v = T < a0 ? null : ANSWER_CAM[s.id], x = clamp01((T - a0) / (s.t1 - s.t0 - a0));
    const mine = (dist, side, up, look, fov) => { const c = front(dist, side, up, look, fov), m = k.at(S, -0.57).p; c.look.x = m.x; c.look.z = m.z; return c; };
    if (v === 'near') return mine(lerp(3.4, 3.1, x), -0.2, 1.6, 1.5, 38);
    if (v === 'side') return front(lerp(4.0, 4.5, x), -2.5, 1.5, 1.45, 46);
    if (v === 'high') return front(lerp(5.2, 5.8, x), 1.3, lerp(2.5, 2.9, x), 1.35, 44);
    if (v === 'low') return mine(lerp(4.6, 4.2, x), -1.2, 0.65, 1.55, 50);
    if (v === 'across') return front(lerp(4.5, 4.1, x), 2.4, 1.5, 1.45, 46);
    return front(lerp(5.7, 5.1, u), odd * 0.8, 1.55, 1.5, 47);
  }

  const sit = (P, x, t, seed) => {
    P.root.visible = true;
    P.root.position.copy(seat(x)).addScaledVector(out, -0.1); P.root.position.y = deck - 0.52 * P.root.scale.y;
    P.root.rotation.set(0, yawOut, 0);
    stride(P, 0, 0, { arms: false });
    P.body.rotation.set(0.05 + 0.015 * Math.sin(t * 1.7 + seed), 0, 0);
    [0, 1].forEach((i) => legPose(P, i, -1.42, 1.3 + 0.16 * Math.sin(t * 1.9 + seed + i * 1.8), 0.25));
  };
  const tip = V(), butt = V(), q0 = new THREE.Quaternion(), UP = V(0, 1, 0);
  function pier(s, t) {
    const T = t - s.t0, end = s.id === 'end', asker = s.asks && cast.get(s.asks), two = [495, 376];
    sit(me, 0, t, 0);
    two.forEach((id, i) => { const P = cast.get(id).P; sit(P, i ? 1.0 : -1.0, t, 2 + i); if (!end) facing(P, me.root.position.clone(), 1.0); else facing(P, spot.clone(), 0.5); hands(P, t, asker?.id === id ? speaks(s, t, 'them') : 0, id % 7, { both: 0.6 }); if (!(asker?.id === id && speaks(s, t, 'them') > 0.02)) { reach(P, 'r', V(0.24, 0.72, 0.3)); reach(P, 'l', V(-0.24, 0.72, 0.3)); } });
    if (asker) facing(me, asker.P.root.position.clone(), 0.8); else { const h = 0.0; me.head.rotation.y = me.hat.rotation.y = h; }
    // the rod: upright beside him while he talks; then back over the shoulder, and out
    const c0 = end ? line(s)(0) + 0.35 : 1e9, back = ramp(T, c0, c0 + 0.45), whip = ramp(T, c0 + 0.5, c0 + 0.72), rest = ramp(T, c0 + 1.1, c0 + 1.8);
    const lean = lerp(lerp(0.28, -0.35, back), lerp(1.15, 0.85, rest), whip);
    const on = speaks(s, t, 'me'), hx = -1, grip = V(0.2 * hx, lerp(0.92, lerp(1.35, 1.02, whip), back), lerp(0.42, lerp(0.2, 0.5, whip), back));
    const holds = hx > 0 ? 'r' : 'l', other = hx > 0 ? 'l' : 'r'; // (the rod on the side of who does not ask)
    reach(me, holds, grip);
    if (end) reach(me, other, grip.clone().add(V(0.06, -0.12, -0.05))); else { const w1 = 0.5 + 0.5 * Math.sin(t * 2.1); reach(me, other, V(-0.3 * hx, lerp(0.74, 1.12 + 0.1 * w1, on), lerp(0.3, 0.45, on))); }
    me.root.updateWorldMatrix(true, true);
    me.root.localToWorld(butt.copy(grip));
    pole.visible = true; pole.position.copy(butt);
    const aside = hx * (end ? lerp(0.42, 0.2, back) : 0.42); // held away from his face while they talk
    const dir = out.clone().multiplyScalar(Math.sin(lean)).addScaledVector(UP, Math.cos(lean)).addScaledVector(right, (me.root.localToWorld(V(1, 0, 0)).sub(me.root.position).dot(right) > 0 ? 1 : -1) * aside).normalize();
    pole.quaternion.copy(q0.setFromUnitVectors(UP, dir));
    tip.copy(butt).addScaledVector(dir, 2.42);
    // the float: hanging from the tip, thrown, on the water
    const fly = clamp01((T - c0 - 0.62) / 0.75), wet = fly >= 1, since = T - c0 - 1.37;
    float.visible = true;
    const hang = tip.clone().add(V(0, -0.75, 0)).addScaledVector(out, 0.1 * Math.sin(t * 2.2));
    if (fly <= 0) float.position.copy(butt).addScaledVector(dir, 0.42).lerp(hang.addScaledVector(out, -0.5 * back), end ? back : 0); // (hooked on the rod until he casts)
    else { float.position.copy(tip).lerp(spot, fly); float.position.y = lerp(tip.y + 0.2, spot.y, fly) + 1.6 * fly * (1 - fly); if (wet) float.position.copy(spot).setY(WATER_LEVEL + 0.1 + 0.035 * Math.sin(since * 4) - 0.1 * Math.exp(-since * 3) * Math.cos(since * 9)); }
    const a = tip, b = float.position.clone().add(V(0, fly > 0 || back > 0 ? 0.16 : 0, 0)), sag = wet ? 0.5 * ramp(since, 0, 0.5) : 0.15 * fly, pt = (k) => a.clone().lerp(b, k).add(V(0, -sag * 4 * k * (1 - k) * 0.5, 0));
    twine.forEach((l, i) => { l.m.visible = true; l.set(pt(i / 10), pt((i + 1) / 10)); });
    drops.forEach((d, i) => { const u = since / 0.7; d.visible = u > 0 && u < 1; const an = rand01('qa', 'drop', i) * TAU, v = 0.5 + 0.7 * rand01('qa', 'v', i); d.position.copy(spot).add(V(Math.cos(an) * v * since, 0.05 + (2.2 + v) * since - 4.9 * since * since, Math.sin(an) * v * since)); });
    return { since, c0 };
  }
  function pierCam(s, t, since) {
    const T = t - s.t0, u = T / (s.t1 - s.t0), mid = edge.clone().setY(deck);
    const p = (o, r, y) => mid.clone().addScaledVector(out, o).addScaledVector(right, r).setY(deck + y);
    if (s.id === 'guns') return { pos: p(lerp(6.0, 5.3, u), lerp(-1.0, -0.6, u), 0.95), look: p(0, -0.1, 0.95), fov: 46 };
    if (s.id === 'last') return { pos: p(lerp(4.7, 4.4, u), 0.2, 0.95), look: p(0, -0.4, 1.0), fov: 44 };
    // from behind, over their heads; then down into the water
    const k = ramp(since, 0.2, 3.6);
    return { pos: p(lerp(-3.3, 1.2, k), lerp(0.55, 0.4, k), lerp(1.75, 3.6, k)), look: p(lerp(3.2, 5.6, k), lerp(0.45, 0.4, k), lerp(0.1, -0.6, k)), fov: lerp(50, 44, k) };
  }

  const setCam = (cam, c, near) => { cam.fov = c.fov; cam.near = near; cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const frame = async (f) => {
    const t = f / FPS, s = shots.find((x) => t < x.t1) || shots.at(-1), first = s.id === 'ask';
    const shown = screen && first && t < click;
    if (!shown) {
      setStrideClock(t);
      showOnly();
      for (const { P } of cast.values()) { P.head.rotation.y = P.hat.rotation.y = 0; }
      me.head.rotation.y = me.hat.rotation.y = 0;
      const k = WALKS.find((x) => x.shots.includes(s.id));
      let c, phase, look, radius = 26, deep = null;
      patch.visible = full.visible = false;
      if (k) {
        const { S } = walking(k, s, t);
        c = walkCam(k, s, t, S);
        phase = lerp(...k.phase, (t - k.t0) / (k.t1 - k.t0)); look = me.root.position.clone();
      } else {
        const { since } = pier(s, t);
        c = pierCam(s, t, since);
        const p0 = shots.find((x) => x.id === PIER[0]).t0;
        phase = lerp(...DUSK, (t - p0) / (shots.at(-1).t1 - p0)); look = edge; deep = s.id === 'end' && since > 0.4 ? since - 0.4 : null;
      }
      const ground = heightAt(w, c.pos.x, c.pos.z) + 0.5;
      if (k && c.pos.y < ground) c.pos.y = ground;
      setCam(camera, c, 0.1);
      water.userData.uniforms.time.value = t;
      castle.update(t, { bridgeOpen: 1 });
      const T = t - s.t0, clean = ['site', 'voices', 'fly'].includes(s.id), aside = k && (clean || (s.says[1] && CLEAR.has(ANSWER_CAM[s.id]) && T >= line(s)(1) - 0.12) || (s.id === 'never' && T > line(s)(1) - 0.1 && T < line(s)(2) - 0.1) || (s.id === 'sea' && T > line(s)(2) - 0.1 && T < line(s)(3) - 0.1));
      life.clearRound(aside ? c.pos.clone().lerp(me.root.position, clean ? 1 : 0.6) : null, clean ? 9 : 5);
      fill.intensity = FILL[s.id] || 0; fill.position.copy(c.pos).setY(c.pos.y + 1.5); fill.target.position.copy(c.look); fill.target.updateMatrixWorld();
      const night = THREE.MathUtils.smoothstep(phase, 0.42, 0.8);
      life.update(t, { night, camera: deep !== null && deep > 2 ? view : camera, inside: false, wind: [1, 0.35], viewportH: H });
      if (deep !== null) {
        // the kingdom first, into its texture, from above the market toward the castle
        const e = 1 + 0.06 * Math.sin(deep * 0.25);
        setCam(view, { pos: aimAt.clone().add(eye.clone().sub(aimAt).multiplyScalar(e - 0.03 * deep)), look: aimAt.clone().setY(aimAt.y + 1.8 * deep), fov: 46 }, 2);
        M.setNight(env.set(phase, aimAt, 260, t));
        scene.fog.density = 0.0007; // (env.set thinks of the other camera, low on the pier: a thick haze)
        houses.updateLod(view, Infinity); nature.updateLod(view);
        const lit = fill.intensity; fill.intensity = 0; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, view); renderer.setRenderTarget(null); fill.intensity = lit;
        patch.visible = true;
        uniforms.t.value = t; uniforms.r.value = 0.2 + 9.5 * Math.pow(clamp01(deep / 4.2), 1.6); uniforms.wob.value = 1 - 0.97 * ramp(deep, 1.6, 4.6); uniforms.a.value = 0.92 * ramp(deep, 0, 1.4) + 0.08 * ramp(deep, 2, 3.4);
        full.material.uniforms.a.value = ramp(deep, 2.9, 4.1); full.visible = full.material.uniforms.a.value > 0;
      }
      M.setNight(env.set(phase, look, radius, t));
      houses.updateLod(camera); nature.updateLod(camera);
      env.composer.render();
    }
    await overlay.update(t, s, camera, { shown, click });
    return { section: s.id };
  };

  const at = (id) => shots.find((s) => s.id === id), HITS = {
    ask: () => [[screen?.press ?? click, 'hoe']], rebel: (s) => [[s.t0 + over(s)(1) - 0.2, 'thud']], end: (s) => [[s.t0 + line(s)(0) + 0.9, 'straw'], [s.t0 + line(s)(0) + 1.72, 'splash']],
  };
  const stats = { setupMs: Math.round(performance.now() - begun), howto: qa.id, cues: shots.map((s) => ({ kind: 'event', id: `howto_qa_${s.id}`, t0: s.t0, t1: s.t1, pan: 0, hits: HITS[s.id]?.(s) || [] })) };
  window.__ctx = { data, scene, camera, renderer, env, shots, stats, frame, at };
  return stats;
}

// ------------------------------------------------ the words, Blender's pictures, the black
const OWN = `
#blender,#blenderui{position:absolute;inset:0;width:${W}px;height:${H}px;transform-origin:50% 46%}
#mouse{position:absolute;left:-24px;top:-24px;width:48px;height:48px;overflow:visible}
#dark{position:absolute;inset:0;background:#000}
#ov .q{position:absolute;left:10px;right:10px;top:26px;display:flex;gap:20px;align-items:center;padding:22px 28px;border-radius:28px;background:rgba(18,29,71,.9);border:3px solid #e3b23c;box-shadow:0 8px 24px rgba(0,0,0,.45);transform-origin:50% 0}
#ov .q .face{flex:none;width:84px;height:84px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Cinzel',serif;font-weight:700;font-size:50px;color:#fff4d6;border:3px solid #fff4d6}
#ov .q .who{font-weight:700;font-size:28px;color:#e3b23c;letter-spacing:.5px}
#ov .q .what{font-weight:800;font-size:46px;line-height:1.12;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.6)}
#ov .cta{top:20px}
#ov .hook{position:absolute;left:0;right:0;top:1090px;text-align:center;font-family:'Cinzel',serif;font-weight:700;font-size:112px;line-height:1.05;color:#fff4d6;paint-order:stroke fill;-webkit-text-stroke:10px #1c0f06}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function createQaOverlay(root, data, { shots, cast }) {
  const style = document.createElement('style');
  style.textContent = CSS + OWN;
  document.head.appendChild(style);
  const screen = data.howto.screen, box = document.createElement('div');
  box.innerHTML = `<img id="blender"><img id="blenderui"><svg id="mouse" viewBox="-16 -16 32 32"><path class="arrow" d="M0 0v17.5l4-3.8 2.7 6.3 2.9-1.2-2.7-6.2h5.5z" transform="scale(1.35)" fill="#fff" stroke="#000" stroke-width="1"/><path class="move" d="M0-12l4 5h-2.6v5.6h5.6v-2.6l5 4-5 4v-2.6h-5.6v5.6h2.6l-4 5-4-5h2.6v-5.6h-5.6v2.6l-5-4 5-4v2.6h5.6v-5.6h-2.6z" fill="#fff" stroke="#000" stroke-width="1"/></svg><div id="dark"></div>
    <div id="ov"><div class="safe"><div class="hook">${esc(data.howto.title).replace('. ', '.<br>')}</div><div class="q"><div class="face"></div><div><div class="who"></div><div class="what"></div></div></div>
    <div class="label"><div class="t"></div><div class="s"></div></div>
    <div class="cta"><div class="big">Subscribe<br>to move in</div><div class="btn">SUBSCRIBE</div><div class="cmt">Ask your question in the comments</div></div><div class="cap"></div></div></div>`;
  root.appendChild(box);
  const $ = (q) => box.querySelector(q), film = $('#blender'), ui = $('#blenderui'), mouse = $('#mouse'), dark = $('#dark'), hook = $('.hook'), card = $('.q'), label = $('.label'), cta = $('.cta'), cap = $('.cap');
  const v = new THREE.Vector3(), SW = W - SAFE.left - SAFE.right;
  if (screen) ui.src = `${screen.dir}/ui.png`;
  const mine = (t) => shots.some((s) => s.asks && t >= s.t0 - 0.02 && t < s.says[1][0] - 0.03); // (the question stands on its card)
  return {
    async update(t, s, camera, { shown, click }) {
      film.style.display = shown ? 'block' : 'none';
      if (shown) { const n = Math.round(t * FPS); if (film._n !== n) { film._n = n; film.src = `${screen.dir}/f${String(n).padStart(5, '0')}.png`; await film.decode(); } }
      // after the click Blender's own buttons stay a moment over the kingdom, then the picture goes through them
      const into = (t - click - 0.4) / 0.5, uiOn = screen && s.id === 'ask' && !shown && into < 1;
      ui.style.display = uiOn ? 'block' : 'none';
      if (uiOn) { await ui.decode().catch(() => {}); const k = ease(into); ui.style.transform = `scale(${1 + 0.35 * k})`; ui.style.opacity = 1 - k; }
      const m = screen?.mouse?.[Math.min(Math.round(t * FPS), Math.floor(click * FPS))];
      mouse.style.display = m && s.id === 'ask' && into < 0.3 ? 'block' : 'none';
      if (m) { mouse.style.transform = `translate(${m[0]}px,${m[1]}px)`; for (const k of ['arrow', 'move']) mouse.querySelector(`.${k}`).style.display = (m[2] || 'arrow') === k ? 'block' : 'none'; }
      // the guard's hand, and black
      dark.style.opacity = s.id === 'rebel' ? ramp(t, s.says[1][1] + 0.75, s.says[1][1] + 0.95) : 0;
      hook.style.opacity = s.id === 'ask' ? 1 - ramp(t, s.says[0][1] + 0.35, s.says[0][1] + 0.6) : 0;
      const c0 = s.asks && cast.get(s.asks), k = t - s.t0;
      card.style.display = c0 && !(s.id === 'rebel' && t > s.says[1][1] + 0.9) ? 'flex' : 'none';
      if (c0) {
        if (card._s !== s.id) { card._s = s.id; $('.q .face').textContent = c0.name[0].toUpperCase(); $('.q .face').style.background = JOBS[c0.job].color; $('.q .who').textContent = c0.name; $('.q .what').textContent = s.ask; }
        const p = clamp01(k / 0.22); card.style.transform = `scale(${0.7 + 0.3 * ease(p)})`; card.style.opacity = p;
      }
      label.style.display = 'none';
      if (c0 && !(s.id === 'rebel' && t > s.says[1][1]) && !(ANSWER_CAM[s.id] === 'near' && t >= s.says[1][0] - 0.12)) { // (close to him: half of who asked is out of the picture)
        v.copy(c0.P.root.position); v.y += 2.12 * c0.P.root.scale.y; v.project(camera);
        if (Math.abs(v.x) < 1.1 && v.z < 1) {
          if (label._s !== s.id) { label._s = s.id; label.querySelector('.t').textContent = c0.name; label.querySelector('.s').textContent = JOBS[c0.job].label; }
          label.style.display = 'block'; const hw = label.offsetWidth / 2;
          label.style.left = `${Math.min(SW - hw, Math.max(hw, (v.x * 0.5 + 0.5) * W - SAFE.left))}px`; label.style.top = `${Math.max(330, (-v.y * 0.5 + 0.5) * H - SAFE.top)}px`;
        }
      }
      const late = s.id === 'end' ? t - (s.t1 - 3.0) : -1;
      cta.style.opacity = clamp01(late * 4);
      const c = mine(t) ? null : (data.captions || []).find((p) => t >= p.start && t < p.end + 0.15 && !(s.asks && p.start < s.says[0][1] - 0.05));
      if (c !== cap._cur) { cap._cur = c; cap.innerHTML = c ? c.words.map((x) => `<span>${esc(x.w)}</span>`).join('') : ''; }
      if (c) [...cap.children].forEach((sp, i) => sp.classList.toggle('on', t >= c.words[i].s && t < c.words[i].e + 0.05));
    },
  };
}
