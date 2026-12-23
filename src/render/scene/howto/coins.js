// "How did merchants spot a fake gold coin?" (src/sim/howto.js, episode 'coins'): two coins under the merchant's lamp, as large as cart wheels.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, span, ramp, during, mesh, group, std, move, workshop, bigTable, bigFist, makeTeller, talk, note } from './kit.js';

const R = 1.25, T = 0.2; // a coin on the big table: its radius and thickness
const BT = 0.4; // the cutting board's top
const GOLD = '#f0b32e', COPPER = '#d9743c';

const PROFILE = [[0, -T / 2], [R * 0.88, -T / 2], [R * 0.9, -T / 2 - 0.025], [R * 0.98, -T / 2 - 0.02], [R, -T / 2 + 0.03], [R, T / 2 - 0.03], [R * 0.98, T / 2 + 0.02], [R * 0.9, T / 2 + 0.025], [R * 0.88, T / 2], [0, T / 2]].map(([x, y]) => new THREE.Vector2(x, y));
const CROWN = [[-0.42, -0.28], [0.42, -0.28], [0.5, 0.26], [0.24, 0.02], [0, 0.38], [-0.24, 0.02], [-0.5, 0.26]];
const FIELD = new THREE.MeshStandardMaterial({ color: '#b97a1c', roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }); // the darker field the crown stands on

/** The part of a polygon on one side of y = 0 (s 1: y > 0, -1: y < 0). */
const cutAt0 = (pts, s) => pts.flatMap(([x, y], i) => {
  const [X, Y] = pts[(i + 1) % pts.length], on = y * s >= 0, cross = (y * s > 0 && Y * s < 0) || (y * s < 0 && Y * s > 0) ? [[x + ((X - x) * y) / (y - Y), 0]] : [];
  return on ? [[x, y], ...cross] : cross;
});

/** The crown on its darker field and the ring of beads struck on the coins' faces (y up from the face). half: only the side z < 0 (-1) or z > 0 (1). */
function relief(mat, parent, y, k = R, half = 0) {
  const g = group(parent, 0, y, 0), s = new THREE.Shape();
  (half ? cutAt0(CROWN, -half) : CROWN).forEach(([x, z], i) => (i ? s.lineTo(x * k, z * k) : s.moveTo(x * k, z * k)));
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04 * k, bevelEnabled: !half, bevelSize: 0.012 * k, bevelThickness: 0.012 * k, bevelSegments: 2 }).rotateX(-Math.PI / 2), mat, g);
  mesh(new THREE.CircleGeometry(0.7 * k, 48, half > 0 ? Math.PI : 0, half ? Math.PI : Math.PI * 2).rotateX(-Math.PI / 2), FIELD, g, 0, 0.004, 0).castShadow = false;
  for (let i = 0; i < 28; i++) { const a = ((i + 0.5) / 28) * Math.PI * 2; if (!half || Math.sin(a) * half > 0) mesh(new THREE.SphereGeometry(0.036 * k, 8, 6), mat, g, Math.cos(a) * 0.79 * k, 0.005, Math.sin(a) * 0.79 * k); }
  return g;
}

/** A whole coin lying flat, its middle at the origin. */
function coin(mat, parent) {
  const g = group(parent);
  mesh(new THREE.LatheGeometry(PROFILE, 72), mat, g);
  relief(mat, g, T / 2);
  relief(mat, g, -T / 2).rotation.z = Math.PI; // upright too when the coin turns on its edge
  return g;
}

/** Half a fake coin, struck like the whole one: gold skin, copper inside. The cut lies in the plane z = 0, the coin on the side z < 0 (side -1) or z > 0. */
function halfCoin(gold, copper, parent, side) {
  const g = group(parent), skin = 0.036;
  mesh(new THREE.LatheGeometry(PROFILE, 40, side > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), gold, g);
  relief(gold, g, T / 2, R, side);
  // the face of the cut: the gold all round, the copper within, looking out of the half
  const edge = new THREE.Shape([...PROFILE, ...PROFILE.slice(1, -1).reverse().map((v) => new THREE.Vector2(-v.x, v.y))]);
  mesh(new THREE.ShapeGeometry(edge), gold, g, 0, 0, -side * 0.002);
  mesh(new THREE.PlaneGeometry((R - skin * 1.6) * 2, T - skin * 2), copper, g, 0, 0, -side * 0.006);
  return g;
}

