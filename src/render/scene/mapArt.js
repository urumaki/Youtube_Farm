// The King's map (owner 2026-12-19, src/sim/explore.js): ivory parchment and brown ink, drawn on a canvas that is the texture of
// the sheet in his hands (stories/explore.js). The kingdom stands in the middle with its real wall and river, each zone found has
// its own little drawing and its name, and grey clouds lie over all the rest; over the zone of the day they burn away (`reveal`).
// Laid out on 1080x1920, north up. Nothing of a zone not found is ever drawn, so nothing can show through the clouds.
import { rng } from '../../sim/prng.js';
import { ZONES, LANDS } from '../../sim/explore.js';

const W = 1080, H = 1920;
/** The camera stops this much closer than the whole sheet, its worn edge just out of the frame (stories/explore.js). */
export const CROP = 1.03;
const LEFT = 76, RIGHT = 908; // the writing stays between: the overlay's safe area (overlay.js SAFE) as it falls on the sheet
const INK = '#472a13', RED = '#7c1f12', PAPER = '#efe2c2', SNOW = '#f7f1e1';
const STONE = 'rgba(176,160,132,.75)', GREEN = 'rgba(126,139,74,.5)', BLUE = 'rgba(96,139,150,.6)', EARTH = 'rgba(160,118,66,.4)', ROOF = 'rgba(163,73,43,.75)';

/**
 * Where each zone lies, in shares of the map (y down), all twelve at once: found by trying, so that no name (as wide as Cinzel writes
 * it) touches another name, a drawing, the river or the wall (tests/explore.test.js). The first rows of writing (the day, "Where
 * next?") and the spoken captions stay clear.
 */
export const ZONE_SPOTS = {
  hillvillage: [0.145, 0.267], watchtower: [0.533, 0.304], snowpass: [0.763, 0.271],
  greatforest: [0.733, 0.42], lostcity: [0.772, 0.571], nomads: [0.6985, 0.7025],
  lake: [0.5525, 0.612], fishers: [0.4185, 0.692], millvillage: [0.145, 0.695],
  abbey: [0.243, 0.383], fallenfort: [0.145, 0.501], stones: [0.273, 0.59],
};
const HOME = [0.5, 0.46];

// ------------------------------------------------------------------------------------------------ the fog
const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const CLEAR = { home: { at: [0.5, 0.462], r: 100, w: 30 }, sign: { at: [0.523, 0.548], r: 84, w: 28 }, zone: { r: 108, w: 28 }, event: { r: 74, w: 26 } }; // the town, its name, a zone, a timed event's mark
/** Distance in map pixels, the clearings wider than tall (a name is). */
const away = (x, y, at) => Math.hypot((x - at[0]) * W * 0.5, (y - at[1]) * H * 0.92);
/** The fog round one clearing: 0 in it, 1 outside; `open` 0 is closed, 1 whole. */
const veil = (x, y, at, { r, w }, open = 1) => smooth(0, 1, (away(x, y, at) - (-w + (r + w) * open)) / w);
const oldFog = (x, y, before, event) => before.reduce((f, id) => (ZONE_SPOTS[id] ? Math.min(f, veil(x, y, ZONE_SPOTS[id], CLEAR.zone)) : f), Math.min(veil(x, y, CLEAR.home.at, CLEAR.home), veil(x, y, CLEAR.sign.at, CLEAR.sign), event ? veil(x, y, event, CLEAR.event) : 1));

/** Owner 2026-12-22: with the last zone found every cloud goes, from that zone outwards (`reveal` as below). */
const isWhole = (before, zone) => ZONES.every((z) => z.id === zone || before.includes(z.id));
const rest = (x, y, zone, reveal) => (ZONE_SPOTS[zone] ? veil(x, y, ZONE_SPOTS[zone], { r: 1750, w: 320 }, smooth(0.35, 1, reveal)) : 0);

/** How thick the fog is at a point of the map (shares): 0 none, 1 nothing to be seen; `event`: where a timed event is marked. */
export function fogAt(x, y, { before = [], zone, reveal = 0, event = null }) {
  const f = oldFog(x, y, before, event) * (isWhole(before, zone) ? rest(x, y, zone, reveal) : 1);
  return ZONE_SPOTS[zone] ? Math.min(f, veil(x, y, ZONE_SPOTS[zone], CLEAR.zone, reveal)) : f;
}

// ------------------------------------------------------------------------------------------------ canvas and noise
function layer(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

/** Smooth noise 0..1 over the plane, about one bump a unit, `oct` - 1 finer ones on top. */
function noise(r) {
  const N = 64, v = Float32Array.from({ length: N * N }, () => r.next());
  const at = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy), g = (i, j) => v[((yi + j) & (N - 1)) * N + ((xi + i) & (N - 1))];
    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - w) + (g(0, 1) * (1 - u) + g(1, 1) * u) * w;
  };
  return (x, y, oct = 1) => {
    let s = 0, a = 1, t = 0;
    for (let k = 0; k < oct; k++) { s += a * at(x + k * 17.3, y + k * 9.1); t += a; a *= 0.5; x *= 2; y *= 2; }
    return s / t;
  };
}

/** A canvas filled pixel by pixel: `at(x, y)` in map pixels gives [r, g, b, alpha 0..1]; it covers (x0, y0) by sw x sh of the map. */
function pixels(w, h, at, x0 = 0, y0 = 0, sw = W, sh = H) {
  const [c, g] = layer(w, h), img = g.createImageData(w, h);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const p = at(x0 + ((k + 0.5) * sw) / w, y0 + ((j + 0.5) * sh) / h);
    img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2]; img.data[i + 3] = p[3] * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ------------------------------------------------------------------------------------------------ the pen
/** A quill on `ctx` with its origin at (ox, oy), `k` its scale: lines that tremble and swell a little, washes that miss them by a hair. */
function pen(ctx, r, ox = 0, oy = 0, k = 1) {
  const P = {
    line(pts, w = 3, color = INK) {
      let dx = 0, dy = 0;
      const path = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.round((Math.hypot(bx - ax, by - ay) * k) / 7));
        for (let j = i ? 1 : 0; j <= n; j++) {
          dx = dx * 0.7 + r.float(-0.55, 0.55); dy = dy * 0.7 + r.float(-0.55, 0.55);
          path.push([ox + (ax + ((bx - ax) * j) / n) * k + dx, oy + (ay + ((by - ay) * j) / n) * k + dy]);
        }
      }
      ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
      let press = r.float(0.8, 1.15);
      for (let i = 0; i < path.length - 1; i++) {
        press = Math.max(0.65, Math.min(1.3, press + r.float(-0.12, 0.12)));
        ctx.lineWidth = w * press;
        ctx.beginPath(); ctx.moveTo(...path[i]); ctx.lineTo(...path[i + 1]); ctx.stroke();
      }
      return P;
    },
    wash(pts, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](ox + x * k + r.float(-0.8, 0.8), oy + y * k + r.float(-0.8, 0.8)));
      ctx.closePath(); ctx.fill();
      return P;
    },
    /** Paper first (it stands before what is behind it), then the colour, then the outline. */
    shape(pts, color, w = 3) {
      P.wash(pts, PAPER);
      if (color) P.wash(pts, color);
      return P.line([...pts, pts[0]], w);
    },
    /** n short strokes (dx, dy) from the line (x0, y0)-(x1, y1). */
    hatch(x0, y0, x1, y1, n, dx, dy, w = 1.6) {
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0, l = r.float(0.65, 1), x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
        P.line([[x, y], [x + dx * l, y + dy * l]], w);
      }
      return P;
    },
  };
  return P;
}
/** Points of an arc (degrees, 0 right, 90 down), rx by ry. */
const arc = (x, y, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
/** The outline of a crown of leaves: `n` bumps of `b` round (x, y), rx by ry. */
const crown = (x, y, rx, ry, b, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 360 - 90, q = (a * Math.PI) / 180; return arc(x + Math.cos(q) * rx, y + Math.sin(q) * ry, b, b, a - 72, a + 72, 5); }).flat();

