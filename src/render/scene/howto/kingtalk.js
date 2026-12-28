// "The King stops time" (owner 2026-12-28, src/sim/howto.js SPECIALS): a messenger runs in with a parchment, the King unrolls it, sighs, stops the
// world and tells the viewer how the channel is doing. While he talks the hall and everybody in it stand still and grey; only he, and what
// he shows, keep their colours. The numbers are the channel's own of 2026-12-28 and YouTube's rules from 2027-02-01.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { JOBS } from '../../../sim/tiers.js';
import { rand01 } from '../../../sim/prng.js';
import { nod } from '../work.js';
import { king, bannerGuard } from '../stories/royal.js';
import { throneHall } from '../stories/throne.js';
import { person, stride, legPose, strideLength, flicker } from '../stories/common.js';
import { reach } from '../stories/masterpiece.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, note, sheet } from './kit.js';

/** The views of twenty-eight Shorts in a row, from the first day on (public numbers, 2026-12-28), thinned out: the hill, then the plain. */
const VIEWS = [2214, 2179, 8467, 3386, 11873, 11968, 4680, 5570, 3650, 4107, 2125, 4633, 2424, 1866, 2632, 1767, 1651, 1526, 1459, 1257, 1360, 1157, 1244, 1152, 1360, 1199, 1056, 1162];
const TARGET = 20000000, OURS = 155000, COINS = Math.round(TARGET / OURS), THICK = 0.034; // one coin = all our views so far

/**
 * Everything under `g` gets materials of its own that can lose their colour: the grey spreads as a ball round `from`. Returns
 * { value } = the ball's radius in metres (below 0: all in colour).
 */