/** Balance scales as tall as a house. tip(k): the right pan up (k > 0). */
function scales(M, brass, parent) {
  const g = group(parent), H = 4.5, ARM = 2.05;
  mesh(cylGeo(0.95, 1.15, 0.25, 32), M.woodDark, g, 0, 0.12, 0);
  mesh(cylGeo(0.09, 0.13, H, 14), brass, g, 0, H / 2, 0);
  mesh(new THREE.SphereGeometry(0.17, 16, 12), brass, g, 0, H + 0.08, 0);
  const beam = group(g, 0, H - 0.12, 0.1);
  mesh(boxGeo(ARM * 2, 0.12, 0.09), brass, beam);
  mesh(new THREE.ConeGeometry(0.07, 0.75, 8).rotateX(Math.PI).translate(0, -0.4, 0.06), brass, beam);
  const pans = [-1, 1].map((s) => {
    const p = group(g);
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3, d = V(Math.cos(a) * 1.25, -2.1, Math.sin(a) * 1.25), c = mesh(cylGeo(0.013, 0.013, d.length(), 5), brass, p);
      c.position.copy(d).multiplyScalar(0.5);
      c.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    }
    mesh(new THREE.LatheGeometry([[0, -2.28], [0.8, -2.26], [1.2, -2.16], [1.36, -2.04], [1.39, -2.05], [1.22, -2.2], [0.8, -2.31], [0, -2.33]].map(([x, y]) => new THREE.Vector2(x, y)), 48), brass, p);
    return { g: p, s };
  });
  return { g, pans, tip(k) { beam.rotation.z = k; for (const p of pans) p.g.position.set(p.s * ARM * Math.cos(k), H - 0.12 + p.s * ARM * Math.sin(k), 0.1); } };
}

/** The touchstone's streak: from x0 along +x, as long as grow() says. */
function streak(parent, color, x, z, y) {
  const g = group(parent, x, y, z), m = std(color, { roughness: 0.45, metalness: 0.25, emissive: color, emissiveIntensity: 0.22 });
  for (let i = 0; i < 15; i++) { // many fine scratches side by side, as metal leaves on a rough stone
    const a = 0.1 * rand01('streak', z, i, 'a'), b = 1 - 0.14 * rand01('streak', z, i, 'b');
    mesh(new THREE.PlaneGeometry(b - a, 0.012 + 0.022 * rand01('streak', z, i, 'w')).rotateX(-Math.PI / 2).translate((a + b) / 2, 0.0004 * i, (i - 7) * 0.024), m, g).castShadow = false;
  }
  return { grow(k) { g.visible = k > 0.001; g.scale.x = Math.max(0.001, k * 2.7); } };
}

