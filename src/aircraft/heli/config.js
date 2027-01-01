/* Settings of the helicopters (SI units, nose at -z, the centre of mass is the origin).
   Public data: UH-60 inertias 4,659 / 38,512 / 36,796 slug ft2, rotor 27.0 rad/s, tail rotor 124.6 rad/s;
   AH-64 rotor 48 ft at 289 rpm, tail rotor 8.33 ft at 1,411 rpm, wing span 5.23 m, 164 kt */
import { SIROCCO } from '../sirocco/tuning.js';

const base = {
  ...SIROCCO,
  turb: 0.8,
  climb: 9,
  climbB: 0.25,
  sink: 8,
  vyMax: 14,
  azK: 1.1,
  azUp: 4,
  gearT: 1,
  vGlide: 24,
  boot: [13, 11], // seconds to start and to stop the rotor
  turn: 0.84,
  slide: 0.3,
  vSide: 23, // 45 knots
  fwd: [3.2, 3.4],
  brake: [2.9, 3.4],
  flare: 0.28,
};
export const UH60 = {
  ...base,
  mass: 8300,
  person: 110,
  ix: 6317,
  iy: 49890,
  iz: 52215, // used as pitch, yaw, roll below
  // rotor: radius, blade chord, blades, speed, height of the hub, place of the hub, tilt of the shaft
  R: 8.18,
  c: 0.57,
  N: 4,
  W0: 27.0,
  hub: [0, 1.73, -0.43],
  shaft: 0.0524,
  J: 9500, // rotor inertia
  Kb: 95000, // stiffness of the hub, N m/rad
  P: 2720e3, // most power for a short time, W
  Pc: 2450e3, // continuous
  tail: { R: 1.676, c: 0.247, N: 4, W: 124.62, p: [0.42, 1.95, 9.5], cant: 0.349, max: 15500 },
  fe: 2.9, // drag area from the front, m2
  side: 15,
  stab: 4.18, // tailplane area
  stabZ: 8.7,
  vmax: 82.5, // 160 kt
  pitchR: [0.75, 0.55],
  rollR: [1.25, 0.95],
  yawR: [1.0, 0.25],
  belly: 1.3,
  feet: [
    [-1.35, -1.35],
    [1.35, -1.35],
    [0, 7.5],
  ],
  share: [0.424, 0.424, 0.152],
};
[UH60.ix, UH60.iy, UH60.iz] = [52215, 49890, 6317];
export const AH64 = {
  ...base,
  mass: 8000,
  ix: 47000,
  iy: 46000,
  iz: 9500,
  R: 7.315,
  c: 0.533,
  N: 4,
  W0: 30.26,
  hub: [0, 1.86, -0.05],
  shaft: 0.087,
  J: 7100,
  Kb: 130000,
  P: 2750e3,
  Pc: 2530e3,
  tail: { R: 1.4, c: 0.254, N: 4, W: 147.8, p: [-0.62, 1.3, 8.95], cant: 0, max: 14500 },
  fe: 3.1,
  side: 12,
  stab: 3.1,
  stabZ: 8.5,
  vmax: 84.4, // 164 kt
  pitchR: [0.95, 0.65],
  rollR: [1.75, 1.3],
  yawR: [1.35, 0.3],
  belly: 1.25,
  climb: 11,
  feet: [
    [-1.02, -1.55],
    [1.02, -1.55],
    [0, 9.04],
  ],
  share: [0.43, 0.43, 0.14],
};
/* Live state of the rotors: the physics writes it; the drawing, the sound and the instruments read it */
export const RO = {
  om: 1, // main rotor speed, part of the normal speed
  az: 0, // blade angle
  taz: 0,
  th: 0.14, // collective pitch of the blades
  a: 0, // tilt of the disc: forward is positive
  b: 0, // to the right is positive
  cone: 0.05,
  vi: 12, // speed of the air that the rotor pushes down
  T: 0,
  Q: 0,
  pw: 0, // power in use
  pe: 0, // power of the engines
  eng: 1,
  tt: 0, // thrust of the tail rotor
  stab: 0.68, // angle of the tailplane, trailing edge down
  vrs: 0,
  brs: 0,
  lim: 1,
  i: [0, 0, 0],
  gun: [0, -0.05],
  doors: 0,
};
