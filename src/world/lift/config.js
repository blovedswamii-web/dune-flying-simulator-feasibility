/* The Drover, a flying bridge that carries dredges: sizes, limits and live settings (SI units).
   It has no gas chambers and no rotors on top: eight paddle drums along its sides turn like the wheels of a river boat,
   and each paddle changes its angle once in every turn */
import { LUGS, LUGY } from '../dredge/model.js';

export const SIZE = { L: 175, W: 149, H: 55 };
/* The middle of the four lifting points, seen from the middle of the dredge */
export const MID = (LUGS[0][1] + LUGS[2][1]) / 2;
export const WINCH = LUGS.map(([x, z]) => [x, -8, z - MID]); // where the four cables leave the Drover
export const DRUM = { r: 12.5, len: 32, x: 62, y: 4, z: [-57, -19, 19, 57] };
export const HANG = 52; // from the winches down to the lifting points when it hovers
export const OVER = LUGY + HANG - WINCH[0][1]; // height of the Drover above the ground at the dredge
export const MASS = { drover: 6e6, dredge: 1e7 }; // kg
export const FLY = {
  v: 38, // m/s without a load, 137 km/h
  vLoad: 20, // 72 km/h
  a: 1.3,
  aLoad: 0.5,
  up: 5,
  upLoad: 3.5,
  bank: 0.14, // 8 degrees
  bankLoad: 0.087,
  alt: 300,
  altLoad: 270,
};
/* Limits before the clamps go down */
export const LIMIT = { off: 2, slip: 0.5, yaw: 0.052, storm: 0.55 };
export const HOLD = 0.25; // share of the weight that is enough to keep a sinking dredge up
export const TRIES = 3; // for each clamp
export const CREW = 8;
export const CAP = { sirocco: 8, khamsin: 12, blackhawk: 11 }; // seats
export const STATES = {
  idle: 'Waiting',
  dispatched: 'Called',
  approaching: 'On its way',
  decelerating: 'Slowing down',
  aligning: 'Lining up',
  hovering: 'Holding still',
  deploying: 'Lowering clamps',
  docking: 'Clamps closing',
  verifying: 'Checking clamps',
  tensioning: 'Taking the load',
  lifting: 'Lifting',
  departing: 'Climbing away',
  transporting: 'Carrying',
  lowering: 'Setting down',
  releasing: 'Letting go',
  aborting: 'Breaking off',
  retreating: 'Flying home',
};
export const CORNER = ['front left', 'front right', 'rear left', 'rear right'];
/* Values that the lift panel changes */
export const LC = {
  fault: 'chance', // chance, none, jam, socket, align
  clamp: 0, // which one, for a fault that is set by hand
  auto: true, // a dredge calls for help itself
  rescue: true, // the patrol lands for a crew that nobody else takes
  gust: 1,
  speed: 1,
  dust: 1,
  marks: false,
};
