// "Why did archers carry different arrows?" (src/sim/howto.js, episode 'arrows'): the heads as tall as a man, a shirt of mail and a breastplate
// in slow motion, two arrows followed in flight, and the goose who gave the feathers.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { goose } from '../levels4.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, workshop, bigTable, wood, streams, burst, makeTeller, talk, note } from './kit.js';

/** A broadhead, point up, its socket's foot at the origin: a flat blade with two barbs. About 2.6 tall. */
function broadhead(steel, edge, parent) {
  const g = group(parent), s = new THREE.Shape();
  s.moveTo(0, 2.6); s.quadraticCurveTo(0.62, 1.7, 0.92, 0.55); s.lineTo(0.62, 0.62); s.quadraticCurveTo(0.36, 0.75, 0.17, 0.95); s.lineTo(-0.17, 0.95); s.quadraticCurveTo(-0.36, 0.75, -0.62, 0.62); s.lineTo(-0.92, 0.55); s.quadraticCurveTo(-0.62, 1.7, 0, 2.6);
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.07, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -0.015), steel, g);
  mesh(cylGeo(0.05, 0.19, 2.1, 14).translate(0, 1.05, 0), edge, g);
  return g;
}
/** A bodkin: a long narrow point, square, on a round socket. About 2.9 tall. */
function bodkin(steel, edge, parent) {
  const g = group(parent);
  mesh(new THREE.ConeGeometry(0.21, 1.9, 4).rotateY(Math.PI / 4).translate(0, 1.95, 0), steel, g).material.flatShading = true;
  mesh(cylGeo(0.13, 0.19, 1.05, 14).translate(0, 0.5, 0), edge, g);
  return g;
}
/** The shaft under a head: down from the origin, `l` long. */
const shaft = (M, parent, l = 6) => mesh(cylGeo(0.15, 0.15, l, 14).translate(0, -l / 2, 0), M.wood, parent);

/** An arrow of real proportions lying along +x, its middle at the origin: 3.6 long. */
function arrow(M, steel, parent, { feathers = true } = {}) {
  const g = group(parent), tail = group(g);
  mesh(cylGeo(0.045, 0.045, 3.4, 10).rotateZ(Math.PI / 2), M.wood, g);
  mesh(new THREE.ConeGeometry(0.075, 0.42, 4).rotateZ(-Math.PI / 2).translate(1.86, 0, 0), steel, g);
  if (feathers) for (let k = 0; k < 3; k++) {
    const s = new THREE.Shape(); s.moveTo(-1.62, 0.04); s.lineTo(-1.72, 0.3); s.quadraticCurveTo(-1.3, 0.3, -0.85, 0.04); s.closePath();
    const f = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), k ? M.clothIvory : M.clothRed, tail);
    f.rotation.x = (k * 2 * Math.PI) / 3;
  }
  mesh(cylGeo(0.05, 0.05, 0.1, 10).rotateZ(Math.PI / 2), M.clothRed, g, -0.8);
  return g;
}

