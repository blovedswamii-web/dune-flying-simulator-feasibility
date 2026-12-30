/* The rig Morrow: its measurements, and what an aircraft can touch or land on.
   Local axes: x along the deck, z across it, y in metres above the sea bed. The deck stands above the great wave. */
import { abs, clamp, hypot, sqrt } from '../../core/util.js';
import { wrap } from '../terrain.js';

export const RIG = { x: 0, z: 0, n: 'Morrow rig' };
export const HX = 310, // half length and half width of the deck
  HZ = 210,
  CELLAR = 646,
  PROD = 670,
  MAIN = 694,
  DY = 722; // top of the main deck
export const LEG = { x: 215, z: 135, r0: 43, r1: 29 };
export const legR = (y) => LEG.r0 + (LEG.r1 - LEG.r0) * clamp(y / 640);
/* flat areas for landing: centre x, z, half sizes, height */
export const PADS = [
  { x: 0, z: 0, hx: HX, hz: HZ, y: DY },
  { x: -365, z: -120, hx: 60, hz: 82, y: DY }, // the part of the flight deck that hangs over the sea
  { x: 262, z: -178, hx: 30, hz: 30, y: 804 }, // helicopter deck above the living quarters
];
export const START = { x: -300, z: -120 }; // middle of the flight deck
/* blocks: centre x, z, half sizes, bottom and top */
export const BLOCKS = [
  { n: 'quarters', x: 250, z: -70, hx: 48, hz: 118, y0: DY, y1: 790 },
  { n: 'bridge', x: 228, z: -20, hx: 22, hz: 44, y0: 790, y1: 814 },
  { n: 'offices', x: 176, z: -100, hx: 24, hz: 70, y0: DY, y1: 756 },
  { n: 'drill floor', x: -20, z: 0, hx: 46, hz: 46, y0: DY, y1: 762 },
  { n: 'power', x: -210, z: 118, hx: 62, hz: 44, y0: DY, y1: 752 },
  { n: 'process', x: -70, z: 142, hx: 56, hz: 36, y0: DY, y1: 748 },
  { n: 'process', x: 62, z: 142, hx: 56, hz: 36, y0: DY, y1: 754 },
  { n: 'stores', x: 205, z: 140, hx: 62, hz: 34, y0: DY, y1: 744 },
];
export const DERRICK = { x: -20, z: 0, y0: 762, y1: 1062, b: 34, t: 8 };
export const CRANES = [
  { x: -130, z: -178, y: 790, l: 150, a: 0.5 },
  { x: 128, z: -186, y: 790, l: 140, a: 2.3 },
  { x: 118, z: 188, y: 790, l: 150, a: 4.3 },
].map((c) => ({ ...c, a0: c.a, el: 0.42 }));
export const FLARE = { a: [-300, 715, 200], b: [-470, 905, 372] };
/* tall round things: x, z, radius, bottom, top */
export const COLUMNS = [
  [-104, 128, 7, 748, 812],
  [-82, 128, 5, 748, 796],
  [-58, 130, 9, 748, 826],
  [28, 130, 8, 754, 822],
  [50, 130, 5, 754, 802],
  [92, 130, 7, 754, 816],
  [-246, 118, 6, 752, 806],
  [-222, 118, 6, 752, 806],
  [-198, 118, 6, 752, 806],
  [-174, 118, 6, 752, 806],
];
/* braces between the legs: from, to, radius */
export const BRACES = [];
{
  const Y = [150, 390, 625];
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const a = Y[i],
        b = Y[i + 1],
        { x, z } = LEG;
      BRACES.push(
        [[-x, a, s * z], [x, b, s * z], 7.5],
        [[x, a, s * z], [-x, b, s * z], 7.5],
        [[s * x, a, -z], [s * x, b, z], 6.5],
        [[s * x, a, z], [s * x, b, -z], 6.5],
      );
      if (!i) BRACES.push([[-x, b, s * z], [x, b, s * z], 7], [[s * x, b, -z], [s * x, b, z], 6]);
    }
}
export const jibEnd = (c) => [
  c.x + Math.cos(c.a) * Math.cos(c.el) * c.l,
  c.y + Math.sin(c.el) * c.l,
  c.z - Math.sin(c.a) * Math.cos(c.el) * c.l,
];
const near = (x, y, z, a, b) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    w = b[2] - a[2],
    t = clamp(((x - a[0]) * u + (y - a[1]) * v + (z - a[2]) * w) / (u * u + v * v + w * w));
  return sqrt((x - a[0] - u * t) ** 2 + (y - a[1] - v * t) ** 2 + (z - a[2] - w * t) ** 2);
};
/* Height of the landing area at a point below an aircraft at height y, or null */
export function rigDeck(X, Z, y) {
  const x = wrap(X - RIG.x),
    z = wrap(Z - RIG.z);
  let h = null;
  if (abs(x) > 440 || abs(z) > 260) return h;
  for (const p of PADS) if (abs(x - p.x) <= p.hx && abs(z - p.z) <= p.hz && y > p.y - 1) h = p.y;
  return h;
}
/* What a point touches, if anything. m: size of the aircraft */
export function hitRig(X, y, Z, m = 3) {
  const x = wrap(X - RIG.x),
    z = wrap(Z - RIG.z);
  if (abs(x) > 700 || abs(z) > 600 || y > 1080) return null;
  const ax = abs(x),
    az = abs(z);
  if (y < 645 && hypot(ax - LEG.x, az - LEG.z) < legR(y) + m) return 'You hit a leg of the rig';
  if (y > CELLAR - 14 && y < DY - 1 && ax < HX + 1 && az < HZ + 1) return 'You hit the deck of the rig';
  if (y > 700 && y < DY - 1 && abs(x + 365) < 60 && abs(z + 120) < 82) return 'You hit the deck of the rig';
  if (y > 798 && y < 803 && abs(x - 262) < 30 && abs(z + 178) < 30) return 'You hit the deck of the rig';
  if (y < 640) {
    if (abs(x + 20) < 21 + m && az < 15 + m) return 'You hit the drill pipes of the rig';
    for (const [a, b, r] of BRACES) if (near(x, y, z, a, b) < r + m) return 'You hit a brace of the rig';
    return null;
  }
  for (const b of BLOCKS)
    if (y > b.y0 - 1 && y < b.y1 + m * 0.4 && abs(x - b.x) < b.hx + m && abs(z - b.z) < b.hz + m)
      return 'You hit a building on the rig';
  for (const [cx, cz, r, a, b] of COLUMNS)
    if (y > a && y < b + m && hypot(x - cx, z - cz) < r + m) return 'You hit a tower of the rig';
  const d = DERRICK,
    k = (y - d.y0) / (d.y1 - d.y0);
  if (k > 0 && k < 1.02) {
    const w = d.b + (d.t - d.b) * k + m;
    if (abs(x - d.x) < w && abs(z - d.z) < w) return 'You hit the drill tower';
  }
  if (near(x, y, z, FLARE.a, FLARE.b) < 7 + m) return 'You hit the flare boom';
  for (const c of CRANES) {
    if (y < c.y + 12 && hypot(x - c.x, z - c.z) < 6 + m) return 'You hit a crane';
    if (near(x, y, z, [c.x, c.y, c.z], jibEnd(c)) < 3.5 + m) return 'You hit a crane';
  }
  return null;
}
