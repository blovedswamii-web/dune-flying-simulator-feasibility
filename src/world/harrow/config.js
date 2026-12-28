/* The harrow, a burrowing animal of the deep sand: sizes, senses and live settings (SI units).
   Shapes are made for an adult of 420 m. k = length / 420 scales everything else */
export const LEN = 420,
  HALF_W = 52, // half width of the back, without the fins
  HALF_H = 22; // half height
export const KINDS = {
  young: { n: 'Young', L: [170, 240], v: 9, vm: 16.5, roam: 46 },
  adult: { n: 'Adult', L: [400, 520], v: 15, vm: 25, roam: 95 },
  ancient: { n: 'Ancient', L: [820, 1050], v: 11, vm: 20.5, roam: 205 },
};
export const HERD = ['adult', 'ancient', 'adult', 'young']; // the animals of this desert
export const MOVE = {
  acc: 1.5, // m/s², for an adult. Larger animals are slower
  brake: 1.2,
  turn: 6.2, // smallest turn radius, in half widths
};
/* The sand */
export const SAND = {
  lift: 13.5, // highest ridge above an adult, metres
  near: 5, // sand above the back, in metres for an adult: full ridge from here
  deep: 65, // no ridge from here
  trench: 0.36, // depth of the wake, as a part of the ridge
  trenchMax: 4.2,
  half: 75, // seconds until a wake is half as deep, in normal wind
  fall: 1.5, // seconds in which raised sand falls back
};
/* Values that the study panel changes */
export const CFG = {
  speed: 1,
  depth: 1,
  shift: 1, // height of the moving ground
  dust: 1,
  size: 1, // for the next animal that the panel makes
  xray: false,
  marks: false, // path, sources, state
  habitat: false,
  cover: 0, // fixed sand above the back, metres. 0 = it decides
  wind: 1, // wind for flying sand: -1 turns it round
  freeze: false, // the animals and the ground stop
  view: 0, // ground: 0 normal, 1 grey, 2 height, 3 support
};
export const SENSE = {
  hear: 0.05, // weakest signal that it notices
  on: 0.22, // from here it comes
  off: 0.12, // below this it gives up
  hold: 3, // seconds that a stronger source must last before it changes its mind
  range: 1600, // reach of a working dredge, metres
  gain: 0.05, // confidence for each second of a full-strength signal
  forget: 0.006,
  far: 7500,
  rest: 420, // seconds without interest after a meal
};