function greyable(g, from) {
  const radius = { value: -2 }, centre = { value: from }, made = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const grey = (m) => {
      if (made.has(m)) return made.get(m);
      const c = m.clone(), before = m.onBeforeCompile, key = m.customProgramCacheKey?.();
      c.onBeforeCompile = (s, r) => {
        before?.call(m, s, r);
        Object.assign(s.uniforms, { greyR: radius, greyC: centre });
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vGrey;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
          vec4 greyP = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            greyP = instanceMatrix * greyP;
          #endif
          vGrey = (modelMatrix * greyP).xyz;`);
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float greyR; uniform vec3 greyC; varying vec3 vGrey;\nvoid main() {').replace('#include <dithering_fragment>', `#include <dithering_fragment>
          float greyK = 1.0 - smoothstep(greyR - 0.8, greyR, distance(vGrey, greyC));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.7, 0.72, 0.76), greyK);`);
      };
      c.customProgramCacheKey = () => `grey:${key}`;
      made.set(m, c);
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(grey) : grey(o.material);
  });
  return radius;
}

/** A rolled parchment, its upper roll at the origin, `w` wide: open(k) lets it down `h` metres. The writing is on its +z side. */
function parchment(M, parent, w, h, draw) {
  const g = group(parent), page = sheet(700, Math.round((700 * h) / w), draw), back = std('#cdb98a', { roughness: 0.95 });
  const front = mesh(new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0.003), page.mat, g), rear = mesh(new THREE.PlaneGeometry(w * 0.995, h).rotateY(Math.PI).translate(0, -h / 2, -0.003), back, g);
  const top = mesh(cylGeo(0.026, 0.026, w + 0.12, 14).rotateZ(Math.PI / 2), M.wood, g), low = mesh(cylGeo(1, 1, w, 16).rotateZ(Math.PI / 2), back, g);
  const ribbon = mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20).rotateY(Math.PI / 2), M.clothRed, g);
  return { g, page, open(k) {
    const r = lerp(0.045, 0.022, k);
    front.visible = rear.visible = k > 0.02; front.scale.y = rear.scale.y = Math.max(0.02, k);
    if (page.mat.map) { page.mat.map.repeat.y = Math.max(0.02, k); page.mat.map.offset.y = 1 - page.mat.map.repeat.y; }
    low.scale.set(1, r, r); low.position.y = -k * h; ribbon.visible = k < 0.02; top.visible = k > 0.02;
  } };
}

const INK = '#3a2412';
const paper = (c, w, h) => { c.fillStyle = '#efe0b8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,84,40,.35)'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); };
const word = (c, s, x, y, size, color = INK) => { c.fillStyle = color; c.font = `700 ${size}px Cinzel, serif`; c.textAlign = 'center'; c.fillText(s, x, y); };
/** The letter the messenger brings: the views as one red line that climbs, falls and stays down; `to`: how far it is drawn, in points. */
const LINE = [[100, 760], [190, 640], [270, 280], [330, 420], [380, 380], [450, 700], [520, 770], [610, 840]];
const drawLetter = (c, w, h, to = 7) => {
  paper(c, w, h); word(c, 'VIEWS', w / 2, 150, 130); c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = 14; c.beginPath(); c.moveTo(80, 230); c.lineTo(80, 900); c.lineTo(w - 60, 900); c.stroke();
  c.strokeStyle = '#b3261c'; c.lineWidth = 30; c.beginPath(); LINE.forEach(([x, y], i) => { if (!i) return c.moveTo(x, y); const k = clamp01(to - i + 1), [a, b] = LINE[i - 1]; if (k > 0) c.lineTo(lerp(a, x, k), lerp(b, y, k)); }); c.stroke();
  c.fillStyle = INK; for (let i = 0; i < 7; i++) c.fillRect(80, 1000 + i * 66, (w - 160) * (0.7 + 0.3 * rand01('letter', i)), 16);
};
/** The board on the gate: how many views it takes. */
const drawBoard = (c, w, h, high = 0) => { c.fillStyle = '#5b3a20'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e3b23c'; c.lineWidth = 14; c.strokeRect(12, 12, w - 24, h - 24); word(c, high ? '20 MILLION' : '10 MILLION', w / 2, 140, 106, high ? '#ffb3a1' : '#fff4d6'); word(c, 'VIEWS IN 90 DAYS', w / 2, 250, 66, '#fff4d6'); };
/** The views day after day, `k` of the bars drawn. */
const drawChart = (c, w, h, k = 1) => {
  paper(c, w, h); word(c, 'VIEWS', w / 2, 88, 66);
  const x0 = 70, y0 = h - 46, W = w - 140, H = h - 215, n = VIEWS.length, bw = W / n;
  VIEWS.forEach((v, i) => { if (i >= k * n) return; const b = (H * v) / 12000; c.fillStyle = v === Math.max(...VIEWS) ? '#2f8a2c' : v > 4300 ? '#7d9a5a' : '#a83224'; c.fillRect(x0 + i * bw + 2, y0 - b, bw - 4, b); });
  c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(x0 - 8, y0 - H - 20); c.lineTo(x0 - 8, y0 + 4); c.lineTo(w - 50, y0 + 4); c.stroke();
  if (k > 0.2) word(c, '12,000', x0 + 5.2 * bw + 62, y0 - H - 14, 50, '#2f6a2c');
  if (k > 0.9) word(c, '1,000', x0 + W * 0.74, y0 - H * 0.24, 80, '#a83224');
};
/** The same little picture for each day: the castle, the crowd, the sun. */
const drawDay = (day) => (c, w, h) => {
  paper(c, w, h); c.fillStyle = '#9cc4de'; c.fillRect(40, 40, w - 80, h - 80); c.fillStyle = '#6f9a45'; c.fillRect(40, h * 0.66, w - 80, h * 0.34 - 40);
  c.fillStyle = '#f1c94a'; c.beginPath(); c.arc(w * 0.82, 110, 42, 0, 7); c.fill();
  c.fillStyle = '#8d8a84'; c.fillRect(w * 0.3, h * 0.36, w * 0.4, h * 0.34); for (const x of [0.25, 0.63]) { c.fillRect(w * x, h * 0.26, w * 0.12, h * 0.44); c.fillStyle = '#3f5f9a'; c.beginPath(); c.moveTo(w * (x - 0.02), h * 0.26); c.lineTo(w * (x + 0.06), h * 0.1); c.lineTo(w * (x + 0.14), h * 0.26); c.fill(); c.fillStyle = '#8d8a84'; }
  c.fillStyle = '#4a2f1a'; c.fillRect(w * 0.45, h * 0.53, w * 0.1, h * 0.17);
  word(c, `DAY ${day}`, w / 2, h - 62, 92, '#fff4d6');
};

export function buildKingtalk({ M, seed }) {
  const G = new THREE.Group(), still = group(G); // `still`: what the King can stop
  const hall = throneHall(M, still);
  const guards = [-1, 1].map((s) => { const b = bannerGuard(M); b.P.root.position.set(s * 2.7, 0.3, -7.7); b.P.r.g.rotation.set(-0.35, 0, 0); still.add(b.P.root); return b.P; });
  void guards;
  const F = person(M, JOBS.messenger.color); still.add(F.root);
  const beret = F.hat.clone(true); still.add(beret); // the one that flies off his head
  const letterStill = parchment(M, still, 0.42, 0.9, drawLetter); letterStill.open(0); // in the messenger's hands
  const HOME = V(0, 0.3, -7.45), grey = greyable(still, V(0, 1.4, -7.4));
  const K = king(M, { seated: false }); G.add(K.root);
  // seen this near, the plain cap came out of the crown, and the crown stayed up when he bowed his head: the crown goes in the cap's place
  K.hat.clear(); for (const o of [...K.body.children]) if (o.isMesh && o !== K.head) { o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.min.y > 1.15) { K.hat.add(o); o.position.y = -0.09; if (o.material.metalness > 0) { o.material = o.material.clone(); o.material.metalness = 0.35; o.material.roughness = 0.6; } } } // (duller: near the lamp the points burned out)
  const letter = parchment(M, G, 0.42, 0.9, drawLetter), chart = parchment(M, G, 0.86, 0.66, drawChart);
  chart.open(1);

  // ---- in the grey the hall's lights throw hardly a shadow: a soft dark spot under whoever and whatever stands there
  const soft = (() => { const n = 48, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n) - n / 2 + 0.5, Math.floor(i / n) - n / 2 + 0.5) / (n / 2); d[i * 4 + 3] = Math.round(190 * (1 - ease(clamp01(r)))); } const x = new THREE.DataTexture(d, n, n); x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: x, transparent: true, depthWrite: false }); })();
  const spot = (parent, w, l, x = 0, y = 0.036, z = 0) => { const m = mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), soft, parent, x, y, z); m.castShadow = m.receiveShadow = false; return m; };
  const under = spot(G, 0.95, 0.8);

  // ---- the tower: one coin for all our views, as many as it takes to reach the new gate, all of the same size
  const gold = std('#f0bd3a', { metalness: 0.55, roughness: 0.32, emissive: '#6a4300', emissiveIntensity: 0.45 }), coinGeo = cylGeo(0.17, 0.17, THICK * 0.86, 28);
  const tower = group(G, -0.5, 0.03, 0.55), pile = new THREE.InstancedMesh(coinGeo, gold, COINS), m4 = new THREE.Matrix4();
  for (let i = 0; i < COINS; i++) pile.setMatrixAt(i, m4.makeTranslation(0.022 * (rand01(seed, 'pile', i) - 0.5), (i + 0.5) * THICK, 0.022 * (rand01(seed, 'pile', i, 'z') - 0.5)));
  pile.castShadow = pile.receiveShadow = true; pile.frustumCulled = false; tower.add(pile);
  const bright = gold.clone(); bright.emissiveIntensity = 1.3; const coin = mesh(coinGeo, bright, G); { const rim = std('#c98f1e', { metalness: 0.5, roughness: 0.4 }); mesh(new THREE.TorusGeometry(0.135, 0.009, 8, 32).rotateX(Math.PI / 2), rim, coin, 0, THICK * 0.43, 0); for (const x of [-0.05, 0, 0.05]) mesh(new THREE.ConeGeometry(0.026, 0.075, 4), rim, coin, x, THICK * 0.43, -0.02).rotation.x = -Math.PI / 2; mesh(boxGeo(0.15, 0.012, 0.03), rim, coin, 0, THICK * 0.43, 0.03); }

  // ---- the gate before the money: as high as the coins it asks for (ten million views before February 2027, twenty after)
  const gate = group(G, -0.5, 0, 0.1), planks = [-0.4, -0.2, 0, 0.2, 0.4].map((x) => mesh(boxGeo(0.19, 1, 0.07).translate(0, 0.5, 0), M.wood, gate, x)), posts = [-0.7, 0.7].map((x) => mesh(cylGeo(0.2, 0.23, 1, 20).translate(0, 0.5, 0), std('#8b8983', { roughness: 0.95 }), gate, x)), caps = [-0.7, 0.7].map((x) => { const g = group(gate, x); mesh(cylGeo(0.26, 0.22, 0.14, 20), M.stoneDark, g, 0, 0.07); mesh(new THREE.ConeGeometry(0.27, 0.42, 20), M.clothBlue || M.clothRed, g, 0, 0.35); return g; });
  const bands = [0.45, 1.35, 2.25, 3.15, 4.05].map((y) => mesh(boxGeo(1.0, 0.09, 0.09), M.iron || M.woodDark, gate, 0, y)), top = group(gate), boardPage = sheet(800, 300, drawBoard);
  mesh(boxGeo(1.3, 0.12, 0.22), M.woodDark, top, 0, 0.06); const sign = group(top, 0, 0.45, 0.25); mesh(boxGeo(1.7, 0.66, 0.05), M.woodDark, sign); mesh(new THREE.PlaneGeometry(1.64, 0.615), boardPage.mat, sign, 0, 0, 0.03); for (const x of [-0.5, 0.5]) mesh(boxGeo(0.1, 0.7, 0.05), M.woodDark, sign, x, -0.5, -0.04);
  for (const x of [-0.7, 0.7]) spot(gate, 0.95, 0.95, x, 0.036, 0.06); spot(gate, 1.7, 0.6, 0, 0.038, 0.1);
  const LOW = (COINS * THICK) / 2, HIGH = COINS * THICK;
  const rises = (k) => { const h = lerp(LOW, HIGH, k); for (const p of planks) p.scale.y = h; for (const p of posts) p.scale.y = h + 0.1; for (const c of caps) c.position.y = h + 0.1; bands.forEach((b) => { b.visible = b.position.y < h - 0.1; }); top.position.y = h; const high = k > 0.5 ? 1 : 0; if (gate.high !== high) { gate.high = high; boardPage.redraw(high); } };

  // ---- three days on a stand, one like the other
  const stand = group(G, -0.5, 0, 0.35); mesh(boxGeo(0.07, 2.4, 0.07), M.woodDark, stand, 0, 1.2, -0.08); mesh(boxGeo(0.7, 0.07, 0.5), M.woodDark, stand, 0, 0.05, -0.08); spot(stand, 1.15, 0.95, 0, 0.036, -0.08);
  const days = [62, 63, 64].map((d, i) => { const g = group(stand, 0, 2.1 - i * 0.62, 0); mesh(boxGeo(0.86, 0.58, 0.04), M.woodDark, g, 0, 0, -0.03); mesh(new THREE.PlaneGeometry(0.77, 0.55), sheet(700, 500, drawDay(d)).mat, g); return g; });

  // ---- the purse, its mouth up at rest: empty but for a moth
  const purse = group(G), hide = std('#6e4526', { roughness: 0.95 }), dark = std('#22140a', { roughness: 1, side: THREE.BackSide }), bag = [[0.001, -0.17], [0.09, -0.165], [0.15, -0.1], [0.155, -0.02], [0.11, 0.07], [0.07, 0.11], [0.1, 0.15], [0.125, 0.19]].map(([x, y]) => new THREE.Vector2(x, y));
  { const g = new THREE.LatheGeometry(bag, 72), p = g.attributes.position; // leather in folds, deeper toward the cord
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * clamp01((y + 0.1) / 0.2) * Math.cos(9 * Math.atan2(z, x)); p.setXYZ(i, x * k, y + 0.012 * clamp01((y - 0.1) / 0.08) * Math.sin(5 * Math.atan2(z, x)), z * k); }
    g.computeVertexNormals(); mesh(g, hide, purse); mesh(g, dark, purse);
    mesh(new THREE.TorusGeometry(0.078, 0.014, 8, 28).rotateX(Math.PI / 2), M.clothRed, purse, 0, 0.11, 0); for (const s of [-1, 1]) mesh(cylGeo(0.009, 0.009, 0.15, 6), M.clothRed, purse, s * 0.03, 0.05, 0.135).rotation.set(0.25, 0, s * 0.25); }
  const moth = group(G), wings = [-1, 1].map((s) => { const w = group(moth); mesh(new THREE.CircleGeometry(0.075, 14).scale(1, 0.75, 1).rotateX(-Math.PI / 2).translate(s * 0.07, 0, 0), std('#a89878', { roughness: 1, side: THREE.DoubleSide }), w); return w; }); mesh(cylGeo(0.012, 0.016, 0.11, 8).rotateX(Math.PI / 2), std('#7b684c'), moth);

  // ---- the kingdom on a cart, and the four friends who push it: they stand outside the story, so they keep their colours
  const cart = group(G), wheels = [], stone = std('#b9b4a8', { roughness: 0.95 }), roof = std('#3f5f9a', { roughness: 0.7 });
  mesh(boxGeo(1.4, 0.1, 2.1), M.wood, cart, 0, 0.5, 0); for (const s of [-1, 1]) mesh(boxGeo(0.08, 0.16, 2.1), M.woodDark, cart, s * 0.68, 0.6, 0);
  mesh(boxGeo(3.3, 0.09, 0.09), M.woodDark, cart, 0, 1.08, -1.05); for (const s of [-1, 1]) mesh(boxGeo(0.08, 0.62, 0.08), M.woodDark, cart, s * 0.6, 0.8, -1.05); // the bar they push
  for (const z of [-0.68, 0.68]) { mesh(cylGeo(0.035, 0.035, 1.7, 8).rotateZ(Math.PI / 2), M.woodDark, cart, 0, 0.36, z); for (const s of [-1, 1]) { const w = group(cart, s * 0.82, 0.36, z); mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 26).rotateY(Math.PI / 2), M.woodDark, w); mesh(cylGeo(0.07, 0.07, 0.13, 12).rotateZ(Math.PI / 2), M.wood, w); for (let i = 0; i < 4; i++) mesh(boxGeo(0.035, 0.62, 0.045), M.wood, w).rotation.x = (i * Math.PI) / 4; wheels.push(w); } }
  { const c = group(cart, 0.2, 0.55, -0.4); c.scale.setScalar(0.72); mesh(boxGeo(0.86, 0.42, 0.62), stone, c, 0, 0.21, 0); mesh(boxGeo(0.4, 0.85, 0.36), stone, c, 0, 0.425, -0.08); mesh(new THREE.ConeGeometry(0.31, 0.36, 4).rotateY(Math.PI / 4), roof, c, 0, 1.03, -0.08);
    for (const x of [-0.43, 0.43]) for (const z of [-0.31, 0.31]) { mesh(cylGeo(0.12, 0.13, 0.66, 14), stone, c, x, 0.33, z); mesh(new THREE.ConeGeometry(0.17, 0.3, 14), roof, c, x, 0.81, z); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mesh(boxGeo(0.02, 0.12, 0.07), M.woodDark, c, s * 0.431, 0.24, -0.14 + i * 0.14); }
  const friends = [['#4f9a48', -1.26], ['#2f7fb8', -0.42], ['#d98324', 0.42], ['#8a55a8', 1.26]].map(([color, x], i) => ({ P: person(M, color), x, z: -1.78, i })); for (const f of friends) { G.add(f.P.root); spot(f.P.root, 0.8, 0.8); }
  [[1, '#8c3b2e'], [3, '#c9b78a']].forEach(([i, color]) => { const h = friends[i].P.hat, m = std(color, { roughness: 0.9 }); h.clear(); mesh(cylGeo(0.25, 0.21, 0.1, 18).translate(0, 1.17, 0), m, h); mesh(new THREE.SphereGeometry(0.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(0, 1.22, 0), m, h); }); // (two flat caps: four pointed ones were a troop of elves)
  spot(cart, 2.4, 3.0);
  const rolls = (z, t, shove = 0) => { // the cart at `z`, and all four with it, step by step
    cart.position.set(0, 0, z); for (const w of wheels) w.rotation.x = z / 0.36;
    for (const { P, x, z: dz, i } of friends) {
      P.root.position.set(x, 0, z + dz); P.root.rotation.y = 0; P.body.rotation.set(0.44 + 0.1 * shove + 0.03 * Math.sin(t * 5 + i * 2), 0, 0); nod(P, -0.3 + 0.3 * shove); stride(P, (z / strideLength(0.4)) * 2 * Math.PI + i * 1.7, 0.4, { arms: false });
      reach(P, 'r', V(0.19, 1.13, -1.1 - dz)); reach(P, 'l', V(-0.19, 1.13, -1.1 - dz));
    }
  };

  const finger = mesh(cylGeo(0.024, 0.02, 0.15).translate(0, 0.075, 0), M.skin, G), UP = V(0, 1, 0), dirQ = new THREE.Quaternion();
  const lamp = new THREE.PointLight('#ffe9c8', 0, 9, 1.6); G.add(lamp); // on the King, wherever he goes
  const trunk = K.body.children.filter((o) => o !== K.r.g && o !== K.l.g), bodyOn = (on) => { for (const o of trunk) o.visible = on; }; // (seen with his own eyes: only his arms)
  const show = (o = {}) => { bodyOn(true); F.root.visible = true; letter.g.visible = !!o.letter; chart.g.visible = !!o.chart; tower.visible = gate.visible = coin.visible = !!o.tower; finger.visible = false; stand.visible = !!o.stand; purse.visible = !!o.purse; moth.visible = false; cart.visible = !!o.cart; for (const f of friends) f.P.root.visible = !!o.cart; letterStill.g.visible = !!o.carried; };
  const burn = (t) => { hall.flames.forEach((f, k) => flicker(f, t, k * 2)); for (const l of hall.lights) l.intensity = (l === hall.fill ? 14 : 10) * (1 + 0.06 * Math.sin(t * 11 + l.position.z)); };
  /** The King at `at`, turned to `cam`, on foot after `ph` metres (null: standing). */
  const stands = (at, cam, { ph = null, lean = 0.03, tilt = 0, t = 0 } = {}) => {
    K.root.position.copy(at); K.root.rotation.set(0, Math.atan2(cam.x - at.x, cam.z - at.z), 0);
    K.body.rotation.set(lean + 0.012 * Math.sin(t * 2.1), 0.04 * Math.sin(t * 1.1), 0.02 * Math.sin(t * 0.9));
    if (ph === null) for (const i of [0, 1]) legPose(K, i, i ? -0.05 : 0.04); else stride(K, (ph / strideLength(0.42)) * 2 * Math.PI, 0.42, { arms: false });
    under.visible = at.y < 0.02 || at.y > 0.5; under.position.set(at.x, at.y + 0.04, at.z + 0.06); // (the carpet's top is 2.5 cm up)
    nod(K, tilt); lamp.position.copy(at).add(V(0.6, 2.5, 1.7)); lamp.intensity = lerp(3, 9, ramp(at.z, -7.4, -6)); // (by the throne its gold would blaze)
  };
  const says = (t) => 0.05 * Math.sin(t * 5.3) + 0.04 * Math.sin(t * 3.1);
  const REST = { r: V(0.36, 0.86, 0.16), l: V(-0.36, 0.86, 0.16) };
  const hands = (r, l) => { reach(K, 'r', r); reach(K, 'l', l); };
  /** The King's hand `side` points along `dir` (his own frame). */
  const points = (side, dir, out = 0.02) => { K.root.updateWorldMatrix(true, true); dirQ.setFromAxisAngle(UP, K.root.rotation.y); const d = dir.clone().normalize().applyQuaternion(dirQ); finger.visible = true; finger.position.copy(G.worldToLocal(K[side].hand.getWorldPosition(V()))).addScaledVector(d, out); finger.quaternion.setFromUnitVectors(UP, d); };
  /** Moves a parchment to the King's two hands, its upper roll between them at `y`, `z` before him; `turn` PI: the writing toward him. */
  const between = (p, y, z, half, turn = 0, tip = 0) => {
    hands(V(half, y, z), V(-half, y, z)); K.root.updateWorldMatrix(true, false);
    p.g.position.copy(G.worldToLocal(K.root.localToWorld(V(0, y, z + 0.02)))); p.g.rotation.set(tip, K.root.rotation.y + turn, 0, 'YXZ');
  };

  // ---- the messenger
  const CUT = 1.2, KNEEL = -6.35, ASIDE = V(-0.95, 0, -5.9), capOn = (on) => { F.hat.visible = on; beret.visible = !on; };
  const runZ = (t) => 0.9 - 4.6 * t; // (before the cut: straight at us, shouting, both arms in the air)
  const runs = (t) => {
    const near = t >= CUT, z = near ? lerp(-5.6, KNEEL, span(t, CUT, CUT + 0.3)) : runZ(t), down = ramp(t, CUT + 0.2, CUT + 0.55);
    F.root.rotation.set(0, Math.PI, 0); F.root.position.set(0, -0.31 * down, z); F.body.rotation.set(0.1 + 0.1 * down, 0, 0); nod(F, -0.2 * down); capOn(true);
    if (down < 0.05) stride(F, ((0.6 - z) / strideLength(0.85)) * 2 * Math.PI, 0.85); else { legPose(F, 0, -1.55 * down, 1.55 * down); legPose(F, 1, 0.35 * down, 1.2 * down); }
    const up = V(0, 1.62, 0.5), wave = V(0.2, 1.5 + 0.05 * Math.sin(t * 14), 0.62); reach(F, 'r', wave.lerp(up.clone().add(V(0.1, 0, 0)), down)); if (down > 0) reach(F, 'l', V(-0.3, 1.0, 0.3).lerp(up.clone().add(V(-0.1, 0, 0)), down));
    if (!near) { reach(F, 'r', V(0.42, 1.52 + 0.06 * Math.sin(t * 17), 0.34)); reach(F, 'l', V(-0.44, 1.72 + 0.07 * Math.sin(t * 17 + 2), 0.28)); nod(F, -0.12); F.body.rotation.z = 0.06 * Math.sin(t * 11); }
  };
  const carried = (k) => { F.root.updateWorldMatrix(true, true); const r = still.worldToLocal(F.r.hand.getWorldPosition(V())), l = still.worldToLocal(F.l.hand.getWorldPosition(V())); letterStill.g.position.copy(r).lerp(r.clone().add(l).multiplyScalar(0.5), k).add(V(0, 0.05, 0)); letterStill.g.rotation.set(0, 0.5 * (1 - k), 0.35 * (1 - k)); };
  /** He gets up, bows and draws back sideways, out of the King's sight. */
  const FLY = V(-1.58, 0.5, -5.1), YAW = 0.9, WAY = V(Math.sin(YAW), 0, Math.cos(YAW)); // (seen from the side, all of him: head on he was a heap)
  const backs = (t) => {
    const up = ramp(t, 0, 0.35), go = ramp(t, 0.25, 1.0);
    F.root.rotation.set(0, Math.PI, 0); F.root.position.set(ASIDE.x * go, -0.31 * (1 - up), lerp(KNEEL, ASIDE.z, go)); F.body.rotation.set(0.2 + 0.2 * during(t, 0.2, 0.9, 0.2), 0, 0); nod(F, 0.1); capOn(true);
    if (up < 0.95) { legPose(F, 0, -1.55 * (1 - up), 1.55 * (1 - up)); legPose(F, 1, 0.35 * (1 - up), 1.2 * (1 - up)); } else stride(F, -(go * 1.0 / strideLength(0.4)) * 2 * Math.PI, go > 0.99 ? 0 : 0.4, { arms: false });
    reach(F, 'r', V(0.2, 0.95, 0.3)); reach(F, 'l', V(-0.2, 0.95, 0.3));
  };
  /** Shouting still, he makes for the door behind the King's back, and trips over the carpet. */
  const flies = (k, land = 0) => { // k 0..1 off the ground, land 0..1 down on his face
    const a = lerp(lerp(0.25, 1.12, ease(k)), Math.PI / 2 - 0.02, land);
    F.root.rotation.set(a, YAW, 0.1 * (1 - land), 'YXZ'); F.root.position.copy(FLY).addScaledVector(WAY, -0.1 * land - 0.5 * (1 - k)).setY(lerp(lerp(0.04, FLY.y, ease(k)), 0.3, land ** 2)); F.body.rotation.set(-0.12 * (1 - land), 0, 0); nod(F, lerp(-0.45, -0.1, land));
    legPose(F, 0, lerp(0.35, 0.05, land), lerp(0.7, 0.05, land)); legPose(F, 1, lerp(-0.3, 0, land), lerp(0.9, 0.05, land));
    reach(F, 'r', V(0.36, 1.98, 0.16)); reach(F, 'l', V(-0.4, 1.93, 0.2)); capOn(false);
    F.root.updateWorldMatrix(true, true); const head = still.worldToLocal(F.body.localToWorld(V(0, 1.12, 0)));
    // (the beret's own geometry sits 1.17 m up its origin)
    const top = head.clone().add(V(lerp(-0.12, -0.26, ease(k)), lerp(0.05, 0.5, ease(k)), -0.12)), fallen = FLY.clone().addScaledVector(WAY, 0.62).setY(0.62), c = top.lerp(fallen, land ** 2);
    beret.rotation.set(0.3 * (1 - land), 0, lerp(-0.55, 0.12, land)); beret.position.copy(c).sub(V(0, 1.17, 0).applyEuler(beret.rotation));
  };
  const frozen = () => { burn(3.21); flies(1); grey.value = 40; };

  const S = (o) => ({ group: G, radius: 8, name: null, ...o }), cut = (a, b, at) => (u, t) => (t < at ? a(t) : b(t));
  const eye = (p0, l0, p1, l1, a, b, fov = 42) => (t) => { const k = ramp(t, a, b); return { pos: p0.clone().lerp(p1, k), look: l0.clone().lerp(l1, k), fov }; };
  /** From one framing to the next: [pos, look, fov]. */
  const move = (t, a, b, [p0, l0, f0], [p1, l1, f1]) => { const k = ramp(t, a, b); return { pos: p0.clone().lerp(p1, k), look: l0.clone().lerp(l1, k), fov: lerp(f0, f1, k) }; };
  const cartZ = (t) => -1.7 + 0.42 * t; // where the cart is
  const FAR = V(0.1, 2.35, 0.25), WIDE = [V(0.1, 2.2, -0.45), V(-0.12, 1.12, -6.3), 38], HIS = V(0.74, 0, -3.4), CHART = V(0.42, 0, -2.6), SIDE = V(0.58, 0, 0.4), HERE = V(0.5, 0, 0.4), HOLDS = V(0.68, 0, 1.45), NEAR = V(0, 0, 1.2);
  return {
    ask: S({
      cam: cut((t) => { const z = runZ(t), j = 0.02 * Math.sin(t * 34); return { pos: V(0.24, 1.46 + j, z - 2.25), look: V(-0.08, 1.7 + 0.6 * j, z), fov: 50 }; }, (t) => move(t, CUT, CUT + 0.7, [V(3.75, 1.75, -4.75), V(0, 1.62, -6.8), 47], [V(3.45, 1.7, -4.95), V(0, 1.62, -6.95), 43]), CUT), titled: true, shout: true,
      update(t) {
        const g = this.line.word('give') * (this.t1 - this.t0), give = ramp(t, g + 0.05, g + 0.4), back = ramp(t, g + 0.45, g + 0.85), bow = [CUT + 0.45, g]; // (from his hands into the King's)
        show({ carried: give < 1, letter: give >= 1 }); burn(t); grey.value = -2; runs(t); carried(ramp(t, CUT + 0.2, CUT + 0.55));
        if (give >= 1) { reach(F, 'r', V(0.1, 1.62, 0.5).lerp(V(0.26, 0.95, 0.3), back)); reach(F, 'l', V(-0.1, 1.62, 0.5).lerp(V(-0.26, 0.95, 0.3), back)); }
        stands(HOME, V(0, 0, 9), { t, lean: 0.03 + 0.24 * ramp(t, ...bow) * (1 - back), tilt: 0.28 + says(t) * 0.5 });
        const at = K.root.worldToLocal(G.localToWorld(letterStill.g.position.clone())); letter.open(0);
        if (give < 1) hands(REST.r.clone().lerp(V(0.2, at.y, at.z), ramp(t, ...bow)), REST.l.clone().lerp(V(-0.2, at.y, at.z), ramp(t, ...bow)));
        else between(letter, lerp(at.y, 1.24, back), lerp(Math.min(at.z, 0.6), 0.46, back), 0.2, Math.PI);
        if (t < CUT) { lamp.position.copy(F.root.position).add(V(0.7, 2.3, -1.9)); lamp.intensity = 10; } // (he comes out of the dark of the hall)
      },
      hits: (line, d) => [[(CUT + 0.5) / d, 'thud']],
    }),
    read: S({ // with his eyes: what the letter says; then his face: the sigh, and he finds the lens; then the hall, and the man who trips
      at() { const d = this.t1 - this.t0; return { d, face: this.line.word('oh') * d - 0.12 }; },
      cam(u, t) {
        const { d, face } = this.at();
        if (t < face) return move(t, 0, face, [V(0.02, 1.8, -7.62), V(-0.008, 0.96, -6.724), 60], [V(0.02, 1.79, -7.6), V(-0.008, 0.95, -6.732), 59]);
        return move(t, face, d, [V(0.72, 1.7, -4.95), V(0.0, 1.45, -7.4), 48], [V(0.52, 1.74, -5.4), V(0.0, 1.58, -7.4), 46]);
      },
      update(t) {
        const { d, face } = this.at(), a = t - face, open = lerp(0.22, 1, ramp(t, 0, 0.62)), e = d - face, sigh = ramp(a, 0.4 * e, 0.6 * e) * (1 - ramp(a, 0.62 * e, 0.82 * e)), sag = ramp(a, 0.6 * e, 0.84 * e), look = ramp(a, 0.82 * e, 0.95 * e);
        show({ letter: true }); burn(t + 5); grey.value = -2; backs(9); F.root.visible = t >= face; // (out of the way of the letter)
        const say = (n) => this.line.word(n) * d, to = Math.round(20 * (4 * ramp(t, 0.4, say('dying') - 0.1) + 2 * ramp(t, say('dying') - 0.1, say('dying') + 0.4) + ramp(t, say('hardly'), say('watches') + 0.3))) / 20;
        if (to !== letter.to) { letter.to = to; letter.page.redraw(to); }
        const down = during(t, 0.4, face, 0.3), shake = a > 0.3 ? 0.16 * Math.sin((a - 0.3) * 11) * (1 - ramp(a, 0.32 * e, 0.5 * e)) : 0; // his eyes go down the page; no, no; the breath in, and the long one out
        stands(HOME, V(0, 0, 9), { t, lean: 0.05 - 0.14 * sigh + 0.16 * sag * (1 - look), tilt: 0.24 + 0.1 * down * Math.sin(t * 2.4) - 0.12 * ramp(a, 0, 0.3) - 0.36 * sigh + 0.08 * sag * (1 - look) - 0.14 * look }); K.root.position.y = HOME.y + 0.08 * sigh - 0.03 * sag;
        bodyOn(t >= face); K.root.rotation.y = 0.27 * look; K.body.rotation.y += shake; if (t < face) { lamp.position.set(0.5, 2.7, -8.3); lamp.intensity = 7; } else lamp.intensity = 6;
        letter.open(clamp01(open)); between(letter, 1.3 + 0.13 * sigh - 0.42 * sag, 0.46, 0.2, Math.PI, 0.12);
      },
      hits: (line, d) => [[line.word('oh') + 0.5 * (1 - line.word('oh')), 'sigh']],
    }),
    stop: S({
      freeze: (line) => line.word('stop'),
      cam(u, t) { const d = this.t1 - this.t0, w = this.line.word('you') * d; const c = move(t, w - 0.1, Math.max(w + 1.6, d - 0.5), WIDE, [V(0.7, 1.72, -1.05), V(0.74, 1.5, -3.4), 42]), p = this.way(t); c.look.x = Math.max(c.look.x, lerp(c.look.x, p.x + 0.1, ramp(p.z, -6.8, -5.4))); return c; },
      way(t) { const d = this.t1 - this.t0, w = ramp(t, this.line.word('you') * d - 0.2, d - 0.35), z = lerp(HOME.z, HIS.z, w); return V(lerp(0, HIS.x, ramp(w, 0.1, 0.8)) + 0.24 * Math.sin(Math.PI * span(z, -6.6, -3.5)) ** 2, lerp(0.3, 0, ramp(z, -7.15, -6.8)), z); }, // (round the man on the floor)
      update(t, u, line, d) {
        const s = line.word('stop') * d, k = clamp01(t / (s + 0.12)), walk = line.word('you') * d, w = ramp(t, walk - 0.2, d - 0.35), path = this.way(t);
        show({ letter: true }); burn(Math.min(t, s) + 9); flies(k); grey.value = t < s ? -2 : -2 + 24 * ((t - s) / 0.9) ** 1.4;
        const going = w > 0.004 && w < 0.996;
        stands(path, V(0.45, 0, 1), { t, ph: going ? w * 4.1 : null, tilt: says(t) }); letter.open(1 - ramp(t, s + 0.4, s + 0.9));
        const palm = ramp(t, 0, s) * (1 - ramp(t, walk - 0.3, walk + 0.2)), come = line.word('come') * d, call = during(t, come - 0.05, come + 0.9, 0.2), point = ramp(t, walk - 0.15, walk + 0.12) * (1 - ramp(t, come - 0.2, come)), low = V(-0.3, 0.98, 0.3); // (at you; then: nearer)
        hands(REST.r.clone().lerp(V(0.46, 1.86, 0.26), palm).lerp(V(0.14, 1.36, 0.64), point).lerp(V(0.36, 1.5 + 0.12 * Math.sin(t * 13), 0.42), call), low); K.body.rotation.x += 0.1 * point; if (point > 0.4) points('r', V(-0.1, 0.8, 0.8)); K.root.updateWorldMatrix(true, false); // (the letter stays in his left hand, rolled up again)
        letter.g.position.copy(G.worldToLocal(K.root.localToWorld(low.clone().add(V(0, 0.02, 0.05))))); letter.g.rotation.set(0, K.root.rotation.y + Math.PI / 2 + 0.5, 0);
      },
      hits: (line) => [[line.word('stop'), 'halt']],
    }),
    views: S({
      cam: (u, t) => eye(V(0.42, 1.6, 0.8), V(0.42, 0.98, -2.6), V(0.42, 1.55, 0.45), V(0.42, 0.98, -2.6), 0.2, 6)(t),
      update(t, u, line, d) {
        frozen(); show({ chart: true }); const hill = ramp(u, 0.02, line.word('kingdom')), plain = ramp(u, line(1), line.word('thousand', 1)), k = Math.round(100 * (0.36 * hill + 0.64 * plain)) / 100;
        chart.open(Math.max(0.05, ramp(t, 0, 0.3)));
        if (k !== chart.k) { chart.k = k; chart.page.redraw(k); }
        stands(CHART, V(0.42, 0, 2), { t, tilt: 0.06 + says(t) + 0.22 * during(u, line.word('kingdom'), line(1), 0.05) }); between(chart, 1.31, 0.45, 0.4, 0, -0.08);
      },
    }),
    purse: S({ // he shows us the purse, turns its mouth to us, then upside down: a moth
      cam: (u, t) => eye(V(0.05, 1.68, 4.05), V(0, 1.36, 1.2), V(0.05, 1.66, 3.75), V(0, 1.38, 1.2), 0, 5)(t),
      update(t, u, line, d) {
        frozen(); show({ purse: true }); const a = line.word('not') - 0.03, b = line.word('pays') - 0.02, tip = 0.5 * ramp(u, a, a + 0.12) + 0.5 * ramp(u, b, b + 0.1), n = line.word('nothing'), shake = during(u, b + 0.1, n + 0.1, 0.03) * Math.sin(t * 24);
        const y = 1.22 + 0.14 * tip + 0.03 * shake, z = 0.5;
        stands(NEAR, V(0.05, 0, 5), { t, tilt: 0.12 + says(t) - 0.35 * ramp(u, n, n + 0.12) }); hands(V(0.17, y, z), V(-0.17, y, z)); K.root.updateWorldMatrix(true, false);
        purse.position.copy(G.worldToLocal(K.root.localToWorld(V(0, y, z)))); purse.rotation.set(Math.PI * tip, K.root.rotation.y, 0, 'YXZ');
        const f = (u - n + 0.02) * d; moth.visible = f > 0; const out = ease(clamp01(f / 0.25)), wide = ramp(f, 0.12, 0.26), up = Math.max(0, f - 0.18); // (it drops out of the mouth with its wings shut, then opens them before the bag)
        moth.position.copy(purse.position).add(V(0.04 * Math.sin(t * 9) + 0.32 * ease(clamp01(up / 0.9)), -0.13 - 0.17 * out + 0.8 * up, 0.3 * wide + 0.08 * ease(clamp01(up)))); moth.rotation.set(lerp(1.5, 0.7, wide), 0.5 * wide * Math.sin(t * 4), 0); wings.forEach((w, i) => { w.scale.setScalar(lerp(0.55, 1, wide)); w.rotation.z = (i ? 1 : -1) * lerp(1.45, 0.35 + 0.75 * Math.sin(t * 38), wide); });
      },
      hits: (line) => [[line.word('nothing'), 'moth']],
    }),
    friends: S({ // the friends push the cart with the kingdom on it, the King rides in front and waves
      cam: (u, t) => { const z = cartZ(0.45 * t), c = cartZ(t); return { pos: V(3.65, 3.3, z + 6.1), look: V(-0.03, 1.0, c - 0.3), fov: 50.5 + 1.2 * t }; }, // (slower than the cart: it comes at us)
      update(t, u, line) {
        frozen(); show({ cart: true }); const p = line.word('push'), z = cartZ(t) + 0.16 * ramp(u, p - 0.02, p + 0.07); rolls(z, t, during(u, p - 0.05, p + 0.12, 0.05)); const w = during(u, line.word('wave') - 0.06, 1.2, 0.05), back = during(u, 0.05, line(1), 0.06);
        stands(V(-0.5, 0.55, z + 0.66), V(3.25, 0, z + 5), { t, tilt: says(t) }); K.body.rotation.z += 0.015 * Math.sin(t * 7);
        hands(REST.r.clone().lerp(V(0.62, 1.12, -0.12), back), REST.l.clone().lerp(V(-0.5 + 0.1 * Math.sin(t * 11), 1.88, 0.2), w)); // (he waves with the hand that hides nobody)
      },
    }),
    gate: S({ // first the gate rises, the camera draws back to show all of it; then the coins it asks for; then his one
      cam(u, t) { const k = this.up(u), l = this.line; if (u >= l(1) - 0.012) { const q = ramp(u, l(1), 1); return { pos: V(lerp(0.5, 0.42, q), lerp(0.62, 0.5, q), lerp(5.5, 4.6, q)), look: V(-0.12, lerp(2.0, 1.95, q), 0.4), fov: lerp(58, 66, q) }; } // (from below: the one coin in his hand, the tower and the gate over it)
        return { pos: V(0, lerp(1.75, 3.1, k), lerp(7.15 - 0.55 * ramp(u, 0, l ? l.word('gets') : 1), 8.1, k)), look: V(-0.08 * (1 - k), lerp(1.55, 2.48, k), 0.4), fov: 42 }; },
      up(u) { const l = this.line; return l ? ramp(u, l.word('gets') - 0.03, l.word('higher') + 0.05) : 0; },
      update(t, u, line) {
        frozen(); show({ tower: true }); const up = this.up(u), rise = ramp(u, line.word('higher') - 0.02, line.word('higher') + 0.05), hold = ramp(u, line(1) - 0.04, line(1) + 0.03); rises(rise);
        const c0 = line.word('earn'), c1 = line.word('twenty') - 0.02; pile.count = Math.round(COINS * (0.16 * span(u, c0, c1) + 0.84 * ramp(u, c1, line.word('ninety')))); // (one by one from the first word about money)
        const news = during(u, line.word('changing') - 0.01, line.word('rules') + 0.03, 0.015); sign.rotation.z = 0.05 * news * Math.sin(t * 34); sign.scale.setScalar(1 + 0.12 * during(u, line.word('higher') - 0.01, line.word('higher') + 0.06, 0.02)); // (the board rattles: something is about to change) pile.visible = pile.count > 0;
        const put = u >= line(1) - 0.012, climb = ramp(u, line.word('twenty') - 0.02, line.word('ninety')), dip = ramp(u, line.word('twenty') - 0.07, line.word('twenty') - 0.01) - climb; // (his eyes go up with the coins)
        stands(put ? HOLDS : SIDE, V(put ? 0.45 : 0.1, 0, 5), { t, tilt: put ? 0.1 + says(t) : says(t) - 0.42 * up + 0.5 * dip - 0.3 * news }); const shows = during(u, 0.02, line.word('gets'), 0.03);
        hands(REST.r, REST.l.clone().lerp(V(-0.62, 1.4, 0.24), shows).lerp(V(-0.5, 1.72 - 0.5 * dip, 0.3), up).lerp(V(-0.5, 1.4, 0.4), hold)); coin.visible = put; sign.position.y = put ? 0.72 : 0.45;
        if (put) { K.body.rotation.y += 0.12; K.root.updateWorldMatrix(true, true); coin.position.copy(G.worldToLocal(K.l.hand.getWorldPosition(V()))).add(V(0, 0.2, 0.03)); } coin.rotation.set(Math.PI / 2 - 0.12, 0, 0); // (between his fingers, face to us: the same size as each of the tower's)
      },
      notes: [note('us: 155,000', () => coin.position.clone().add(V(-0.05, 0.19, 0)), (l) => l(1) + 0.03, 1)],
      hits: (line) => [[line.word('changing'), 'thud'], [line.word('higher') - 0.02, 'thud'], [line.word('earn'), 'coins'], [line.word('twenty'), 'coins'], [line.word('million'), 'coins'], [line.word('views'), 'coins'], [line(1) + 0.02, 'coins']],
    }),
    same: S({ // one day hangs there; the next two drop beside it as he reads them out, one like the other
      cam: (u, t) => eye(V(0.05, 1.7, 5.7), V(0.05, 1.32, 0.4), V(0.05, 1.7, 5.35), V(0.05, 1.32, 0.4), 0, 7)(t),
      update(t, u, line) {
        frozen(); show({ stand: true }); const at = [0, 1, 2].map((n) => line.word('sixty', n) - 0.02);
        days.forEach((g, i) => { const k = i ? ramp(u, at[i] - 0.015, at[i] + 0.015) : ramp(t, 0.05, 0.2), tap = during(u, at[i], at[i] + 0.05, 0.02); g.visible = k > 0.01; g.scale.setScalar((0.6 + 0.4 * k) * (1 + 0.05 * tap)); g.rotation.z = 0.035 * tap; });
        const i = at.filter((x) => u >= x - 0.04).length, shrug = ramp(u, line(2) - 0.01, line(2) + 0.05), all = ramp(t, 0.1, 0.5), to = [V(-0.6, 1.45, 0.2), V(-0.58, 1.84, 0.1), V(-0.6, 1.46, 0.1), V(-0.58, 0.98, 0.12)];
        const j = Math.max(1, i), k = i ? ramp(u, at[j - 1] - 0.04, at[j - 1]) : 0;
        stands(HERE, V(0.1, 0, 5), { t, tilt: says(t) - 0.1 * (i > 0 && !shrug ? 1 : 0) }); K.body.rotation.z += 0.05 * shrug;
        hands(REST.r.clone().lerp(V(0.43, 1.15, 0.4), shrug), (i ? to[j - 1].clone().lerp(to[j], k) : REST.l.clone().lerp(to[0], all)).lerp(V(-0.5, 1.15, 0.36), shrug));
      },
      hits: (line, d) => [[0.12 / d, 'thud'], [line.word('sixty') - 0.02, 'chisel'], ...[1, 2].map((n) => [line.word('sixty', n) - 0.02, 'thud'])],
    }),
    you: S({
      cam: (u, t) => eye(V(0.1, 1.72, 4.7), V(0, 1.46, 1.2), V(0, 1.72, 3.85), V(-0.06, 1.5, 1.2), 0.1, 6)(t),
      update(t, u, line) {
        frozen(); show(); const open = during(u, line.word('yours') - 0.05, line(1), 0.07), tell = during(u, line.word('want') - 0.02, line(1) - 0.02, 0.05), below = ramp(u, line(1) - 0.05, line(1) + 0.02) * (1 - ramp(u, line.word('i') - 0.02, line.word('i') + 0.05)), ear = ramp(u, line.word('i') - 0.03, line.word('i') + 0.08);
        stands(NEAR, V(0.05, 0, 5), { t, lean: 0.05 + 0.1 * ear, tilt: says(t) * (1 - ear) }); K.body.rotation.z += 0.09 * ear;
        hands(REST.r.clone().lerp(V(0.5, 1.34, 0.36), open).lerp(V(0.14, 1.36, 0.62), tell).lerp(V(0.3, 1.24 + 0.06 * Math.sin(t * 11), 0.54), below), REST.l.clone().lerp(V(-0.5, 1.34, 0.36), open).lerp(V(-0.38, 1.5, 0.24), ear)); if (below > 0.5 && ear < 0.2) points('r', V(-0.1, -1, 0.75), 0.05); else if (tell > 0.6) points('r', V(0.15, 0.75, 0.7));
      },
    }),
    end: S({
      ctaTop: -125, ctaTo: (line) => line.word('were'), thaw: (line) => line.word('were'),
      cam(u, t) { return u < this.line.word('and') + 0.03 ? move(t, 0, 3, [V(0.35, 1.75, -4.1), V(0, 1.95, -7.45), 50], [V(0.3, 1.75, -4.35), V(0, 1.95, -7.45), 50]) : move(t, 0, 7, [FAR, V(-0.32, 1.25, -6.3), 46], [V(0.1, 2.3, 0.0), V(-0.32, 1.25, -6.3), 46]); }, // (the call to subscribe stands above him, the messenger falls below)
      update(t, u, line, d) {
        const s = line.word('were') * d + 0.25, a = t - s; show({ letter: true }); burn(a > 0 ? a + 9 : 3.21); flies(1, clamp01((a - 0.3) / 0.38)); { const up = during(a, 0.95, 1.95, 0.2); if (up > 0) { nod(F, lerp(-0.1, -0.85, up)); F.body.rotation.x -= 0.16 * up; reach(F, 'r', V(0.36, 1.98, 0.16).lerp(V(0.4, 1.8, -0.36 + 0.07 * Math.sin(a * 14)), up)); } } grey.value = a > 0 ? 22 * (1 - a / 0.4) : 40; // (first the colour, then the fall)
        const sly = ramp(a, 0.7, 1.0), sees = during(a, 0.62, 1.7, 0.2); const home = V(0, 0.3, lerp(HOME.z + 0.28, HOME.z, ramp(t, 0, 0.55))); stands(home, V(0, 0, 9), { t, ph: t < 0.55 ? -0.28 * ramp(t, 0, 0.55) : null, tilt: a > 0 ? 0.42 * sees : says(t) }); K.root.rotation.y = -0.35 * sly; K.body.rotation.y += 0.16 * sees * Math.sin((a - 0.8) * 10); letter.open(0); const low = V(-0.3, 0.98, 0.34); // (he looks down at the man on the floor and shakes his head)
        const snap = during(t, s - 0.7, s + 0.35, 0.2); hands(REST.r.clone().lerp(V(0.42, 1.66, 0.34), snap), low); K.root.updateWorldMatrix(true, false);
        letter.g.position.copy(G.worldToLocal(K.root.localToWorld(low.clone().add(V(0, 0.03, 0.09))))); letter.g.rotation.set(0, 0.42 + 0.1 * sly, 0.12); // (across his fist: end on it was gone)
      },
      hits: (line, d) => [[line.word('were') + 0.25 / d, 'chisel'], [Math.min(0.98, line.word('were') + 0.92 / d), 'thud']],
    }),
  };
}