function hill(p, x, y, w, h) {
  const top = arc(x, y, w / 2, h, 180, 360);
  p.wash(top, PAPER).wash(top, GREEN).line(top, 2.6);
  p.hatch(x + w * 0.16, y - h * 0.86, x + w * 0.42, y - h * 0.42, 5, w * 0.03, h * 0.34);
}
function tree(p, x, y, s) {
  p.line([[x, y], [x, y - s * 0.45]], 2.6);
  p.shape(crown(x, y - s * 0.78, s * 0.26, s * 0.26, s * 0.17, 7), GREEN, 2.2);
  p.hatch(x + s * 0.08, y - s * 0.95, x + s * 0.26, y - s * 0.68, 3, -s * 0.06, s * 0.16, 1.5);
}
function fir(p, x, y, s) {
  p.line([[x, y], [x, y - s * 0.2]], 2.4);
  p.shape([[x, y - s * 1.1], [x + s * 0.17, y - s * 0.7], [x + s * 0.1, y - s * 0.7], [x + s * 0.26, y - s * 0.18], [x - s * 0.26, y - s * 0.18], [x - s * 0.1, y - s * 0.7], [x - s * 0.17, y - s * 0.7]], GREEN, 2.2);
  p.hatch(x + s * 0.03, y - s * 0.8, x + s * 0.1, y - s * 0.32, 4, s * 0.07, s * 0.07, 1.4);
}
function peak(p, x, y, w, h, lean = 0.06) { // a mountain, snow on its head, hatched on the side away from the sun
  const t = [x + w * lean, y - h];
  p.shape([[x - w / 2, y], [x - w * 0.3, y - h * 0.42], [x - w * 0.2, y - h * 0.5], t, [x + w * 0.22, y - h * 0.58], [x + w * 0.3, y - h * 0.44], [x + w / 2, y]], 'rgba(170,158,140,.45)', 3);
  p.wash([t, [x - w * 0.13, y - h * 0.62], [x - w * 0.05, y - h * 0.56], [x + w * 0.02, y - h * 0.66], [x + w * 0.1, y - h * 0.55], [x + w * 0.2, y - h * 0.64]], SNOW);
  p.line([t, [x + w * 0.1, y - h * 0.72], [x + w * 0.03, y - h * 0.5], [x + w * 0.12, y - h * 0.24], [x + w * 0.08, y]], 2);
  p.hatch(x + w * 0.14, y - h * 0.6, x + w * 0.42, y - h * 0.16, 8, -w * 0.07, h * 0.15, 1.6);
}
const wave = (p, x, y, w) => p.line(Array.from({ length: 9 }, (_, i) => [x + (w * i) / 8, y + (i % 2 ? -2.6 : 1.4)]), 2);
const boat = (p, x, y, s) => p.shape([[x - s, y - s * 0.3], [x - s * 0.7, y + s * 0.12], [x + s * 0.65, y + s * 0.12], [x + s, y - s * 0.36], [x + s * 0.5, y - s * 0.18], [x - s * 0.5, y - s * 0.16]], EARTH, 2.6);
const smoke = (p, x, y, h) => p.line(Array.from({ length: 12 }, (_, i) => [x + Math.sin(i * 0.95) * (2 + i * 0.75), y - (h * i) / 11]), 2, 'rgba(71,42,19,.65)');
const grass = (p, r, n, y0, y1) => { for (let i = 0; i < n; i++) { const x = r.float(-104, 104), y = r.float(y0, y1); p.line([[x - 3, y - 7], [x, y], [x + 3, y - 8]], 1.6); } };
function hut(p, x, y, w, h, roof = EARTH) {
  p.shape([[x - w / 2, y], [x - w / 2, y - h * 0.45], [x + w / 2, y - h * 0.45], [x + w / 2, y]], null, 2.4);
  p.shape([[x - w * 0.62, y - h * 0.42], [x - w * 0.36, y - h], [x + w * 0.36, y - h], [x + w * 0.62, y - h * 0.42]], roof, 2.4);
  p.shape([[x - w * 0.12, y], [x - w * 0.12, y - h * 0.28], [x + w * 0.1, y - h * 0.28], [x + w * 0.1, y]], INK, 1.5);
  p.hatch(x - w * 0.3, y - h * 0.9, x + w * 0.34, y - h * 0.9, 5, 0, h * 0.34, 1.3);
}