export function buildCoins({ M, teller }) {
  const metal = (color, o) => std(color, { roughness: 0.32, metalness: 0.55, envMapIntensity: 3, emissive: color, emissiveIntensity: 0.07, side: THREE.DoubleSide, ...o });
  const gold = metal(GOLD), fakeGold = metal('#efb130'), copper = metal(COPPER, { roughness: 0.4, metalness: 0.45, emissiveIntensity: 0.22 }), brass = metal('#b98a3a', { roughness: 0.4 }), steel = metal('#9aa3ad', { emissiveIntensity: 0.03 });
  // ---- the big table: one set, the props of each shot shown in turn
  const table = bigTable(M), props = {};
  const show = (name, t) => { for (const [k, p] of Object.entries(props)) p.visible = k === name; table.update(t); };
  const set = (name) => (props[name] = group(table.g));

  const sc = set('scales'), S = scales(M, brass, sc), s1 = coin(gold, S.pans[0].g), s2 = coin(fakeGold, S.pans[1].g);
  for (const c of [s1, s2]) c.scale.setScalar(0.72);
  const grip = group(sc); bigFist(M, '#2f5fa8', grip, V(0, 0, 0), V(2.6, 2.3, -0.9), 1); // the merchant's hand on the end of the beam: it holds the scales level until both coins lie on them
  grip.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.42); } }); // so near the lamp it would burn out

  // a coin whose edge is cut off in four chords; the shears stay on the right and the coin turns to them
  const clip = set('clip'), CH = 0.9, cutCoin = group(clip, -0.35, 1.6, 0), disc = group(cutCoin), slivers = [];
  cutCoin.rotation.set(0.75, -0.45, 0); // turned a little, so that the shears are seen opening
  const both = [gold, fakeGold].map((m) => coin(m, clip)); // the two of the riddle: gold on our left, the fake on our right, in every shot
  /** The two roll in from both sides (r 1: outside the frame, 0: in their places), then stand and turn a little. */
  const rollIn = (t, on, r) => both.forEach((c, i) => {
    const s = i ? 1 : -1;
    c.visible = on; c.scale.setScalar(0.74); c.position.set(s * (1.02 + 3.4 * r), 0.74 * R + 0.02, 0.2);
    c.rotation.order = 'YXZ'; c.rotation.set(Math.PI / 2, 0.2 * Math.sin(t * 1.6) - s * 1.45 * ramp(r, 0, 0.3), 0); // seen on its edge while it rolls, then turned to us
  });
  const ha = Math.acos(CH);
  const flat = (shape) => new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2).translate(0, -T / 2, 0);
  const core = new THREE.Shape();
  for (let i = 0; i < 4; i++) { const m = (i * Math.PI) / 2; if (!i) core.moveTo(R * Math.cos(m - ha), R * Math.sin(m - ha)); else core.lineTo(R * Math.cos(m - ha), R * Math.sin(m - ha)); core.lineTo(R * Math.cos(m + ha), R * Math.sin(m + ha)); core.absarc(0, 0, R, m + ha, m + Math.PI / 2 - ha, false); }
  mesh(flat(core), gold, disc);
  relief(gold, disc, T / 2);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Shape();
    s.moveTo(R * Math.cos(-ha), R * Math.sin(-ha)); s.absarc(0, 0, R, -ha, ha, false); s.closePath();
    const p = group(disc), m = mesh(flat(s), gold, p);
    p.rotation.y = (i * Math.PI) / 2; // chord i is cut when the coin has turned to it
    slivers.push({ p, m });
  }
  // the shears come down along the cut, one blade before the coin and one behind it
  const shears = group(cutCoin, CH * R + 0.02, 0, -1.15), blades = [1, -1].map((s) => {
    const b = group(shears);
    // a blade in the plane of x (its width) and z (its length), its edge on the cut
    const bl = new THREE.Shape(); bl.moveTo(0, 0.25); bl.lineTo(0, -2.1); bl.lineTo(0.12, -2.0); bl.lineTo(0.36, -0.3); bl.lineTo(0.3, 0.25); bl.closePath();
    mesh(new THREE.ExtrudeGeometry(bl, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, s > 0 ? 0.13 : -0.18, 0), steel, b);
    mesh(cylGeo(0.09, 0.12, 1.2, 10).rotateX(Math.PI / 2).translate(0.16 + s * 0.2, s * 0.14, -0.75), M.iron, b);
    return { b, s };
  });
  mesh(cylGeo(0.1, 0.1, 0.42, 12), brass, shears, 0.16, 0, 0);
  for (const { b, s } of blades) mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20).rotateX(Math.PI / 2), M.iron, b, 0.16 + s * 0.27, s * 0.14, -1.5); // the finger rings
  // what falls off: each piece from where it was cut down to its own place on the table
  const MID = 0.95 * R, heap = [[-1.05, 0.95, 0.5], [-0.42, 1.2, 0.2], [0.24, 1.0, -0.15], [0.86, 1.2, -0.45]].map(([x, z, r]) => { const m = mesh(slivers[0].m.geometry.clone().translate(-MID, 0, 0), gold, clip); return { m, to: V(x, T / 2, z), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r) }; });
  cutCoin.updateMatrix();
  const cutAt = V(MID, 0, 0).applyMatrix4(cutCoin.matrix);

  // the fake, cut across: each half turns its section to us
  const cut = set('cut'), whole = coin(fakeGold, cut), h1 = halfCoin(fakeGold, copper, cut, -1), h2 = halfCoin(fakeGold, copper, cut, 1);
  mesh(boxGeo(3.6, BT, 4.4), M.wood, cut, 0, BT / 2, 0.6);
  const prop = mesh(boxGeo(0.9, 0.26, 0.3), M.woodDark, cut);
  whole.scale.y = 1.5; // a thick coin, so that the cut can be seen
  const knife = group(cut);
  mesh(boxGeo(3.1, 0.9, 0.05).translate(0, 0.45, 0), steel, knife);
  mesh(boxGeo(3.2, 0.16, 0.2).translate(0, 0.95, 0), M.woodDark, knife);

  // the touchstone
  const st = set('stone'), slab = mesh(boxGeo(4.1, 0.5, 3.5), std('#17181c', { roughness: 0.55 }), st, 0, 0.45, 0);
  mesh(boxGeo(4.5, 0.2, 3.9), M.woodDark, st, 0, 0.1, 0);
  const top = slab.position.y + 0.256, X0 = -1.45, rows = [-1.1, -0.1, 0.95];
  const marks = [streak(st, '#f0b32e', X0, rows[0], top), streak(st, '#f0b32e', X0, rows[1], top), streak(st, '#f0b32e', X0, rows[2], top)];
  const r1 = coin(gold, st), r3 = coin(fakeGold, st), needle = group(st);
  for (const c of [r1, r3]) c.scale.setScalar(0.62);
  mesh(cylGeo(0.07, 0.07, 2.6, 12).translate(0, 1.75, 0), brass, needle);
  mesh(new THREE.ConeGeometry(0.07, 0.45, 12).rotateX(Math.PI).translate(0, 0.225, 0), gold, needle);

  // rubs `o` along row z while the streak grows (k 0..1), lifted before and after
  // It comes in from the left and goes out on the right, over the frame's edge; from0: it waits over the stone from the first frame.
  const rub = (o, mark, z, k, u, a, b, tilt, half, from0) => {
    const inn = ramp(u, a - 0.07, a), out = ramp(u, b, b + 0.1), wait = from0 ? 1 - ramp(u, a * 0.45, a * 0.9) : 0, down = from0 ? 1 - wait : inn;
    o.visible = (from0 || inn > 0) && out < 1;
    mark.grow(k);
    // a leaning coin touches the stone behind its middle: the streak starts there
    const lag = tilt > 1 ? 0.775 * Math.cos(tilt) : 0;
    o.position.set(X0 + lag + 2.7 * k + (from0 ? 1.3 * wait : -3.2 * (1 - inn)) + 4 * out, top + half + (1 - down) * 1.1 + out * 1.2, z + 0.8 * wait);
    o.rotation.set(0.35 * wait, 0, lerp(tilt, 0.12, wait));
  };

  // ---- the merchant's shop
  const shop = workshop(M, { dress(b, Z) {
    for (const [x, k] of [[-1.35, 'clothRed'], [-0.95, 'clothBlue'], [-0.55, 'clothIvory']]) b.add(k, cylGeo(0.13, 0.13, 0.95, 12), x, 0.5, Z + 0.3); // rolls of cloth
    b.add('wood', boxGeo(0.7, 0.45, 0.45), 1.5, 0.22, Z + 0.4);
  } });
  const P = makeTeller(M, teller);
  P.root.traverse((o) => { if (o.material === M.gold) o.visible = false; if (o.isMesh && o.parent.parent === P.body && o.parent.position.z === 0.31) o.visible = false; }); // the purse at the belt, and the fat one of his level: here they look like lumps on the counter
  shop.g.add(P.root);
  const pan = (i) => S.pans[i].g.position.clone().add(V(0, -1.75, 0.6));
  const small = (mat) => { const g = new THREE.Group(), c = coin(mat, g); c.scale.setScalar(0.062); return g; };
  const handGold = small(gold), handFake = small(fakeGold), pile = group(shop.g, 0.56, shop.counter, 0.72), mini = group(shop.g, -0.95, shop.counter, 0.5);
  const halves = [-1, 1].map((s) => { const h = halfCoin(fakeGold, copper, shop.g, -1); h.scale.set(0.075, 0.13, 0.075); h.position.set(-0.12 + s * 0.1, shop.counter + 0.016, 0.8); h.rotation.set(0.25, s * -0.25, 0); return h; }); // the fake, cut
  shop.g.add(handGold, handFake);
  for (let i = 0; i < 7; i++) { const c = small(gold); c.position.set((i % 3) * 0.03, 0.01 + i * 0.016, 0.02 * (i % 2)); pile.add(c); }
  const ms = scales(M, brass, mini); ms.g.scale.setScalar(0.105); ms.tip(0.12);
  const tag = () => shop.g.localToWorld(V(0, 2.22, 0));
  const hold = (c, side) => { // the coin upright between the fingers of that hand, its face to us
    P.root.updateWorldMatrix(true, true);
    shop.g.worldToLocal(P[side].hand.getWorldPosition(c.position)).add(V(0, 0.09, 0.05));
    c.rotation.set(Math.PI / 2, 0, 0);
  };
  const near = move(V(0.35, 1.6, 4.3), V(0, 1.12, 0), V(0.12, 1.56, 3.75), V(0, 1.14, 0), 40);

  return {
    ask: { // the two coins, alike; the copper is for the end
      group: table.g, radius: 7, cam: move(V(0.9, 3.4, 9.4), V(0, 1.15, 0.2), V(-0.5, 2.9, 8.8), V(0, 1.12, 0.2)),
      update(t, u) { show('clip', t); cutCoin.visible = false; heap.forEach(({ m }) => { m.visible = false; }); rollIn(t, true, 1 - ramp(u, -0.28, 0.14)); },
      hits: () => [[0.16, 'coins']],
    },
    teller: {
      group: shop.g, radius: 4, cam: near, name: tag,
      update(t, u, line) {
        const a = ramp(u, 0.0, 0.12), pl = during(u, line.word('left') - 0.03, line.word('or'), 0.05), pr = during(u, line.word('right') - 0.03, line.word('guess'), 0.05);
        talk(P, t, { r: V(0.34, lerp(1.0, 1.36, a) + 0.1 * pr, lerp(0.42, 0.5, a) + 0.06 * pr), l: V(-0.34, lerp(1.0, 1.36, a) + 0.1 * pl, lerp(0.42, 0.5, a) + 0.06 * pl) });
        handGold.visible = handFake.visible = true; halves.forEach((h) => { h.visible = false; });
        hold(handGold, 'l'); hold(handFake, 'r');
      },
      notes: [note('Left?', () => handGold.position.clone().add(V(0, 0.12, 0)), (l) => l.word('left'), 1), note('Right?', () => handFake.position.clone().add(V(0, 0.12, 0)), (l) => l.word('right'), 1)],
    },
    scales: {
      group: table.g, radius: 9, cam: (u) => { const a = move(V(1.2, 5.6, 18), V(0, 2.5, 0), V(-0.3, 6.4, 15.2), V(0, 2.4, 0))(u); return a; },
      update(t, u, line, d) { // held level while the two coins are put on; the hand lets go, and the right pan goes up
        show('scales', t);
        const go = line.word('goes') - 0.02, a = ramp(u, 0.02, 0.14), b = ramp(u, 0.2, 0.34), s = Math.max(0, u - go) * d, away = ramp(u, go - 0.02, go + 0.1);
        S.tip(0.36 * (1 - Math.exp(-3.2 * s) * Math.cos(3.6 * s))); grip.visible = away < 1; grip.position.set(2.05 + 2.2 * away, 4.42 + 2.4 * away, 0.1 - 0.4 * away);
        // in from the front, between the two front chains, and down onto the pan
        [[s1, a], [s2, b]].forEach(([c, k]) => { const q = 1 - k; c.visible = k > 0; c.position.set(0, -2.12 + 0.3 * Math.min(1, q * 6) + 4.5 * q * q * q, 6.5 * q); });
        s1.rotation.y = 0.3; s2.rotation.y = -0.3;
      },
      notes: [note('Left', () => pan(0), 0.16, (l) => l.word('goes') + 0.02), note('Right', () => pan(1), 0.36, (l) => l.word('too') - 0.02), note('Gold', () => pan(0), (l) => l.word('goes') + 0.06, 1, { kind: 'good' }), note('Too light: fake!', () => pan(1), (l) => l.word('too'), 1, { kind: 'bad' })],
      hits: (l) => [[0.13, 'coins'], [0.33, 'coins'], [l.word('goes') + 0.02, 'chisel']],
    },
    clip: {
      group: table.g, radius: 7, cam(u) { const b = this.line.word('but') - 0.03; return u < b ? move(V(1.0, 4.6, 10.0), V(0.1, 0.62, 0.3), V(0.4, 4.35, 9.2), V(0.05, 0.55, 0.4))(u / b) : move(V(-0.8, 2.8, 9.9), V(0, 1.1, 0.2), V(-0.1, 2.6, 9.1), V(0, 1.1, 0.2))((u - b) / (1 - b)); }, // a cut to the two of the riddle
      update(t, u, line) { // a coin clipped four times; then the two of the riddle, whole, turn to us
        show('clip', t);
        const but = line.word('but'), two = u >= but - 0.03;
        cutCoin.visible = !two;
        rollIn(t, two, 0.07 * (1 - ramp(u, but - 0.03, but + 0.1)));
        if (two) { heap.forEach(({ m }) => { m.visible = false; }); return; }
        const k = span(u, 0.1, but - 0.11) * 4, i = Math.min(3, Math.floor(k)), f = k >= 4 ? 1 : k - i; // cut i: close 0..0.35, the sliver falls, then the coin turns
        disc.rotation.y = -(i + (i < 3 ? ramp(f, 0.6, 0.95) : 0)) * (Math.PI / 2);
        const open = u < 0.1 ? 0.42 : 0.42 * (1 - ramp(f, 0.05, 0.3)) + 0.42 * ramp(f, 0.4, 0.7);
        blades.forEach(({ b, s }) => { b.rotation.x = -s * open; });
        shears.position.x = CH * R + 0.02 + 0.5 * (1 - during(f, 0, 0.62, 0.05));
        slivers.forEach(({ p }, j) => {
          const fall = k >= 4 || j < i ? 1 : j === i ? span(f, 0.3, 0.62) : 0, { m, to, q } = heap[j];
          p.visible = !fall; m.visible = fall > 0;
          m.position.lerpVectors(cutAt, to, fall); m.position.z += 0.4 * Math.sin(Math.PI * fall); m.position.y = lerp(cutAt.y, to.y, fall * fall);
          m.quaternion.slerpQuaternions(cutCoin.quaternion, q, fall);
        });
      },
      notes: [note('Shaved off', V(-0.1, 0, 1.75), 0.3, (l) => l.word('but') - 0.1, { down: true }), note('Whole', V(-1.02, 1.5 * R + 0.05, 0.2), (l) => l.word('but') + 0.12, 1, { kind: 'good' }), note('Whole', V(1.02, 1.5 * R + 0.05, 0.2), (l) => l.word('but') + 0.12, 1, { kind: 'good' })],
      hits: (l) => { const b = l.word('but'); return [...[0.06, 0.3, 0.55, 0.8].map((x) => [0.1 + (b - 0.21) * x, 'chisel']), [b + 0.12, 'coins']]; },
    },
    cut: {
      group: table.g, radius: 6, cam: move(V(0.7, 4.6, 9.6), V(0, 0.7, 0), V(-0.25, 2.5, 5.9), V(0, 0.75, 0.05)),
      update(t, u) {
        show('cut', t);
        const d = ramp(u, 0.06, 0.16), o = ramp(u, 0.17, 0.3), done = u >= 0.16;
        whole.visible = !done; h1.visible = h2.visible = done;
        whole.position.set(0, BT + 0.25, 0); whole.scale.set(1, 2, 1);
        knife.visible = u < 0.3;
        knife.position.set(0, lerp(2.4, BT, d) + 4 * ramp(u, 0.18, 0.3), 0);
        // the front half slides away on the board: we look at the section of the back one, which stays where it was cut
        const show1 = ramp(u, 0.3, 0.44); h1.position.set(0, BT + 0.25 - 0.02 * show1, 0.3 * show1); h1.rotation.set(0.3 * show1, 0, 0); h1.scale.set(1, 2, 1); prop.visible = show1 > 0; prop.position.set(0, BT + 0.02 + 0.13 * show1, -0.62); // it leans on a bit of wood: its face and its section both seen
        const off = ramp(u, 0.26, 0.4); h2.position.set(0.5 * o + 6 * off, BT + 0.25, 0.35 * ramp(o, 0, 0.3) + 1.15 * o + 0.8 * off); h2.rotation.set(0, 0.75 * o + 0.6 * off, 0); h2.scale.set(1, 2, 1); h2.visible = done && off < 1; // and off to the side
      },
      notes: [note('A thin coat of gold', V(0, BT + 0.95, -0.7), (l) => l.word('thin'), (l) => l.word('inside') - 0.01), note('Only copper', V(0, BT + 0.2, 0.38), (l) => l.word('only'), 1, { kind: 'bad', down: true })],
      hits: () => [[0.15, 'chop']],
    },
    stone: {
      group: table.g, radius: 7, cam(u) { const l = this.line(1), k = ramp(u, l - 0.02, l + 0.12), a = move(V(0.6, 8.0, 8.8), V(0, 0.7, 0.1), V(-0.2, 7.4, 7.4), V(0, 0.7, 0.1))(u); return { ...a, pos: a.pos.clone().lerp(V(0.9, 4.6, 6.2), k), look: a.look.clone().lerp(V(-0.22, 0.7, 0.0), k) }; }, // down to the three streaks when they are compared
      update(t, u, line) {
        show('stone', t);
        const r = line.word('rub'), n = line.word('needle'), w = n - r, q = [[r - 0.03, r + w * 0.32], [r + w * 0.42, r + w * 0.8], [n - 0.01, line(1) - 0.02]];
        rub(r1, marks[0], rows[0], ramp(u, ...q[0]), u, ...q[0], 1.15, 0.76, true);
        rub(r3, marks[1], rows[1], ramp(u, ...q[1]), u, ...q[1], 1.15, 0.76);
        rub(needle, marks[2], rows[2], ramp(u, ...q[2]), u, ...q[2], -0.5, 0.02);
      },
      notes: [note('Left', V(-1.0, 0.72, rows[0]), (l) => l.word('coins') + 0.02, 1), note('Right', V(-1.0, 0.72, rows[1]), (l) => l.word('needle'), 1), note('Real gold', V(-1.0, 0.72, rows[2]), (l) => l(1) - 0.03, 1),
        note('All the same!', V(0.3, 0.72, -2.2), (l) => l.word('same'), (l) => l.word('thin') - 0.02, { free: true }), note('One of them lies', V(0.3, 0.72, -2.2), (l) => l.word('thin'), 1, { kind: 'bad', free: true })],
    },
    bite: {
      group: shop.g, radius: 4, name: tag, cam: move(V(0.1, 1.6, 3.6), V(0, 1.24, 0), V(0.25, 1.62, 2.9), V(0, 1.36, 0), 40),
      update(t, u, line) {
        const b = line.word('bite'), up = ramp(u, b - 0.16, b), ouch = ramp(u, b + 0.1, b + 0.17);
        // up to the teeth, a bite, then the hand goes to the sore cheek and the head shakes
        const mouth = V(0.05, 1.5, 0.37), cheek = V(0.2, 1.54, 0.12), rest = V(0.34, 1.0, 0.42);
        talk(P, t, { r: rest.lerp(mouth, up).lerp(cheek, ouch), on: 1 - ouch, turn: ouch * 0.16 * Math.sin(t * 9) * (1 - 0.6 * ramp(u, 0.7, 1)), lean: -0.1 * ouch });
        handFake.visible = false; halves.forEach((h) => { h.visible = true; });
        hold(handGold, 'r'); handGold.rotation.x = lerp(Math.PI / 2, 0.12, up); // its edge between the teeth
        const fall = span(u, b + 0.1, b + 0.22), q = fall * fall; // it drops from the teeth onto the counter and lies there
        if (fall) { handGold.position.set(lerp(0.12, 0.2, fall), lerp(1.59, shop.counter + 0.014, q), lerp(0.5, 0.78, Math.sqrt(fall))); handGold.rotation.set(0.12 * (1 - fall), 0, 1.2 * Math.sin(fall * Math.PI)); }
      },
      hits: (l) => [[l.word('bite') + 0.08, 'chisel'], [l.word('bite') + 0.22, 'coins']],
    },
    end: {
      group: shop.g, radius: 4, name: null, cam: near,
      update(t) {
        talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22) });
        handFake.visible = false; handGold.visible = true;
        handGold.position.set(0.2, shop.counter + 0.014, 0.72); handGold.rotation.set(0, 0, 0);
      },
    },
  };
}
