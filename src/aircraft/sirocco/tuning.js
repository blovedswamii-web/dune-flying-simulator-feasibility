/* The Sirocco's settings (SI units), the settings of the ornithopter that flies now, and the live values that its physics, wings, sound and cockpit share */
export const SIROCCO = {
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
  // handling: the values are for slow and for fast flight
  arm: 5.4, // from the centre line to the middle of the lift of a wing, m
  lever: 2.3, // from the centre to the front and rear lift, m
  fwd: [4.2, 4.6], // acceleration that the pilot can ask for, m/s2
  brake: [3.9, 4.8],
  slide: 0.34, // bank for a slide, radians
  turn: 0.98, // bank for a turn
  vSide: 1e9, // fastest slide, m/s
  climb: 11.5, // m/s
  climbB: 0.45, // extra climb in high power
  sink: 11,
  flare: 0.3, // slower descent near the ground
  vyMax: 24,
  azK: 1.25, // how fast it corrects its climb
  azUp: 5,
  att: [2.5, 2.6], // how fast it corrects its attitude: pitch, roll
  pitchR: [1.25, 0.72], // rad/s
  rollR: [1.9, 1.15],
  yawR: [1.35, 0.34],
  rotor: [5.2, 3.6], // rotational acceleration for an error in the rate
  damp: [2.2e4, 2.6e4, 3.4e4], // of the still air
  dampQ: [9, 12, 10], // of the airstream
  tail: [6, 26],
  spin: [1.15, 1.5], // how fast the wing system speeds up and slows down
  boot: [7, 6], // seconds to start and to shut down
  gearT: 1.6, // seconds
  vGlide: 36, // slowest speed to lock the wings, m/s
  belly: 1.05, // from the centre to the lowest point of the hull, m
  reach: 1.18, // of the legs when they are up
  person: 0, // mass of each passenger, kg
  feet: [
    [-1.65, -3.0],
    [1.65, -3.0],
    [-2.05, 1.9],
    [2.05, 1.9],
  ],
};
export const TU = { ...SIROCCO };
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
export const FEET = SIROCCO.feet; // x, z