// ------------------------------------------------------------------------------------------------ the zones' drawings
// each about 230 wide and 130 tall, standing on y = 0 round x = 0
const DRAWINGS = {
  watchtower(p) {
    hill(p, -62, 4, 130, 40); hill(p, 64, 6, 108, 34);
    p.shape([[-70, 8], [-34, -22], [-8, -30], [30, -27], [64, 8]], GREEN, 3);
    // the tower: whole on the left, broken down on the right, its stones on the ground
    p.shape([[-27, -24], [-23, -112], [-28, -112], [-28, -128], [-17, -128], [-17, -120], [-8, -120], [-8, -129], [1, -126], [4, -112], [12, -106], [14, -88], [23, -80], [27, -24]], STONE, 3.2);
    for (const [x, y, w] of [[-18, -98, 12], [2, -90, 10], [-16, -72, 10], [6, -66, 14], [-18, -44, 13], [8, -40, 11]]) p.line([[x, y], [x + w, y]], 1.6);
    p.shape([[-7, -24], [-7, -40], [0, -47], [7, -40], [7, -24]], INK, 1.6);
    p.line([[-5, -84], [-5, -97]], 4.5);
    p.hatch(15, -84, 23, -32, 9, -9, 5);
    p.line([[-22, -128], [-22, -164]], 3); // the old banner
    p.shape([[-21, -163], [18, -158], [8, -150], [20, -140], [-21, -143]], ROOF, 2.4);
    for (const [x, y, s] of [[42, 0, 9], [56, 4, 7], [34, 6, 6]]) p.shape([[x - s, y], [x - s * 0.8, y - s], [x + s * 0.6, y - s * 1.2], [x + s, y]], STONE, 2);
    fir(p, -88, 8, 40); fir(p, 92, 10, 36);
  },
  snowpass(p, r) {
    peak(p, 0, -34, 120, 74);
    peak(p, -66, 4, 130, 142, 0.05); peak(p, 70, 6, 124, 126, -0.02);
    p.wash([[-34, 8], [-14, -24], [-2, -38], [8, -38], [14, -22], [44, 8]], SNOW);
    p.line([[-16, 12], [-2, 0], [-10, -12], [4, -22], [2, -34]], 2.4); // the way up
    // the shrine, half in the snow
    p.shape([[14, -2], [14, -22], [34, -22], [34, -2]], STONE, 2.4);
    p.shape([[9, -20], [24, -38], [39, -20]], ROOF, 2.4);
    p.line([[24, -38], [24, -52]], 2.4).line([[19, -47], [29, -47]], 2.4);
    p.wash(arc(24, 2, 20, 9, 180, 360), SNOW).line(arc(24, 2, 20, 9, 180, 360), 1.8);
    for (let i = 0; i < 8; i++) { const x = r.float(-105, 100), y = r.float(6, 14); p.line([[x, y], [x + 8, y - 2]], 1.8); }
  },
  greatforest(p, r) {
    for (const [x, y, s] of [[-92, -22, 50], [-58, -34, 48], [62, -34, 50], [96, -20, 48], [-108, 6, 50], [108, 8, 50]]) (r.chance(0.35) ? fir : tree)(p, x, y, s);
    // the great oak
    p.shape([[-34, 8], [-18, -8], [-16, -46], [-34, -62], [-26, -66], [0, -52], [24, -68], [33, -63], [16, -46], [18, -8], [36, 8], [12, 2], [0, 8], [-12, 2]], EARTH, 3);
    p.hatch(-8, -40, -8, -4, 4, 5, 7, 1.6).hatch(8, -42, 9, -4, 5, 4, 8, 1.6);
    p.shape(crown(0, -92, 58, 34, 19, 12), GREEN, 3);
    for (let i = 0; i < 11; i++) p.line(arc(r.float(-50, 44), -92 + r.float(-28, 26), 11, 8, 200, 345, 6), 1.8);
    p.hatch(38, -104, 66, -82, 6, -8, 12, 1.6);
    tree(p, -66, 12, 46); tree(p, 70, 13, 44);
  },
  nomads(p) {
    hill(p, 0, -20, 210, 26);
    const tent = (x, y, s, cloth) => { // a round felt tent: a low wall, a dome, a band of cloth
      p.shape([[x - s, y], [x - s, y - s * 0.6], ...arc(x, y - s * 0.6, s, s * 0.62, 180, 360, 12), [x + s, y]], 'rgba(214,190,140,.55)', 2.8);
      p.wash([[x - s, y - s * 0.46], [x - s, y - s * 0.64], [x + s, y - s * 0.64], [x + s, y - s * 0.46]], cloth);
      for (const h of [0.46, 0.64]) p.line([[x - s, y - s * h], [x + s, y - s * h]], 2);
      for (const f of [-0.5, 0, 0.5]) p.line([[x + f * s * 0.4, y - s * 1.2], [x + f * s * 1.5, y - s * 0.68]], 1.6);
      p.shape([[x - s * 0.22, y], [x - s * 0.22, y - s * 0.44], [x + s * 0.2, y - s * 0.44], [x + s * 0.2, y]], ROOF, 2);
    };
    tent(-58, -18, 30, ROOF); tent(52, -20, 32, BLUE); tent(-6, 8, 40, ROOF);
    smoke(p, -6, -42, 62); smoke(p, 52, -60, 48);
    // a horse grazing
    p.shape([[62, 8], [63, -8], [60, -20], [66, -27], [90, -27], [96, -20], [106, -8], [112, -7], [110, -1], [102, -2], [93, -12], [91, 8], [87, 8], [87, -9], [69, -10], [67, 8]], EARTH, 2.4);
    p.line([[60, -22], [54, -8]], 2.4);
  },
  lake(p, r) {
    for (const x of [-92, -60, 66, 98]) fir(p, x, -56 + Math.abs(x) * 0.08, 36);
    p.shape(arc(0, -28, 108, 34, 0, 360, 36).map(([x, y], i) => [x + Math.sin(i * 1.7) * 5, y + Math.cos(i * 2.3) * 3]).slice(0, -1), BLUE, 3.2);
    p.line(arc(0, -28, 98, 27, 20, 160, 16), 1.5);
    for (const [x, y, w] of [[-72, -36, 34], [-30, -48, 30], [26, -42, 40], [-48, -18, 38], [8, -14, 34], [58, -24, 28]]) wave(p, x, y, w);
    boat(p, 62, 8, 26); // the old boat drawn up on the shore
    p.line([[44, 2], [82, -14]], 2.2);
    for (const x of [-98, -92, -86, -80]) p.line([[x, 4], [x + r.float(-4, 4), -22]], 2.2).line([[x, -22], [x + 1, -15]], 5);
  },
  fishers(p) {
    p.wash([[-112, -6], [112, -10], [112, 16], [-112, 16]], BLUE);
    p.line([[-114, -8], [-60, -4], [0, -10], [58, -5], [114, -11]], 3);
    hut(p, -74, -10, 46, 56); hut(p, -22, -18, 50, 64, ROOF); hut(p, 34, -12, 44, 52);
    smoke(p, -12, -82, 40);
    // the nets drying on poles
    p.line([[66, -8], [66, -50]], 2.8).line([[108, -12], [108, -54]], 2.8);
    p.line([[66, -48], [87, -38], [108, -51]], 2.2);
    for (let i = 0; i <= 5; i++) { const x = 66 + i * 8.4; p.line([[x, -46 + Math.sin((i / 5) * Math.PI) * 9], [x, -14]], 1.3); }
    for (const y of [-36, -27, -18]) p.line([[66, y], [87, y + 7], [108, y - 2]], 1.3);
    wave(p, -104, 6, 40); wave(p, 50, 8, 46); boat(p, -6, 10, 25);
  },
  stones(p, r) {
    p.wash(arc(0, -16, 112, 32, 0, 360, 24), GREEN);
    p.line(arc(0, -16, 112, 32, 20, 160, 18), 1.8);
    const stone = (x, y, w, h, t = 0) => {
      p.shape([[x - w / 2, y], [x - w * 0.46 + t, y - h * 0.8], [x - w * 0.2 + t, y - h], [x + w * 0.3 + t, y - h * 0.95], [x + w * 0.48 + t * 0.5, y - h * 0.5], [x + w / 2, y]], STONE, 2.8);
      p.hatch(x + w * 0.24 + t * 0.5, y - h * 0.82, x + w * 0.36, y - h * 0.15, 5, -w * 0.22, h * 0.06, 1.5);
    };
    stone(-38, -34, 17, 44); stone(0, -38, 18, 48); stone(38, -34, 17, 42, 2);
    stone(-78, -22, 20, 56, -2); stone(80, -22, 20, 52, 3);
    stone(-58, 2, 23, 74); stone(-20, 6, 23, 76); // two with a lintel over them
    p.shape([[-76, -72], [-74, -88], [-4, -86], [-3, -70]], STONE, 2.8).hatch(-68, -74, -12, -72, 9, 4, -8, 1.4);
    stone(28, 6, 22, 70, 5);
    p.shape([[50, 10], [54, -4], [96, -8], [102, 6]], STONE, 2.8); // one fallen
    grass(p, r, 12, 6, 14);
  },
  abbey(p, r) {
    const pointed = (x, y, w, h) => [[x - w / 2, y], [x - w / 2, y - h * 0.55], [x - w * 0.3, y - h * 0.84], [x, y - h], [x + w * 0.3, y - h * 0.84], [x + w / 2, y - h * 0.55], [x + w / 2, y]];
    // the west front, its gable broken, and the arches of the nave going down to one last pillar
    p.shape([[-100, 4], [-100, -112], [-94, -112], [-94, -128], [-86, -134], [-78, -128], [-78, -108], [-58, -136], [-46, -124], [-40, -130], [-26, -100], [-22, -104], [-16, -84], [0, -78], [14, -84], [30, -74], [50, -78], [62, -66], [72, -70], [78, -52], [78, 4]], STONE, 3);
    p.shape(pointed(-58, 4, 30, 58), INK, 2.4);
    p.shape(arc(-58, -84, 14, 14, 0, 340, 18), null, 2.4).line([[-58, -98], [-58, -70]], 1.8).line([[-72, -84], [-44, -84]], 1.8);
    for (const x of [-6, 28, 60]) p.shape(pointed(x, 4, 24, 58 - x * 0.08), null, 2.6);
    p.shape([[94, 6], [95, -36], [100, -42], [108, -34], [108, 6]], STONE, 2.6);
    p.hatch(-98, -100, -98, -8, 10, 9, 4, 1.5);
    for (const [x, y, n] of [[-84, -70, 9], [12, -62, 7], [76, -48, 7]]) for (let i = 0; i < n; i++) { // ivy
      const q = [x + r.float(-9, 9), y + i * 8 + r.float(-3, 3)];
      p.wash(arc(...q, 5, 4, 0, 360, 7), 'rgba(96,112,50,.85)').line(arc(...q, 5, 4, 180, 330, 4), 1.4);
    }
    p.shape([[8, 14], [13, 8], [15, -6], [24, -11], [33, -6], [35, 8], [40, 14]], 'rgba(176,130,52,.7)', 2.6); // the bell in the grass
    grass(p, r, 12, 10, 17);
  },
  hillvillage(p, r) {
    // a green hill in steps, stone huts with grass roofs up it
    p.shape([[-112, 10], [-96, -14], [-60, -30], [-30, -62], [8, -76], [44, -60], [70, -30], [100, -12], [112, 10]], GREEN, 3);
    p.hatch(60, -36, 96, -8, 6, -7, 11, 1.5).hatch(22, -66, 46, -50, 4, -5, 9, 1.5);
    const home = (x, y, s) => {
      p.shape([[x - s, y], [x - s, y - s * 0.8], [x + s, y - s * 0.8], [x + s, y]], STONE, 2.4);
      p.shape([[x - s * 1.3, y - s * 0.7], [x - s * 0.8, y - s * 1.75], [x + s * 0.8, y - s * 1.75], [x + s * 1.3, y - s * 0.7]], 'rgba(112,132,58,.85)', 2.6);
      p.shape([[x - s * 0.28, y], [x - s * 0.28, y - s * 0.62], [x + s * 0.24, y - s * 0.62], [x + s * 0.24, y]], INK, 1.5);
      p.hatch(x - s * 0.7, y - s * 1.6, x + s * 0.8, y - s * 1.6, 5, 0, s * 0.6, 1.3);
    };
    home(6, -64, 17); smoke(p, 16, -96, 30);
    home(-46, -24, 20); home(44, -20, 21); home(-4, 6, 23);
    for (const [x, y] of [[-88, 2], [-62, 8], [82, 4]]) { // sheep
      p.shape(crown(x, y - 8, 7, 4, 4.5, 7), null, 1.9).shape(arc(x - 11, y - 8, 3.6, 4, 0, 360, 8), INK, 1.5);
      p.line([[x - 4, y - 2], [x - 4, y + 4]], 2).line([[x + 5, y - 2], [x + 5, y + 4]], 2);
    }
    grass(p, r, 5, 12, 16);
  },
  lostcity(p, r) {
    p.shape([[-112, 10], [-104, 0], [104, 0], [112, 10]], STONE, 2.4).line([[-100, 0], [-92, -8], [92, -8], [100, 0]], 2.2);
    const column = (x, h, whole) => {
      p.shape([[x - 9, -8], [x - 8, -h], ...(whole ? [] : [[x - 3, -h - 7], [x + 2, -h - 1]]), [x + 8, -h - (whole ? 0 : 4)], [x + 9, -8]], STONE, 2.6);
      p.line([[x - 2, -12], [x - 2, -h + 4]], 1.4).line([[x + 4, -12], [x + 4, -h + 4]], 1.4).shape([[x - 13, -6], [x - 13, -13], [x + 13, -13], [x + 13, -6]], STONE, 2.2);
      if (whole) p.shape([[x - 13, -h + 1], [x - 15, -h - 9], [x + 15, -h - 9], [x + 13, -h + 1]], STONE, 2.4);
    };
    // two columns still under their beam, one broken; half an arch
    column(-86, 86, true); column(-46, 86, true); column(-8, 44);
    p.shape([[-106, -95], [-106, -110], [-24, -110], [-30, -102], [-26, -95]], STONE, 2.8);
    p.shape([[20, -8], [20, -74], ...arc(58, -74, 38, 42, 180, 285, 9), [64, -100], ...arc(58, -74, 20, 23, 275, 180, 7), [38, -8]], STONE, 2.8);
    for (const a of [195, 225, 255]) { const q = (a * Math.PI) / 180; p.line([[58 + 20 * Math.cos(q), -74 + 23 * Math.sin(q)], [58 + 38 * Math.cos(q), -74 + 42 * Math.sin(q)]], 1.6); }
    // the great stone head lying before it
    p.shape([[58, 14], [56, -4], [50, -18], [56, -34], [72, -42], [90, -38], [100, -24], [99, -8], [92, 6], [84, 14]], PAPER, 3).wash([[58, 14], [56, -4], [50, -18], [56, -34], [72, -42], [90, -38], [100, -24], [99, -8], [92, 6], [84, 14]], STONE);
    for (const [x, y] of [[58, -36], [68, -42], [79, -43], [90, -38], [98, -29]]) p.shape(arc(x, y, 6, 6, 0, 360, 9), STONE, 1.9);
    p.line([[60, -17], [70, -18]], 3).line([[80, -18], [91, -17]], 3).line([[75, -20], [73, -6], [79, -5]], 2.2).line([[66, 3], [85, 3]], 2.4);
    for (const [x, y, n] of [[-96, -92, 7], [26, -84, 8]]) for (let i = 0; i < n; i++) p.wash(arc(x + r.float(-7, 7), y + i * 8, 5, 4, 0, 360, 7), 'rgba(96,112,50,.9)'); // ivy
    grass(p, r, 6, 13, 17);
  },
  millvillage(p, r) {
    const mill = (x, y, s, a0) => {
      p.shape([[x - s * 0.46, y], [x - s * 0.3, y - s * 1.2], [x + s * 0.3, y - s * 1.2], [x + s * 0.46, y]], 'rgba(240,232,210,.9)', 2.8);
      p.shape([[x - s * 0.38, y - s * 1.17], [x, y - s * 1.6], [x + s * 0.38, y - s * 1.17]], ROOF, 2.6);
      p.shape([[x - s * 0.12, y], [x - s * 0.12, y - s * 0.34], [x + s * 0.12, y - s * 0.34], [x + s * 0.12, y]], INK, 1.5);
      p.hatch(x + s * 0.28, y - s * 1.1, x + s * 0.4, y - s * 0.1, 7, -s * 0.12, s * 0.05, 1.4);
      const cx = x, cy = y - s * 1.24;
      for (let k = 0; k < 4; k++) {
        const a = ((a0 + k * 90) * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], at = (l, w) => [cx + d[0] * l * s + n[0] * w * s, cy + d[1] * l * s + n[1] * w * s];
        p.shape([at(0.28, 0), at(1, 0), at(1, 0.24), at(0.28, 0.24)], PAPER, 2).line([at(0, 0), at(1.02, 0)], 2.8);
        for (const l of [0.5, 0.75]) p.line([at(l, 0), at(l, 0.24)], 1.4);
      }
    };
    hill(p, 10, 4, 216, 34);
    mill(64, 0, 50, 28); mill(-60, -4, 58, 12);
    hut(p, 8, 2, 46, 44, ROOF);
    // the wheat before them
    const wheat = [[-112, 18], [-108, 2], [108, 2], [112, 18]];
    p.wash(wheat, PAPER).wash(wheat, 'rgba(214,168,62,.75)');
    for (let i = 0; i < 27; i++) { const x = -106 + i * 8.2 + r.float(-2, 2); p.line([[x, 17], [x + r.float(-2, 2), 1]], 1.6).line([[x - 2, 5], [x, 0], [x + 3, 5]], 1.6); }
  },
  fallenfort(p, r) {
    p.shape([[-114, 12], [-84, -20], [-50, -30], [50, -30], [84, -20], [114, 12]], EARTH, 3);
    p.hatch(-70, -22, 80, -20, 11, 3, 14, 1.5);
    const stake = (x, h, lean = 0, w = 11) => p.shape([[x - w / 2, -22], [x - w / 2 + lean, -22 - h], [x + lean, -34 - h], [x + w / 2 + lean, -22 - h], [x + w / 2, -22]], 'rgba(92,70,50,.85)', 2.3);
    for (const [x, h, l] of [[-88, 34, -9], [-74, 50, -4], [-60, 46, 2], [60, 40, 0], [74, 52, 5], [88, 26, 12]]) stake(x, h, l);
    // the gate, its beam slipped, one leaf hanging; a torn flag
    stake(-36, 84, -2, 14); stake(38, 62, 2, 14);
    p.shape([[-46, -96], [-44, -108], [52, -82], [50, -70]], 'rgba(92,70,50,.85)', 2.6);
    p.shape([[-28, -20], [-28, -74], [-4, -66], [-8, -14]], 'rgba(120,92,62,.8)', 2.4).line([[-20, -22], [-20, -70]], 1.5).line([[-12, -18], [-12, -67]], 1.5);
    p.line([[-38, -116], [-38, -150]], 2.8).shape([[-37, -149], [2, -146], [-8, -138], [3, -128], [-37, -126]], ROOF, 2.4);
    for (const [x, y, s] of [[18, -8, 13], [-58, 2, 11], [66, 2, 10]]) p.shape(arc(x, y, s, s * 0.82, 0, 360, 14), ROOF, 2.4).shape(arc(x, y, s * 0.3, s * 0.26, 0, 360, 8), STONE, 1.8); // shields
    grass(p, r, 7, 13, 17);
  },
};

