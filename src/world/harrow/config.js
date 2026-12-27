/* The harrow, a burrowing animal of the deep sand: sizes, senses and live settings (SI units).
   Shapes are made for an adult of 420 m. k = length / 420 scales everything else */
export const LEN = 420,
  HALF_W = 52, // half width of the back, without the fins
  HALF_H = 22; // half height
export const KINDS = {
  young: { n: 'Young', L: [170, 240], v: 8.5, vm: 16.5, roam: 38 },
  adult: { n: 'Adult', L: [400, 520], v: 12.5, vm: 25, roam: 80 },
  ancient: { n: 'Ancient', L: [820, 1050], v: 10, vm: 20.5, roam: 165 },
};
export const HERD = ['adult', 'ancient', 'adult', 'young']; // the animals of this desert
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
};
export const SENSE = {
  hear: 0.05, // weakest signal
  gain: 0.02, // confidence for each second of a full-strength signal
  forget: 0.006,
  far: 7500,
  rest: 420, // seconds without interest after a meal
};
