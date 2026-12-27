/* The Sirocco's settings (SI units), and the live values that its physics, wings, sound and cockpit share */
export const TU = {
  mass: 8600,
  ix: 68000, // inertia: pitch, yaw, roll
  iy: 105000,
  iz: 62000,
  hzIdle: 2.4, // wingbeats per second on the ground
  hz: 8.6, // in a hover
  hzMax: 11.5,
  amp: 0.46, // half stroke, radians
  phase: 0.55, // delay between neighbouring wings, radians
  flex: 1,
  maxLift: 1.95, // most wing lift, in weights
  power: 0.28, // extra lift in high-power flight
  aux: 4.2, // push of the two boosters, m/s2
  cda: 5.2, // drag area while beating, m2
  cdaGlide: 3.2,
  area: 52, // wing area for gliding, m2
  stab: 1,
  turb: 1,
  hold: 1, // strength of the hover assistance
};
/* Name, smallest, largest: the sliders of the tuning panel */
export const SLIDERS = [
  ['mass', 'Mass, kg', 5000, 14000],
  ['maxLift', 'Most lift, weights', 1.3, 3],
  ['hz', 'Wingbeat in hover, Hz', 4, 14],
  ['amp', 'Stroke, rad', 0.25, 0.7],
  ['phase', 'Delay between wings, rad', 0, 2.1],
  ['flex', 'Wing flex', 0, 2.5],
  ['cda', 'Drag area, m²', 3, 12],
  ['aux', 'Booster push, m/s²', 0, 10],
  ['stab', 'Stabilisation', 0.4, 1.8],
  ['hold', 'Hover assistance', 0, 2],
  ['turb', 'Turbulence', 0, 3],
];
export const O = {
  sys: 2, // 0 cold, 1 starting, 2 running, 3 shutting down
  boot: 1, // progress of the start-up
  idle: 0,
  phase: 0, // never reset
  f: 8,
  A: 0.4,
  n: 1, // wing lift in weights
  load: 0.5,
  cond: 1, // mechanical condition
  hover: false,
  gearT: 0, // landing gear lever
  mode: 'Cruise',
  fast: 1,
  inc: 0.1, // blade incidence
  kap: 0, // tilt of the stroke, forward is positive
  ang: [0, 0, 0], // commanded roll, pitch and yaw share of the wings
  comp: [0, 0, 0, 0], // legs
  rel: 9,
  air: 1,
  act: 0, // how hard the actuators work: sound
  w: [0, 1, 2, 3, 4, 5].map((i) => ({ s: i < 3 ? -1 : 1, k: i % 3, A: 1, sw: 0, al: 0, j: 0 })),
};
/* Feet: x, z, and which way the knee points */
export const FEET = [
  [-1.65, -3.0],
  [1.65, -3.0],
  [-2.05, 1.9],
  [2.05, 1.9],
];
