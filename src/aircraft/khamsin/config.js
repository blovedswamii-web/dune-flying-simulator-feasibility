/* The Khamsin: a heavy armoured ornithopter. Every size and every setting is here (SI units, nose at -z) */
import { SIROCCO } from '../sirocco/tuning.js';

export const DIM = { length: 16, width: 5.2, height: 4.8, span: 36, clearance: 1.4 };
/* Body sections: place from nose (0) to tail (1), width, height, height of the top line above the centre */
const PROFILE = [
  [0.0, 1.2, 1.0, -0.14],
  [0.035, 2.5, 1.72, 0.26],
  [0.08, 3.4, 2.2, 0.6],
  [0.18, 4.5, 3.4, 1.78],
  [0.3, 5.0, 4.3, 2.45],
  [0.45, 5.2, 4.8, 2.7],
  [0.6, 4.9, 4.5, 2.5],
  [0.75, 4.2, 3.8, 2.1],
  [0.88, 3.2, 2.7, 1.6],
  [1.0, 1.6, 1.6, 1.08],
];
export const SEC = PROFILE.map(([u, w, h, top]) => {
  const mid = top - h * 0.54;
  return [(u - 0.5) * DIM.length, w / 2, top - mid, h - (top - mid), mid];
});
export const WING = {
  x: 2.5, // flap axis, from the centre line
  y: [1.62, 1.5, 1.38],
  z: [0.32, 0.45, 0.58].map((u) => (u - 0.5) * DIM.length),
  len: DIM.span / 2 - 2.5, // flap axis to tip: 15.4 m of it is outside the hull
  root: 1.5, // where the blade starts
  chord: [
    [0, 0.8],
    [0.05, 1.15],
    [0.5, 0.8],
    [0.86, 0.45],
    [1, 0.12],
  ],
  thick: [0.16, 0.04],
  bearing: 0.5, // radius
  trail: 0.55, // the tip sits this far back
};
/* Wing shapes: sweep of the front, middle and rear pair (back is positive), height, share of the stroke, fore-and-aft motion */
export const SHAPES = {
  hover: { sw: [-0.21, 0, 0.314], up: 0.11, A: 1, fa: 0.06 },
  cruise: { sw: [0.02, 0.2, 0.44], up: 0.09, A: 0.86, fa: 0.03 },
  fast: { sw: [0.32, 0.47, 0.68], up: 0.08, A: 0.7, fa: 0 },
  glide: { sw: [-0.16, 0.06, 0.34], up: 0.1, A: 0, fa: 0 },
  dive: { sw: [0.56, 0.7, 0.88], up: 0.13, A: 0.35, fa: 0 },
  brake: { sw: [-0.46, -0.05, 0.42], up: 0.26, A: 0.95, fa: 0.06 },
  park: { sw: [1.24, 1.32, 1.4], up: 0.02, A: 0, fa: 0 },
};
export const PARK_UP = [0.17, 0.085, 0.0]; // the folded blades lie above one another
export const FOOT = DIM.height - 2.7 + DIM.clearance; // from the centre to the ground
export const LOAD = { empty: 12000, max: 17000, seats: 12 }; // kg
export const KHAMSIN = {
  ...SIROCCO,
  mass: 15500, // empty, with fuel, weapons and two crew. 12 passengers make 17,000
  person: 125,
  ix: 205000,
  iy: 330000,
  iz: 215000,
  hzIdle: 3.6,
  hz: 9.4,
  hzMax: 14.6,
  amp: 0.5, // about 29 degrees to each side
  phase: 0.5,
  maxLift: 1.6,
  power: 0.14,
  aux: 2.6,
  cda: 17,
  cdaGlide: 9,
  area: 108, // blades and broad body
  turb: 0.6,
  arm: 7.2,
  lever: 3.1,
  fwd: [2.7, 2.7],
  brake: [2.8, 3.3],
  slide: 0.27,
  turn: 0.87, // it settles at about 45 degrees
  vSide: 15.3, // 55 km/h
  climb: 14,
  climbB: 0,
  sink: 18,
  flare: 0.2,
  vyMax: 14,
  azK: 0.75,
  azUp: 3.4,
  att: [1.35, 1.35],
  pitchR: [0.62, 0.4],
  rollR: [0.95, 0.62],
  yawR: [0.8, 0.2],
  rotor: [2.6, 2.1],
  damp: [6e4, 8e4, 1e5],
  dampQ: [22, 32, 26],
  tail: [14, 62],
  spin: [0.75, 0.95],
  boot: [9.5, 8],
  gearT: 2.8,
  vGlide: 46,
  belly: 2.0,
  reach: 2.2,
  feet: [
    [-2.35, -4.1],
    [2.35, -4.1],
    [-2.6, 2.9],
    [2.6, 2.9],
  ],
};
/* The left seat: the pilot's eyes. Low nose, so the ground ahead stays in view */
export const EYE = [-0.72, 1.36, -4.72];