const DRAWN = 0.74; // how large the drawings stand on the sheet
/** A zone's drawing and, under it, its name on two lines ("The Old / Watchtower"). */
export function drawZone(ctx, id, name, seed) {
  const r = rng(seed, 'map', id), x = ZONE_SPOTS[id][0] * W, y = ZONE_SPOTS[id][1] * H;
  DRAWINGS[id](pen(ctx, r, x, y, DRAWN), r);
  const cut = name.lastIndexOf(' ');
  write(ctx, [name.slice(0, cut), name.slice(cut + 1)], x, y + 49, 44);
}

/** Lines of lettering centred on x, the first one's foot at y, kept inside the safe area, a halo of paper round them. */
function write(ctx, lines, x, y, px, color = INK) {
  ctx.font = `700 ${px}px Cinzel, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const half = Math.max(...lines.map((l) => ctx.measureText(l).width)) / 2 + 4;
  const cx = Math.max(LEFT + half, Math.min(RIGHT - half, x));
  lines.forEach((l, i) => {
    const ly = y + i * px * 0.98;
    ctx.strokeStyle = 'rgba(239,226,194,.82)'; ctx.lineWidth = 11; ctx.strokeText(l, cx, ly);
    ctx.fillStyle = color; ctx.fillText(l, cx, ly);
  });
}

// the timed events' marks (owner 2026-12-19): about 90 wide and 60 tall, in bright colours, so they are not taken for a place
const BRIGHT = { red: 'rgba(190,44,32,.88)', gold: 'rgba(222,164,44,.9)', steel: 'rgba(128,146,166,.85)' };
const EVENTS = {
  passing: ['Caravan', (p) => { // a covered wagon
    p.shape([[-38, -20], [-38, -34], ...arc(0, -34, 38, 25, 180, 360, 12), [38, -20]], BRIGHT.red, 3);
    for (const x of [-18, 0, 18]) p.line([[x, -22], [x, -34 - 25 * Math.sqrt(1 - (x / 38) ** 2)]], 2);
    p.shape([[-42, -20], [-40, -9], [40, -9], [42, -20]], EARTH, 3).line([[40, -13], [60, -5]], 3.4);
    for (const x of [-23, 23]) { p.shape(arc(x, -5, 11, 11, 0, 360, 16), BRIGHT.gold, 3); p.line([[x - 9, -5], [x + 9, -5]], 1.8).line([[x, -14], [x, 4]], 1.8); }
  }],
  traders: ['Traders', (p) => { // a striped awning over a heap of goods
    for (const x of [-38, 38]) p.line([[x, 4], [x, -40]], 3.6);
    for (let i = 0; i < 6; i++) { // its stripes, each with a round foot
      const a = -48 + i * 16, t = (x) => x * 0.74;
      p.shape([[t(a), -58], [a, -32], ...arc(a + 8, -32, 8, 8, 180, 0, 5), [a + 16, -32], [t(a + 16), -58]], i % 2 ? null : BRIGHT.red, 2.4);
    }
    p.shape(arc(-14, 4, 13, 13, 180, 360, 8), BRIGHT.gold, 2.4).shape([[4, 4], [4, -13], [26, -13], [26, 4]], BLUE, 2.4);
  }],
  banditcamp: ['Bandits', (p) => { // two swords crossed
    for (const s of [-1, 1]) {
      const at = (along, side) => { const c = Math.SQRT1_2; return [s * (along * c + side * c), -28 - along * c + side * c]; };
      p.shape([at(-14, -4), at(36, -4), at(45, 0), at(36, 4), at(-14, 4)], BRIGHT.steel, 2.8).line([at(-12, 0), at(34, 0)], 1.4);
      p.shape([at(-18, -13), at(-13, -13), at(-13, 13), at(-18, 13)], BRIGHT.gold, 2.6).shape([at(-33, -4), at(-18, -4), at(-18, 4), at(-33, 4)], BRIGHT.red, 2.4);
    }
  }],
};
/** What drawing `draw` would put on the sheet: its letters' boxes and points along its lines; nothing is drawn, `ctx` only measures. */
function traceOf(ctx, draw) {
  const words = [], ink = [], note = { font: '', measureText: (t) => { ctx.font = note.font; return ctx.measureText(t); } };
  let at = null;
  const to = (x, y) => { // (a point every few pixels)
    const n = Math.max(1, Math.ceil(Math.hypot(x - at[0], y - at[1]) / 6));
    for (let i = 1; i <= n; i++) ink.push([at[0] + ((x - at[0]) * i) / n, at[1] + ((y - at[1]) * i) / n]);
    at = [x, y];
  };
  draw(Object.assign(note, {
    beginPath() {}, closePath() {}, stroke() {}, fill() {}, strokeText() {}, moveTo(x, y) { ink.push(at = [x, y]); }, lineTo: to,
    fillText(t, x, y) { const px = parseFloat(note.font.match(/([\d.]+)px/)[1]), half = note.measureText(t).width / 2; words.push([x - half, y - px * 0.74, x + half, y]); },
  }));
  return { words, ink };
}
/**
 * Where the mark of an event near the zone `near` goes (shares of the map): as close as it can be to the middle of the way there from the
 * kingdom, its drawing and its word on no name, no drawing, not on the river (`water`) nor the wall (`ring`). `shown`: the zones on the map.
 * On a full map that may leave it beside another zone (owner 2026-12-20: "Bandits" stood next to The Fallen Fort, the camp was elsewhere):
 * then it is a seal on the drawing of `near` itself, without the word: [x, y, true].
 */
export function eventSpot(ctx, near, shown, seed, water, ring) {
  const zones = ZONES.filter((z) => shown.includes(z.id)).map((z) => traceOf(ctx, (c) => drawZone(c, z.id, z.name, seed)));
  const path = (pts) => traceOf(ctx, (c) => pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q))).ink;
  const sign = [CLEAR.sign.at[0] * W, CLEAR.sign.at[1] * H], words = [...zones.flatMap((z) => z.words), [sign[0] - 180, sign[1] - 24, sign[0] + 180, sign[1] + 18]];
  const ink = [...zones.flatMap((z) => z.ink), ...path(water), ...path(ring)];
  const home = [HOME[0] * W, HOME[1] * H], zone = [ZONE_SPOTS[near][0] * W, ZONE_SPOTS[near][1] * H], mid = [0, 1].map((k) => home[k] + (zone[k] - home[k]) * 0.62);
  const others = shown.filter((id) => id !== near).map((id) => [ZONE_SPOTS[id][0] * W, ZONE_SPOTS[id][1] * H]);
  const spots = []; // (only where `near` is the closest zone)
  for (let x = 176; x <= 808; x += 6) for (let y = 480; y <= 1450; y += 6) if (others.every((o) => Math.hypot(x - o[0], y - o[1]) > 1.1 * Math.hypot(x - zone[0], y - zone[1]))) spots.push([x, y, Math.hypot(x - mid[0], y - mid[1]) + 0.5 * Math.hypot(x - zone[0], y - zone[1])]);
  spots.sort((a, b) => a[2] - b[2]);
  const free = (x, y, gap) => [[-60, -62, 62, 8], [-98, 8, 98, 44]].every(([x0, y0, x1, y1]) => { // the drawing, the word
    const b = [x + x0 - gap, y + y0 - gap, x + x1 + gap, y + y1 + gap];
    return !words.some((o) => o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1]) && !ink.some((q) => q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]);
  });
  // (room to spare, or a narrower place when it is much nearer)
  const best = [10, 5, 1].map((gap) => { const q = spots.find((p) => free(p[0], p[1], gap)); return q && [q[0] / W, q[1] / H, q[2] + (10 - gap) * 12]; }).filter(Boolean).sort((a, b) => a[2] - b[2])[0];
  if (best) return best.slice(0, 2);
  // the seal: over the drawing's upper right corner, or as near to it as no name lies under it
  const at = [];
  for (let dx = -96; dx <= 96; dx += 6) for (let dy = -126; dy <= 0; dy += 6) at.push([zone[0] + dx, zone[1] + dy, Math.hypot(dx - 66, dy + 84)]);
  const clear = ([x, y]) => x - SEAL > LEFT && x + SEAL < RIGHT && !words.some((o) => o[0] < x + SEAL + 2 && o[2] > x - SEAL - 2 && o[1] < y + SEAL + 2 && o[3] > y - SEAL - 2);
  const open = at.sort((a, b) => a[2] - b[2]).find(clear) ?? at[0];
  return [open[0] / W, open[1] / H, true];
}
const SEAL = 44; // the seal's radius
/** The mark of the timed event `id` at `at`, its word under it; or its seal, a red ring round it (eventSpot). */
export function drawEvent(ctx, id, seed, at) {
  const r = rng(seed, 'map', id), x = at[0] * W, y = at[1] * H, [word, draw] = EVENTS[id]; // (its size: eventSpot)
  if (at[2]) {
    const ring = (q) => arc(0, 0, q, q, 0, 360, 30);
    pen(ctx, r, x, y).wash(ring(SEAL - 1), PAPER).line(ring(SEAL - 3), 5.5, RED);
    draw(pen(ctx, r, x, y + 17, 0.6));
    return;
  }
  draw(pen(ctx, r, x, y));
  write(ctx, [word], x, y + 42, 44, RED);
}

// ------------------------------------------------------------------------------------------------ the ground under the fog
const SCALE = 0.3; // map pixels a metre
const place = ([x, z], s = SCALE) => [HOME[0] * W + (x - 161) * s, HOME[1] * H + (z - 15) * s]; // (161, 15): the middle of the town in its wall
const TOWN = SCALE / 0.38; // the town is drawn at 0.38, then made smaller with its pen strokes
export const wallOnMap = (pts) => pts.map((q) => place(q));
function toSegment(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * f, y - ay - dy * f);
}
const toLine = (x, y, pts) => pts.reduce((d, p, i) => (i ? Math.min(d, toSegment(x, y, pts[i - 1], p)) : d), Infinity);
const within = (x, y, poly) => poly.reduce((on, [ax, ay], i) => { const [bx, by] = poly[(i || poly.length) - 1]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false);
function trace(ctx, pts, width, color) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](...q)); ctx.stroke();
}

const parchment = (n) => pixels(W / 2, H / 2, (x, y) => {
  const edge = Math.min(x, y, W - x, H - y) + (n(x / 60, y / 60, 3) - 0.5) * 60;
  const k = (n(x / 260, y / 260, 4) - 0.5) * 34 + (n(x / 9, y / 9, 2) - 0.5) * 12 - 22 * smooth(0.62, 0.85, n(x / 150 + 31, y / 150 + 5, 3));
  const roll = 5 * Math.sin((y / H) * Math.PI * 14) ** 6; // it lay rolled up
  const b = 1 - smooth(-12, 74, edge), c = 1 - smooth(-22, 26, edge); // brown and worn toward the edges
  return [238 + k - roll - 62 * b - 80 * c, 225 + k - roll - 78 * b - 84 * c, 192 + k * 1.15 - roll - 92 * b - 70 * c, 1];
});

const mapNoise = (seed) => noise(rng(seed, 'map-noise'));
/** The river's points on the map, from off its edge. Away from the town the pen lets it wander a little. */
export function riverOnMap(river, seed, n = mapNoise(seed)) {
  // (its first points lie close together: the way it comes from is read 150 m down; 2 km of it reach the border)
  const a = river[0], b = river.find((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) > 150) ?? river.at(-1), len = Math.hypot(a[0] - b[0], a[1] - b[1]), off = (m) => [a[0] + ((a[0] - b[0]) / len) * m, a[1] + ((a[1] - b[1]) / len) * m];
  return [...Array.from({ length: 12 }, (_, i) => off(2040 - i * 170)), ...river].map((q) => place(q)).map(([x, y]) => {
    const k = 60 * smooth(170, 420, away(x / W, y / H, HOME));
    return [x + (n(x / 90, y / 90) - 0.5) * k, y + (n(x / 90 + 30, y / 90 + 30) - 0.5) * k];
  });
}
/** The river, drawn up to the border. */
function drawRiver(ctx, pts) {
  ctx.save();
  ctx.beginPath(); ctx.rect(63, 63, W - 126, H - 126); ctx.clip();
  ctx.lineCap = 'round';
  trace(ctx, pts, 19, INK); trace(ctx, pts, 14, '#d9dcc9'); trace(ctx, pts, 14, BLUE);
  ctx.setLineDash([16, 22, 7, 30]); trace(ctx, pts, 1.8, 'rgba(71,42,19,.55)'); ctx.setLineDash([]);
  ctx.restore();
}

function drawTown(ctx, p, r, wall, water) {
  const ring = wall.map((q) => place(q, 0.38)), castle = place([0, 0], 0.38);
  // the side along the water closes the town
  const near = ([x, y]) => water.reduce((b, q, i) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(water[b][0] - x, water[b][1] - y) ? i : b), 0);
  const i0 = near(ring[0]), i1 = near(ring.at(-1)), bank = water.slice(Math.min(i0, i1), Math.max(i0, i1) + 1);
  const town = [...ring, ...(i1 > i0 ? bank.reverse() : bank)];
  ctx.save();
  ctx.globalCompositeOperation = 'multiply'; // (the river's lines stay)
  p.wash(town, 'rgba(222,190,130,.5)');
  ctx.restore();
  // the houses inside, the near ones last
  const homes = [];
  for (let i = 0; i < 900 && homes.length < 46; i++) {
    const x = r.float(400, 690), y = r.float(760, 1020);
    if (within(x, y, town) && Math.hypot(x - castle[0], (y - castle[1] + 14) * 1.1) > 56 && toLine(x, y - 6, ring) > 18 && toLine(x, y - 4, water) > 20 && homes.every((h) => Math.hypot(h[0] - x, (h[1] - y) * 1.15) > 23)) homes.push([x, y]);
  }
  homes.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
    p.shape([[x - 8, y], [x - 8, y - 8], [x + 8, y - 8], [x + 8, y]], null, 1.7);
    p.shape([[x - 11, y - 7], [x - 5, y - 18], [x + 5, y - 18], [x + 11, y - 7]], r.chance(0.6) ? ROOF : EARTH, 1.7);
  });
  // the wall: ink, stone, its battlements; a tower every so often, the near ones last
  ctx.lineCap = 'round';
  trace(ctx, ring, 14, INK); trace(ctx, ring, 9, '#d8c8a2');
  ctx.lineCap = 'butt'; ctx.setLineDash([4, 7]); trace(ctx, ring, 5, 'rgba(71,42,19,.75)'); ctx.setLineDash([]);
  const towers = [ring[0]], far = (q, d) => Math.hypot(q[0] - towers.at(-1)[0], q[1] - towers.at(-1)[1]) > d;
  for (const q of ring) if (far(q, 40)) towers.push(q);
  if (far(ring.at(-1), 22)) towers.push(ring.at(-1));
  towers.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
    p.shape([[x - 8, y + 9], [x - 8, y - 13], [x - 10, y - 13], [x - 10, y - 22], [x - 4, y - 22], [x - 4, y - 18], [x + 4, y - 18], [x + 4, y - 22], [x + 10, y - 22], [x + 10, y - 13], [x + 8, y - 13], [x + 8, y + 9]], STONE, 2.2);
    p.line([[x, y - 8], [x, y - 2]], 2.6);
  });
}

function drawTownOnly(ctx, r, wall, water) {
  const [hx, hy] = [HOME[0] * W, HOME[1] * H];
  ctx.save();
  ctx.translate(hx, hy); ctx.scale(TOWN, TOWN); ctx.translate(-hx, -hy);
  if (wall?.length) drawTown(ctx, pen(ctx, r), r, wall, water.map(([x, y]) => [hx + (x - hx) / TOWN, hy + (y - hy) / TOWN]));
  const [x, y] = place([0, 0], 0.38), c = pen(ctx, r, x, y + 16);
  const tower = (tx, w, h) => {
    c.shape([[tx - w / 2, 0], [tx - w / 2, -h], [tx + w / 2, -h], [tx + w / 2, 0]], STONE, 2.6);
    c.shape([[tx - w * 0.66, -h], [tx, -h - w * 1.2], [tx + w * 0.66, -h]], 'rgba(52,72,128,.8)', 2.4);
    c.line([[tx, -h * 0.72], [tx, -h * 0.58]], 3);
  };
  c.shape([[-34, 0], [-34, -24], [-27, -24], [-27, -19], [-20, -19], [-20, -24], [20, -24], [20, -19], [27, -19], [27, -24], [34, -24], [34, 0]], STONE, 2.6);
  tower(0, 26, 48); tower(-32, 18, 36); tower(32, 18, 36);
  c.shape([[-7, 0], [-7, -10], [0, -17], [7, -10], [7, 0]], INK, 1.6);
  c.line([[0, -78], [0, -98]], 2.4).shape([[1, -98], [22, -92], [1, -85]], ROOF, 2);
  ctx.restore();
}
function drawKingdom(ctx, r, wall, water) {
  drawTownOnly(ctx, r, wall, water);
  write(ctx, ['The Kingdom'], CLEAR.sign.at[0] * W, CLEAR.sign.at[1] * H + 16, 46, RED);
}

/** Hills and trees over the land, never where a zone lies, nor the mark of an event (`mark`: its place). */
function drawLand(ctx, r, water, mark) {
  const here = pen(ctx, r), off = pen(layer(1, 1)[1], r), spots = Object.values(ZONE_SPOTS), all = [];
  for (let i = 0; i < 1600; i++) {
    const x = r.float(106, W - 106), y = r.float(120, H - 80);
    if (spots.some((s) => away(x / W, (y - 10) / H, s) < 150) || away(x / W, y / H, CLEAR.home.at) < 150 || away(x / W, y / H, CLEAR.sign.at) < 130 || Math.hypot(x - ROSE[0], y - 20 - ROSE[1]) < 135 || toLine(x, y - 14, water) < 42 || all.some((o) => Math.hypot(o[0] - x, (o[1] - y) * 1.3) < 58)) continue;
    all.push([x, y, r.next()]);
  }
  for (const [x, y, k] of all.sort((a, b) => a[1] - b[1])) {
    const p = mark && away(x / W, (y - 10) / H, mark) < 96 ? off : here; // (drawn all the same, elsewhere: the rest of the map is the one of the day before)
    if (k < 0.4) hill(p, x, y, 50 + k * 60, 18 + k * 22);
    else if (k < 0.72) { tree(p, x - 10, y - 3, 30); tree(p, x + 11, y + 4, 34); }
    else if (k < 0.9) { fir(p, x - 11, y - 3, 30); fir(p, x + 9, y + 3, 34); }
    else for (const d of [-9, 0, 9]) p.line([[x + d - 3, y - 9], [x + d, y], [x + d + 4, y - 10]], 1.8);
  }
}

/** The border: two lines with a band of inked and bare lengths between them. */
function drawBorder(ctx, r) {
  const p = pen(ctx, r), A = 40, B = 54, nx = 20, ny = 36, lx = (W - 2 * B) / nx, ly = (H - 2 * B) / ny;
  ctx.fillStyle = 'rgba(71,42,19,.72)';
  for (let i = 0; i < nx; i++) ctx.fillRect(B + i * lx, i % 2 ? A : H - B, lx, B - A);
  for (let i = 0; i < ny; i++) ctx.fillRect(i % 2 ? A : W - B, B + i * ly, B - A, ly);
  for (const [d, w] of [[A, 3], [B, 3], [B + 9, 1.6]]) p.line([[d, d], [W - d, d], [W - d, H - d], [d, H - d], [d, d]], w);
}

const ROSE = [866, 196];
function drawRose(ctx, r) {
  const p = pen(ctx, r, ...ROSE, 0.85);
  p.wash(arc(0, 0, 78, 78, 0, 360, 40), 'rgba(239,226,194,.94)').line(arc(0, 0, 74, 74, 0, 360, 40), 3).line(arc(0, 0, 66, 66, 0, 360, 40), 1.6);
  const point = (deg, long, wide) => {
    const a = (deg * Math.PI) / 180, d = [Math.sin(a), -Math.cos(a)], tip = [d[0] * long, d[1] * long];
    const side = (s) => [(d[0] + d[1] * s) * wide, (d[1] - d[0] * s) * wide];
    p.shape([[0, 0], side(1), tip], null, 1.8).shape([[0, 0], side(-1), tip], deg ? INK : RED, 1.8);
  };
  for (const d of [45, 135, 225, 315]) point(d, 46, 9);
  for (const d of [90, 180, 270, 0]) point(d, 64, 13);
  write(ctx, ['N'], ROSE[0], ROSE[1] - 73, 40, RED);
}

/** "Where next?" and the directions still open, on a strip of parchment. */
function drawQuestion(ctx, r, left) {
  if (!left.length) return;
  const x0 = LEFT + 8, x1 = RIGHT, mid = (x0 + x1) / 2, y0 = 284, y1 = 405, p = pen(ctx, r);
  const strip = [[x0, y0 + 6], [mid, y0 - 2], [x1, y0 + 4], [x1 - 13, (y0 + y1) / 2], [x1, y1 - 3], [mid, y1 + 3], [x0, y1 - 4], [x0 + 13, (y0 + y1) / 2]];
  p.wash(strip.map(([x, y]) => [x + 5, y + 8]), 'rgba(50,28,10,.35)');
  p.wash(strip, PAPER).line([...strip, strip[0]], 3.4);
  write(ctx, ['Where next?'], mid, y0 + 53, 54);
  write(ctx, [left.map((d) => `!${d}`).join(' ')], mid, y0 + 107, 53, RED);
}

// ------------------------------------------------------------------------------------------------ the clouds
function cloudscape(r) {
  const [c, g] = layer(W, H), n = noise(r), puffs = [];
  g.fillStyle = '#a2a5ab'; g.fillRect(0, 0, W, H);
  for (let y = -50; y < H + 110; y += 40) for (let x = -50; x < W + 70; x += 74) puffs.push([x + r.float(-37, 37), y + r.float(-26, 26), 40 + 78 * r.next() ** 1.6]);
  puffs.sort((a, b) => a[1] - b[1]);
  for (const [x, y, s] of puffs) {
    const d = Math.round(30 * (n(x / 190, y / 120, 2) - 0.5)), tone = (v, a) => `rgba(${v + d - 16},${v + d - 11},${v + d + 2},${a})`; // (bluish: the light on the sheet is warm)
    const k = g.createRadialGradient(x - s * 0.1, y - s * 0.3, 0, x, y, s);
    k.addColorStop(0, tone(228, 0.85)); k.addColorStop(0.55, tone(212, 0.72)); k.addColorStop(0.84, tone(186, 0.3)); k.addColorStop(1, tone(172, 0));
    g.fillStyle = k; g.fillRect(x - s, y - s, 2 * s, 2 * s);
    if (s > 62 && r.chance(0.5)) { // the pen's curl round a billow
      const a = r.float(175, 215), e = r.float(290, 350), q = pen(g, r, x, y);
      q.line([...arc(0, 0, s * 0.74, s * 0.62, a, e, 12), ...arc(s * 0.74 * Math.cos((e * Math.PI) / 180) - s * 0.13, s * 0.62 * Math.sin((e * Math.PI) / 180) + s * 0.08, s * 0.13, s * 0.11, -30, 190, 7)], 2.2, '#7f7c7c');
    }
  }
  return c;
}

const Q = 4, FW = W / Q, FH = H / Q; // the fog is worked out on every fourth pixel and drawn smooth
/** A point (map pixels) moved about a little, in shares: the fog ends in wisps, not in circles. */
const bend = (n, x, y) => [(x + (n(x / 70, y / 70, 3) - 0.5) * 66) / W, (y + (n(x / 70 + 20, y / 70 + 40, 3) - 0.5) * 66) / H];
/** The fog of the morning, before today's zone; the border stays bare. */
const morningFog = (n, before, event) => Float32Array.from({ length: FW * FH }, (_, i) => {
  const x = ((i % FW) + 0.5) * Q, y = (Math.floor(i / FW) + 0.5) * Q;
  return oldFog(...bend(n, x, y), before, event) * smooth(52, 92, Math.min(x, y, W - x, H - y) + (n(x / 55 + 9, y / 55, 2) - 0.5) * 46);
});

function drawFog(ctx, { noise: n, clouds, fog, whole }, zone, reveal) {
  const spot = ZONE_SPOTS[zone], R = 290;
  const old = (x, y) => (x > 0 && y > 0 && x < W && y < H ? fog[Math.floor(y / Q) * FW + Math.floor(x / Q)] : 0);
  const today = (x, y) => (spot && away(x / W, y / H, spot) < R ? veil(...bend(n, x, y), spot, CLEAR.zone, reveal) : 1);
  if (whole && (!spot || reveal >= 1)) return; // nothing left of it
  const mask = pixels(FW, FH, (x, y) => [60, 38, 20, old(x, y) * today(x, y) * (whole ? rest(...bend(n, x, y), zone, reveal) : 1)]);
  // their shadow on the parchment, then the clouds
  ctx.globalAlpha = 0.42; ctx.drawImage(mask, 7, 13, W, H); ctx.globalAlpha = 1;
  const [c, g] = layer(W, H);
  g.drawImage(clouds, 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0, W, H);
  ctx.drawImage(c, 0, 0);
  // the edge burning: char, ember, flame
  const burn = smooth(0, 0.06, reveal) * (1 - smooth(0.86, 1, reveal));
  if (!spot || !burn) return;
  const x0 = spot[0] * W - R, y0 = spot[1] * H - R;
  ctx.drawImage(pixels(R, R, (x, y) => {
    const f = today(x, y) + (n(x / 13, y / 13, 2) - 0.5) * 0.45, bell = (at, w) => Math.exp(-(((f - at) / w) ** 2));
    const char = bell(0.16, 0.12), ember = bell(0.5, 0.2), flame = bell(0.56, 0.09), m = ember / (char + ember + 1e-6);
    return [84 + 156 * m + 15 * flame, 38 + 92 * m + 95 * flame, 12 + 12 * m + 95 * flame, Math.max(char * 0.75, ember) * burn * smooth(0.25, 0.8, old(x, y))];
  }, x0, y0, 2 * R, 2 * R), x0, y0, 2 * R, 2 * R);
}

// ------------------------------------------------------------------------------------------------ the map
const drawn = new WeakMap(); // a canvas's parts that stay the same from frame to frame: only `reveal` may change on it

/** The skin's grain. */
function drawGrain(g, r) {
  for (let i = 0; i < 700; i++) {
    const x = r.float(0, W), y = r.float(0, H), a = r.float(0, Math.PI), l = r.float(6, 26);
    g.strokeStyle = `rgba(110,74,36,${r.float(0.03, 0.1)})`; g.lineWidth = r.float(0.6, 1.5);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}

/** All that lies under and round the fog. */
function prepare({ seed, wall, river, before, zone, event }) {
  const [ground, g] = layer(W, H), r = rng(seed, 'map'), n = mapNoise(seed);
  g.drawImage(parchment(n), 0, 0, W, H);
  drawGrain(g, r);
  const water = riverOnMap(river, seed, n);
  const mark = event && eventSpot(g, event.near, [...before, zone], seed, water, wall?.length ? wallOnMap(wall) : []);
  drawRiver(g, water);
  drawLand(g, r, water, mark);
  drawKingdom(g, r, wall, water);
  drawBorder(g, r);
  for (const z of ZONES) if (before.includes(z.id)) drawZone(g, z.id, z.name, seed);
  if (mark) drawEvent(g, event.id, seed, mark);
  return { ground, worn: wornEdge(n), noise: n, clouds: cloudscape(rng(seed, 'map-clouds')), fog: morningFog(n, before, mark), whole: isWhole(before, zone) };
}
/** What the years have left of the sheet's edge. */
const wornEdge = (n) => pixels(W, H, (x, y) => [0, 0, 0, smooth(0, 2.5, Math.min(x, y, W - x, H - y) - 1 - 26 * Math.max(0, n(x / 34, y / 34, 4) - 0.42))]);

/**
 * Draws the map on `ctx` (w x h, of the shape of 1080x1920). `wall` and `river`: the kingdom's own ([x, z] in metres); `before`: the
 * zones found earlier, `zone` and `name`: the one found today, `reveal` 0..1 how far its fog is gone; `left`: the directions still open;
 * `happening`: the timed event that is on, { id, near } or null, marked when the zone it is near was found earlier.
 */
export function drawMap(ctx, { w, h, seed, wall, river, before = [], zone, name, reveal = 0, left = [], happening = null }) {
  if (!drawn.has(ctx.canvas)) drawn.set(ctx.canvas, prepare({ seed, wall, river, before, zone, event: happening && EVENTS[happening.id] && before.includes(happening.near) ? happening : null }));
  const parts = drawn.get(ctx.canvas);
  ctx.save();
  ctx.scale(w / W, h / H);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(parts.ground, 0, 0);
  if (reveal > 0 && ZONE_SPOTS[zone]) {
    const [c, g] = layer(W, H); // (a clearing beside it may reach over its place: nothing there before the fog burns)
    drawZone(g, zone, name, seed);
    ctx.globalAlpha = smooth(0, 0.35, reveal); ctx.drawImage(c, 0, 0); ctx.globalAlpha = 1;
  }
  drawFog(ctx, parts, zone, reveal);
  drawRose(ctx, rng(seed, 'map-rose'));
  drawQuestion(ctx, rng(seed, 'map-strip'), left);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(parts.worn, 0, 0);
  ctx.restore();
}

// ------------------------------------------------------------------------------------------------ the island
// Owner 2026-12-22 (docs/superpowers/specs/2026-12-22-island-design.md): the larger map, on the same skin and with the same pen. The
// first map is a small part of it (OLD: its scale here), round the kingdom in the south-west, inland; the kingdom's own river comes
// down from the northern mountains, bends round the town as in the real one, and goes on to the southern sea.
const OLD = 0.15;
export const ISLAND_HOME = [385, 1292];
export const COAST = [[300, 400], [420, 354], [560, 378], [690, 350], [800, 400], [890, 489], [868, 570], [925, 680], [890, 800], [840, 870], [900, 980], [935, 1120], [880, 1240], [900, 1370], [830, 1500], [740, 1560], [690, 1660], [590, 1700], [500, 1650], [400, 1690], [280, 1650], [180, 1590], [120, 1480], [92, 1370], [120, 1240], [88, 1120], [150, 1010], [128, 900], [190, 800], [150, 690], [200, 593], [180, 504], [235, 446]];
/** Where each of the other kingdoms has its castle, how large it is, its colour. */
export const LAND_SPOTS = {
  marches: { at: [470, 525], big: 1.15, color: [70, 110, 150] }, ravenscar: { at: [760, 655], big: 1.3, color: [60, 60, 70] },
  dunmoor: { at: [300, 850], big: 1, color: [120, 80, 140] }, ambervale: { at: [600, 1010], big: 1.35, color: [214, 150, 40] },
  saltcoast: { at: [745, 1333], big: 1.1, color: [60, 140, 130] },
};
const ISLES = [[950, 760, 34, 22], [985, 850, 26, 34], [945, 925, 20, 14]];
/** How far our own land reaches on the map (pixels): it grows with the subscribers. */
export const landOf = (subs) => 90 * Math.min(1.5, Math.max(0.85, Math.sqrt((subs || 0) / 3300)));

/** A closed line through `pts`, drawn by a hand that trembles by `amp`. */
function shore(pts, n, k = 26, amp = 34) {
  const N = pts.length, out = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < 10; j++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => pts[(i + o + N) % N]), t = j / 10;
    const [x, y] = [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3));
    out.push([x + (n(x / k, y / k, 3) - 0.5) * amp, y + (n(x / k + 40, y / k + 20, 3) - 0.5) * amp]);
  }
  return out;
}
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
/** The river on the island: from the mountains, as it runs on the first map (`river` in metres) round the town, then to the sea. */
export function riverOnIsland(river, seed, n = mapNoise(seed)) {
  const near = riverOnMap(river, seed, n).filter(([x, y]) => y > 260 && x < W * 0.98).map(([x, y]) => [ISLAND_HOME[0] + (x - HOME[0] * W) * OLD, ISLAND_HOME[1] + (y - HOME[1] * H) * OLD]);
  const wander = (a, b) => Array.from({ length: 12 }, (_, i) => { const f = i / 12, k = 46 * Math.sin(Math.PI * f); const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; return [x + (n(x / 80, y / 80, 2) - 0.5) * k * 2, y + (n(x / 80 + 9, y / 80 + 9, 2) - 0.5) * k]; });
  const src = [510, 665], bend1 = [430, 900], out = near.at(-1), turn = [out[0] + 62, out[1] + 34], low = [590, 1520], sea = [586, 1730];
  return [...wander(src, bend1), ...wander(bend1, near[0]), ...near, ...wander(out, turn).slice(1), ...wander(turn, low), ...wander(low, sea), sea];
}

/** Draws the island on `ctx` (w x h, of the shape of 1080x1920); `subs`: the kingdom's subscribers. It never changes in a video. */
export function drawIsland(ctx, { w, h, seed, wall, river, subs }) {
  const n = mapNoise(seed), r = rng(seed, 'island'), p = pen(ctx, r), [hx, hy] = ISLAND_HOME;
  const loop = (pts) => [...pts, pts[0]], path = (pts) => { pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](...q)); ctx.closePath(); };
  const coast = shore(COAST, n), ring = loop(coast), isles = ISLES.map(([x, y, a, b]) => shore(arc(x, y, a, b, 0, 360, 8).slice(0, -1), n, 14, 12));
  const water = riverOnIsland(river, seed, n), shores = [ring, ...isles.map(loop)];
  ctx.save();
  ctx.scale(w / W, h / H);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(parchment(n), 0, 0, W, H);
  drawGrain(ctx, r);
  // the sea, deeper along the shores
  ctx.save();
  ctx.beginPath(); ctx.rect(63, 63, W - 126, H - 126); for (const c of [coast, ...isles]) path(c);
  ctx.clip('evenodd');
  ctx.fillStyle = 'rgba(96,139,150,.42)'; ctx.fillRect(0, 0, W, H);
  for (const c of shores) for (const [wide, a] of [[74, 0.1], [50, 0.13], [28, 0.2]]) trace(ctx, c, wide, `rgba(60,104,120,${a})`);
  for (let i = 0; i < 260; i++) { const x = r.float(80, W - 110), y = r.float(80, H - 80); if (toLine(x + 15, y, ring) > 44) wave(p, x, y, 30); }
  ctx.restore();
  for (const c of shores) p.line(c.filter((_, i) => i % 2 === 0), 4);
  const ashore = () => { ctx.save(); ctx.beginPath(); path(coast); ctx.clip(); };
  ashore(); ctx.lineCap = 'round';
  trace(ctx, water, 7, INK); trace(ctx, water, 4.6, '#d9dcc9'); trace(ctx, water, 4.6, BLUE);
  ctx.restore();
  // hills, woods, the mountains of the north
  const spots = Object.values(LAND_SPOTS), items = [];
  for (let i = 0; i < 5000 && items.length < 150; i++) {
    const x = r.float(130, 920), y = r.float(300, 1690);
    if (!within(x, y, coast) || toLine(x, y, ring) < 34 || toLine(x, y, water) < 26 || Math.hypot(hx - x, hy + 24 - y) < 150 || spots.some(({ at }) => Math.hypot(at[0] - x, (at[1] + 20 - y) * 1.05) < 112) || items.some((o) => Math.hypot(o[0] - x, (o[1] - y) * 1.25) < 40)) continue;
    items.push([x, y, r.next()]);
  }
  for (const [x, y, k] of items.sort((a, b) => a[1] - b[1])) {
    if (y < 720 && x > 330 && k < 0.75) peak(p, x, y, 62 + k * 40, 52 + k * 40);
    else if (k < 0.4) hill(p, x, y, 44 + k * 40, 16 + k * 16);
    else if (k < 0.7) { tree(p, x - 8, y - 3, 24); tree(p, x + 9, y + 3, 27); }
    else { fir(p, x - 8, y - 2, 26); fir(p, x + 8, y + 3, 28); }
  }
  // the kingdoms' borders
  const ours = landOf(subs), RULER = [170, 40, 28];
  for (const { at, size, color } of [...spots.map((l) => ({ at: [l.at[0], l.at[1] + 4], size: 98 + 20 * (l.big - 1), color: l.color })), { at: [hx, hy + 2], size: ours, color: RULER }]) {
    const b = shore(arc(...at, size * 1.12, size, 0, 360, 10).slice(0, -1), n, 60, 40 * (size / 100));
    ashore();
    ctx.globalCompositeOperation = 'multiply'; p.wash(b, rgba(color, 0.2)); ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([12, 9]); trace(ctx, loop(b), 3.4, rgba(color, 0.88)); ctx.setLineDash([]);
    ctx.restore();
  }
  // clouds over the inland nobody has walked; the first map lies open round the kingdom
  const mask = pixels(FW, FH, (x, y) => {
    const [bx, by] = bend(n, x, y).map((v, i) => v * [W, H][i]);
    let f = within(bx, by, coast) ? smooth(26, 62, toLine(bx, by, ring)) : 0;
    if (!f) return [0, 0, 0, 0];
    for (const { at } of spots) f = Math.min(f, smooth(100, 135, Math.hypot(at[0] - bx, at[1] + 14 - by)));
    return [60, 38, 20, 0.94 * Math.min(f, smooth(142, 176, Math.hypot(hx - bx, hy + 22 - by)))];
  });
  ctx.globalAlpha = 0.4; ctx.drawImage(mask, 5, 9, W, H); ctx.globalAlpha = 1;
  const [c, g] = layer(W, H);
  g.drawImage(cloudscape(rng(seed, 'map-clouds')), 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0, W, H);
  ctx.drawImage(c, 0, 0);
  // the castles and their names
  const castle = (x, y, k, color) => {
    const q = pen(ctx, r, x, y, k), tower = (tx, a, b) => { q.shape([[tx - a / 2, 0], [tx - a / 2, -b], [tx + a / 2, -b], [tx + a / 2, 0]], STONE, 2.4); q.shape([[tx - a * 0.66, -b], [tx, -b - a * 1.1], [tx + a * 0.66, -b]], color, 2.2); };
    q.shape([[-34, 0], [-34, -24], [34, -24], [34, 0]], STONE, 2.4); tower(0, 26, 48); tower(-32, 18, 36); tower(32, 18, 36);
    q.shape([[-7, 0], [-7, -10], [0, -17], [7, -10], [7, 0]], INK, 1.4); q.line([[0, -76], [0, -100]], 2.4).shape([[1, -100], [26, -93], [1, -84]], color, 2);
  };
  for (const { id, name } of LANDS) {
    const { at, big, color } = LAND_SPOTS[id], cut = name.lastIndexOf(' ');
    castle(...at, big, rgba(color, 0.88));
    write(ctx, cut < 0 ? [name] : [name.slice(0, cut), name.slice(cut + 1)], at[0], at[1] + 42, 40);
  }
  write(ctx, ['Eastern Isles'], 850, 800, 34);
  // our own: the first map's town and its twelve places, very small, drawn as there
  ctx.save();
  ctx.translate(hx, hy); ctx.scale(OLD, OLD); ctx.translate(-HOME[0] * W, -HOME[1] * H);
  drawTownOnly(ctx, r, wall, riverOnMap(river, seed, n));
  for (const z of [...ZONES].sort((a, b) => ZONE_SPOTS[a.id][1] - ZONE_SPOTS[b.id][1])) DRAWINGS[z.id](pen(ctx, r, ZONE_SPOTS[z.id][0] * W, ZONE_SPOTS[z.id][1] * H, 0.95), r);
  ctx.restore();
  write(ctx, ['The Kingdom'], hx - 4, hy + 124, 42, RED);
  drawBorder(ctx, r);
  boat(p, 1000, 1180, 20); p.line([[1000, 1176], [1000, 1140]], 2.4); p.shape([[1000, 1140], [1022, 1168], [1000, 1170]], null, 2);
  drawRose(ctx, rng(seed, 'map-rose'));
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(wornEdge(n), 0, 0);
  ctx.restore();
}
