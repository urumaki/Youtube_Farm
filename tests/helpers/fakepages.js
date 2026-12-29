// A render page that builds nothing: the shot plan of timeline.js and no browser, for the tests of the longer Short.
import * as THREE from 'three';
import { makePlan } from '../../src/render/scene/timeline.js';
import { cueOf } from '../../src/render/scene/longPlan.js';

const at = () => new THREE.Vector3();
/** A map that has every id (makePlan only asks for the places it films). */
class Any extends Map { constructor(make) { super([[-1, make()]]); this.make = make; } get() { return this.make(); } has() { return true; } }
const any = (make) => new Any(make);
const items = new Proxy({}, { get: () => ({ focus: at(), lot: { rot: 0, hw: 5, hd: 5 }, toWorld: at }), has: () => true });
const shape = () => ({ x: 0, z: 0, rot: 0, side: 1, W: 8, D: 8, H: 6, matrix: new THREE.Matrix4(), chimneyTop: at(), top: 6, base: 0 });
export const planOf = (state, diff, times = null) => makePlan({ state, diff, times, houses: { shapes: any(shape) }, animated: any(shape), buildings: { items }, castle: { keep: at(), signPos: at(), training: null } });

/** `open` for prepareLong, the shot `lost` with nothing to show; `pages` keeps what was opened. */
export function fakePages(lost = -1) {
  const pages = [];
  const open = async (data) => {
    const plan = planOf(structuredClone(data.state), structuredClone(data.diff), data.times ? structuredClone(data.times) : null);
    const p = { data, closed: false, browser: { close: async () => { p.closed = true; } }, errors: [],
      stats: { clock: plan.clock, cues: plan.targets.map((t, i) => ({ ...cueOf(t), ...(!data.times && i === lost ? { missing: true } : {}) })) } };
    pages.push(p);
    return p;
  };
  return { open, pages };
}