export function buildArrows({ M, teller }) {
  const metal = (color, o) => std(color, { roughness: 0.35, metalness: 0.6, envMapIntensity: 3, emissive: color, emissiveIntensity: 0.04, side: THREE.DoubleSide, ...o });
  const steel = metal('#aeb6bf'), dark = metal('#6d747c', { roughness: 0.5 }), ringM = metal('#8b929b');
  const table = bigTable(M, { power: 520 }), props = {};
  const show = (name, t) => { for (const [k, p] of Object.entries(props)) p.visible = k === name; table.update(t); };
  const set = (name) => (props[name] = group(table.g));

  // ---- the heads upright, turning under the lamp
  const askS = set('ask'), a1 = group(askS, -1.15, 1.5, 0), a2 = group(askS, 1.15, 1.5, 0);
  broadhead(steel, dark, a1); bodkin(steel, dark, a2); shaft(M, a1); shaft(M, a2);
  const br = set('broad'), b1 = group(br, 0, 1.6, 0);
  broadhead(steel, dark, b1); shaft(M, b1);
  const bo = set('bodkin'), k1 = group(bo, 0, 1.4, 0);
  bodkin(steel, dark, k1); shaft(M, k1);
  const glint = mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bo);
  glint.castShadow = false;

  // ---- the mail: rings linked row by row, a padded coat behind; the arrow comes from our side
  const flight = (parent) => { const g = group(parent), h = bodkin(steel, dark, g); shaft(M, h, 9); g.rotation.x = -Math.PI / 2; return g; }; // point toward -z, the socket's foot at the origin
  const ml = set('mail'), RX = 0.46, RY = 0.4, C = 11, ROWS = 15, rings = [], hit = [5, 7];
  const ringGeo = new THREE.TorusGeometry(0.34, 0.055, 8, 22), im = new THREE.InstancedMesh(ringGeo, ringM, C * ROWS);
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  ml.add(im);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < C; c++) rings.push({ x: (c - 5 + (r % 2) * 0.5) * RX, y: 2.6 + (r - 7) * RY, r, c });
  const HX = rings[hit[1] * C + hit[0]].x, HY = rings[hit[1] * C + hit[0]].y;
  const broken = mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 22, Math.PI * 1.72).rotateZ(0.44 + Math.PI / 2), ringM, ml);
  const coat = new THREE.PlaneGeometry(5.6, 6.4, 40, 46), coatM = mesh(coat, std('#b9a880', { roughness: 1, side: THREE.DoubleSide }), ml, 0, 2.6, -0.62), coat0 = coat.attributes.position.array.slice();
  const ma = flight(ml), sparks = burst(ml, { at: V(HX, HY, 0.1), n: 30, dir: V(0.2, 0.3, 1), spread: 0.9, speed: 3.4, g: 5, life: 0.9, size: 0.045, key: 'mail' });
  const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = V(1, 1, 1);

  // ---- the plate: a breastplate on a stand; the arrow strikes off its middle and slides away
  const pl = set('plate'), chest = group(pl, 0, 2.75, -0.4);
  // its outline from the waist (v 0) to the neck (v 1): narrow, broad at the breast, cut away for the arms, a dip for the neck
  const W = [[0, 1.12], [0.25, 1.42], [0.5, 1.62], [0.66, 1.5], [0.8, 1.02], [0.92, 0.9], [1, 0.86]];
  const width = (v) => { const i = Math.max(1, W.findIndex(([x]) => x >= v)), [x0, a] = W[i - 1], [x1, b] = W[i]; return lerp(a, b, ease((v - x0) / (x1 - x0))); };
  const skinAt = (v, a, out = 0) => { // a: round the chest, -1..1
    const w = width(v), x = w * Math.sin(a * 1.45), dip = 0.42 * Math.pow(v, 8) * Math.exp(-x * x * 5), y = -1.5 + 3.1 * v - dip;
    const deep = 0.62 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.8)) - 0.25 * v;
    return V(x * (1 + out), y, deep * Math.cos(a * 1.45) * (1 + out) + 0.12 * Math.exp(-x * x * 26));
  };
  const cg = new THREE.PlaneGeometry(1, 1, 56, 44), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) { const o = skinAt(cp.getY(i) + 0.5, cp.getX(i) * 2); cp.setXYZ(i, o.x, o.y, o.z); }
  cg.computeVertexNormals();
  const plateM = metal('#b4bcc6', { roughness: 0.24 });
  mesh(cg, plateM, chest);
  // the rolled rim all round, the skirt of three steel bands, the linen body it stands on
  const rim = (pts) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.055, 8), dark, chest);
  rim(Array.from({ length: 25 }, (_, i) => skinAt(1, i / 12 - 1)));
  for (const e of [-1, 1]) rim(Array.from({ length: 25 }, (_, i) => skinAt(i / 24, e)));
  for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(1.17 + 0.1 * i, 1.3 + 0.1 * i, 0.36, 48, 1, true, -1.35, 2.7).scale(1, 1, 0.68), i % 2 ? plateM : dark, chest, 0, -1.62 - 0.3 * i, 0);
  const linen = std('#7d6f58', { roughness: 1 });
  mesh(new THREE.SphereGeometry(1, 32, 24).scale(1.0, 1.75, 0.5), linen, chest, 0, -0.1, -0.02);
  mesh(cylGeo(0.3, 0.42, 0.7, 20), linen, chest, 0, 1.72, 0);
  mesh(new THREE.SphereGeometry(0.33, 20, 14).scale(1, 0.5, 1), M.woodDark, chest, 0, 2.08, 0);
  mesh(cylGeo(0.12, 0.14, 2.4, 10), M.woodDark, pl, 0, 0.6, -0.6);
  mesh(cylGeo(0.7, 0.8, 0.16, 20), M.woodDark, pl, 0, 0.08, -0.6);
  const pa = flight(pl), P0 = skinAt(0.56, 0.36).add(V(0, 2.75, -0.38)), sparks2 = burst(pl, { at: P0, n: 42, dir: V(1, 0.45, 0.5), spread: 0.55, speed: 5, g: 5, life: 1.0, size: 0.05, key: 'plate' });
  const scratch = mesh(new THREE.PlaneGeometry(0.62, 0.035), new THREE.MeshBasicMaterial({ color: '#4a5058' }), pl);
  scratch.position.copy(P0).add(V(0.2, 0.06, -0.02));
  scratch.rotation.set(0, 0.55, 0.14);
  scratch.castShadow = false;

  // ---- in flight: we ride beside two arrows, the wood runs past
  const air = new THREE.Group(), belt = [0, 1].map(() => { const g = wood(M, { r: 30, tufts: 0, key: 'belt', trees: Array.from({ length: 34 }, (_, i) => [i * 4.7 - 80 + 3 * rand01('belt', i), -20 - 26 * rand01('belt', i, 'z'), 7 + 5 * rand01('belt', i, 'h'), i % 3 ? 'oak' : 'fir']) }); air.add(g); return g; });
  belt[1].children[0].visible = false; // one ground is enough
  const bare = arrow(M, steel, air, { feathers: false }), good = arrow(M, steel, air);
  const AY = [7.7, 5.3], flow = streams(air, { lanes: 7, n: 5, len: 0.12, width: 0.05, color: '#ffffff', opacity: 0.75, path: (k, l) => {
    const x = 4.2 - 8.4 * k, d = l - 3, near = Math.exp(-Math.pow((x + 1.3) / 0.75, 2)); // the air parts round the feathers and swirls behind them
    const wake = clamp01((-1.6 - x) / 0.8);
    return [x, AY[1] + d * 0.17 + Math.sign(d || 1) * 0.2 * near * (Math.abs(d) < 3 ? 1 : 0.4) + wake * 0.09 * Math.sin(x * 9 + l * 2), 0.32];
  } });

  // ---- the fletcher's shop: arrows in barrels and on the wall, a goose who has not forgiven
  const shop = workshop(M, { dress(b, Z) {
    b.add('wood', cylGeo(0.24, 0.2, 0.6, 14), -1.3, 0.3, Z + 0.4);
    for (let i = 0; i < 9; i++) { const x = -1.3 + 0.14 * Math.cos(i * 2.4), z = Z + 0.4 + 0.14 * Math.sin(i * 2.4); b.add('wood', cylGeo(0.012, 0.012, 1.0, 6), x, 0.75, z, 0, 0.04 * Math.sin(i), 0.04 * Math.cos(i)); b.add(i % 2 ? 'clothRed' : 'clothIvory', boxGeo(0.055, 0.17, 0.055), x, 1.17, z, i); }
    for (let i = 0; i < 4; i++) { b.add('wood', cylGeo(0.013, 0.013, 1.1, 6).rotateZ(Math.PI / 2), -0.75, 1.75 + i * 0.16, Z + 0.06); b.add('iron', boxGeo(0.09, 0.05, 0.02), -0.17, 1.75 + i * 0.16, Z + 0.06); b.add('clothIvory', boxGeo(0.16, 0.06, 0.03), -1.22, 1.75 + i * 0.16, Z + 0.06); }
  } });
  const P = makeTeller(M, teller);
  shop.g.add(P.root);
  const mini = (feathers) => { const g = group(shop.g), a = arrow(M, steel, g, { feathers }); a.scale.setScalar(0.24); return g; };
  const hA = mini(true), hB = mini(true);
  for (let i = 0; i < 4; i++) { const a = mini(true); a.position.set(-0.45, shop.counter + 0.02, 0.62 + i * 0.05); a.rotation.y = 0.06 * (i - 1.5); }
  const plume = group(shop.g, 0.55, shop.counter + 0.01, 0.72);
  for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(0.1, 10, 6).scale(1, 0.08, 0.24), M.clothIvory, plume, 0.05 * (i % 3), 0.012 * i, 0.04 * (i % 2)); f.rotation.y = i * 1.3; }
  const GO = goose(M);
  GO.g.scale.setScalar(1.05);
  shop.g.add(GO.g);
  const tag = () => shop.g.localToWorld(V(-0.05, 2.12, 0));
  const hold = (a, side, tilt = 0) => { P.root.updateWorldMatrix(true, true); shop.g.worldToLocal(P[side].hand.getWorldPosition(a.position)); a.position.z += 0.05; a.rotation.set(0, 0, Math.PI / 2 + tilt); };
  const near = move(V(0.35, 1.55, 4.3), V(0, 1.12, 0), V(0.12, 1.5, 3.75), V(0, 1.12, 0), 40);

  return {
    ask: {
      group: table.g, phase: 0.2, radius: 9, cam: move(V(0.6, 3.4, 13.5), V(0, 2.2, 0), V(-0.3, 3.0, 11.6), V(0, 2.3, 0)),
      update(t) { show('ask', t); a1.rotation.y = 0.35 + 0.9 * t; a2.rotation.y = -0.2 - 0.9 * t; },
    },
    teller: {
      group: shop.g, radius: 4, name: tag, cam: near,
      update(t, u) {
        const a = ramp(u, 0.02, 0.2), b = ramp(u, 0.35, 0.55);
        talk(P, t, { r: V(lerp(0.34, 0.42, a), lerp(1.0, 1.3, a), 0.46), l: V(-lerp(0.34, 0.42, b), lerp(1.0, 1.3, b), 0.46) });
        GO.g.visible = false; hA.visible = hB.visible = true;
        hold(hA, 'r', -0.1); hold(hB, 'l', 0.1);
      },
    },
    broad: {
      group: table.g, radius: 8, cam: move(V(1.6, 4.0, 9.6), V(0, 2.7, 0), V(0.2, 3.4, 7.6), V(0, 2.75, 0)),
      update(t, u) { show('broad', t); b1.rotation.y = 0.5 * Math.sin(t * 1.1) - 0.1; },
      notes: [note('Two sharp edges', V(0.75, 3.1, 0.1), 0.3, 0.66), note('Wide cut', V(0, 2.1, 0.1), 0.68, 1, { down: true })],
    },
    bodkin: {
      group: table.g, radius: 8, cam: move(V(-1.6, 3.8, 9.6), V(0, 2.5, 0), V(-0.2, 4.0, 7.0), V(0, 2.95, 0)),
      update(t, u) {
        show('bodkin', t);
        k1.rotation.y = 0.8 * t;
        const f = during(u, 0.62, 0.98, 0.1);
        glint.visible = f > 0; glint.position.set(0, 4.31, 0); glint.scale.setScalar(f * (1.3 + 0.5 * Math.sin(t * 11)));
      },
      notes: [note('One tiny point', V(0, 4.35, 0), 0.62, 1)],
    },
    mail: {
      group: table.g, radius: 8, cam: move(V(3.6, 4.2, 8.6), V(-0.1, 2.6, 0.4), V(2.7, 3.5, 6.1), V(0, 2.6, 0)),
      update(t, u, line, d) {
        show('mail', t);
        const at = 0.42, go = u < at ? lerp(6.5, 3.0, Math.pow(span(u, 0, at), 1)) : 3.0 - 1.5 * ramp(u, at, 0.72); // the foot of the head; the point is 2.9 before it
        ma.position.set(HX, HY, go);
        ma.rotation.y = 0;
        const push = u < at ? 0 : ramp(u, at, 0.55), open = ramp(u, at + 0.08, at + 0.2), shiver = Math.max(0, 1 - span(u, at, at + 0.3));
        rings.forEach((o, i) => {
          const dx = o.x - HX, dy = o.y - HY, r = Math.hypot(dx, dy), near = Math.exp(-r * r * 1.3), first = o.r === hit[1] && o.c === hit[0];
          q.setFromEuler(new THREE.Euler(0, o.r % 2 ? 0.45 : -0.45, 0));
          im.setMatrixAt(i, m4.compose(V(o.x + (r ? (dx / r) * 0.07 * near * open : 0), o.y + (r ? (dy / r) * 0.07 * near * open : 0), -0.42 * near * push + 0.03 * shiver * push * Math.sin(t * 40 + i)), q, first && open > 0 ? V(0, 0, 0) : one));
        });
        im.instanceMatrix.needsUpdate = true;
        broken.visible = open > 0;
        broken.position.set(HX + 0.1 * open, HY - 0.08 * open, -0.3 + 0.25 * open);
        broken.scale.setScalar(1 + 0.35 * open);
        broken.rotation.set(0.5 * open, -0.45, 0.2 * open);
        const a = coat.attributes.position;
        for (let i = 0; i < a.count; i++) { const x = coat0[i * 3], y = coat0[i * 3 + 1], r2 = (x - HX) ** 2 + (y + 2.6 - HY) ** 2; a.setZ(i, 0.05 * Math.cos(x * 7.5) * Math.cos(x * 7.5) - 0.75 * push * Math.exp(-r2 * 2.2)); }
        a.needsUpdate = true; coat.computeVertexNormals();
        sparks.at((u - at - 0.06) * d);
      },
      notes: [note('The ring bursts', V(HX + 0.3, HY + 0.35, 0.2), 0.62, 1)],
      hits: () => [[0.44, 'chisel']],
    },
    plate: {
      group: table.g, radius: 8, cam: move(V(-3.0, 3.9, 9.4), V(0.2, 2.6, 0), V(-2.2, 3.5, 8.0), V(0.4, 2.6, 0)),
      update(t, u, line, d) {
        show('plate', t);
        const at = 0.4, off = span(u, at, 1), foot = pa.children[0];
        // straight in until the point touches; then the point runs along the steel and the arrow turns aside
        const dir = V(0, 0, -1).applyAxisAngle(V(0, 1, 0), -1.32 * ease(Math.min(1, off * 2.4))).add(V(0, 0.35 * ease(off * 2), 0)).normalize();
        const tip = u < at ? P0.clone().add(V(0, 0, lerp(4.2, 0, span(u, 0, at)))) : P0.clone().add(V(5.2 * off, 1.6 * off - 1.6 * off * off, 0.9 * off));
        pa.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
        pa.position.copy(tip).addScaledVector(dir, -2.9);
        foot.rotation.y = t * 2 * off;
        chest.rotation.y = -0.07 * Math.exp(-off * 7) * Math.sin(off * 40) * (u > at ? 1 : 0);
        scratch.visible = u > at + 0.04;
        sparks2.at((u - at) * d);
      },
      notes: [note('It slides off', V(0.7, 3.7, 0.6), 0.52, 1)],
      hits: () => [[0.4, 'anvil']],
    },
    feathers: {
      group: air, indoor: 0, phase: 0.12, radius: 14, cam: move(V(1.2, 6.2, 12.8), V(0, 5.6, 0), V(-0.6, 5.8, 11.4), V(-0.1, 5.5, 0), 44),
      update(t, u) {
        const L = 160, x = (t * 26) % L;
        belt[0].position.x = 80 - x; belt[1].position.x = 80 - x - (x > 80 ? -L : L) * 1;
        const w = ramp(u, 0.1, 0.32), spin = Math.max(0, t - 0.6);
        bare.position.set(0.1 - 0.5 * u + 0.2 * Math.sin(t * 2), AY[0] + 0.25 * Math.sin(t * 3.3) * w, 0);
        bare.rotation.set(0, 0.5 * w * Math.sin(t * 3.1), w * (0.35 * Math.sin(spin * 4) - 2.1 * spin * ramp(u, 0.2, 0.45)));
        good.position.set(0.15 + 0.08 * Math.sin(t * 1.4), AY[1] + 0.05 * Math.sin(t * 2.2), 0);
        good.rotation.set(0, 0, 0.012 * Math.sin(t * 9));
        flow.at(t, 0.9, ramp(u, 0.42, 0.55));
      },
      notes: [note('No feathers', () => V(0, AY[0] + 1.75, 0), 0.12, 1, { kind: 'bad', free: true }), note('Goose feathers', () => V(-0.3, AY[1] - 0.7, 0), 0.42, 1, { kind: 'good', down: true })],
    },
    goose: {
      group: shop.g, radius: 4, name: tag, cam: move(V(0.25, 1.55, 4.1), V(0, 1.12, 0), V(0.35, 1.5, 3.5), V(0.1, 1.14, 0), 40),
      update(t, u) {
        const inn = ramp(u, 0.28, 0.42), peck = u > 0.55 ? Math.pow(Math.max(0, Math.sin((u - 0.55) * 34)), 3) : 0, jump = ramp(u, 0.56, 0.62);
        // the goose comes up at the end of the counter and goes for the hand with the feather
        GO.g.visible = inn > 0;
        GO.g.position.set(lerp(1.4, 0.72, inn), shop.counter - 0.02 + 0.35 * Math.sin(Math.PI * inn), 0.62);
        GO.g.rotation.y = -Math.PI / 2;
        GO.neck.rotation.set(0.1 + 1.0 * peck, 0.12 * Math.sin(t * 6), 0);
        talk(P, t, { r: V(lerp(0.34, 0.1, jump), lerp(1.12, 1.5, jump), lerp(0.46, 0.4, jump)), l: V(-lerp(0.34, 0.2, jump), lerp(1.0, 1.45, jump), 0.4), on: 1 - jump, turn: 0.35 * jump, lean: -0.14 * jump });
        P.root.position.set(-0.2 * jump, 0, -0.12 * jump);
        hA.visible = true; hB.visible = false;
        hold(hA, 'r', -0.1);
      },
    },
    end: {
      group: shop.g, radius: 4, name: null, cam: near,
      update(t) {
        P.root.position.set(0, 0, 0);
        talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22) });
        hA.visible = hB.visible = false;
        GO.g.visible = true; GO.g.position.set(0.5, shop.counter - 0.02, 0.68); GO.g.rotation.y = 0.2; GO.neck.rotation.set(0.12, 0.3 * Math.sin(t * 2), 0);
      },
    },
  };
}
