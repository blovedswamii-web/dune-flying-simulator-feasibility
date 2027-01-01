/* Aircraft data (SI units), aircraft change and cockpit */
import * as THREE from 'three';
import { $, V3 } from '../core/util.js';
import { S } from '../core/state.js';
import { cam } from '../core/renderer.js';
import { add, body3, loft, sunL, mDark, mSteel, mat, tube } from './parts.js';
import { body2, glass2 } from './sirocco.js';
import { SIROCCO, TU } from './sirocco/tuning.js';
import { body5, glass5 } from './khamsin.js';
import { EYE, FOOT, KHAMSIN } from './khamsin/config.js';
import { glass3, legs3 } from './f35.js';
import { body4, glass4, legs4 } from './f22.js';
import { EYE6, FOOT6, body6, glass6 } from './blackhawk.js';
import { EYE7, FOOT7, body7, glass7 } from './apache.js';
import { AH64, UH60 } from './heli/config.js';
import { EYE8, FOOT8, body8, glass8, legs8 } from './b2.js';

export const KIND = {
  sirocco: {
    name: 'Sirocco',
    mass: SIROCCO.mass,
    tune: SIROCCO,
    size: 1,
    step: [-1.6, 0.6],
    body: body2,
    glass: glass2,
    heli: true, // its own flight physics: game/ornithopter.js
    foot: 2.3,
    v0: 52,
    vs: 1,
    cam: [0, 0.56, -3.3],
  },
  khamsin: {
    name: 'Khamsin',
    mass: KHAMSIN.mass,
    tune: KHAMSIN,
    size: 1.42, // of the camera distance and the dust
    step: [-2.75, 0.3], // hinge of the boarding step
    body: body5,
    glass: glass5,
    heli: true,
    heavy: true,
    foot: FOOT,
    v0: 55,
    vs: 1,
    cam: EYE,
  },
  f35: {
    name: 'F-35B',
    mass: 18000,
    area: 42.7,
    low: 186000,
    fast: 119000,
    f0: 0,
    f1: 0,
    rate: 1,
    body: body3,
    glass: glass3,
    legs: legs3,
    jet: true,
    foot: 2.2,
    run: 92,
    vconv: 128,
    vout: 92,
    tIn: 5.5,
    tOut: 4.5,
    cr: 0.7,
    spool: 1.1,
    hsp: 3,
    vec: 0.72,
    brk: 2.9,
    acc: 4.2,
    yr: 0.6,
    snk: 0.13,
    trim: 0.08,
    c0: 0.06,
    ca: 3.5,
    st: 0.46,
    cd0: 0.019,
    k: 0.12,
    hcd: 0.07,
    alim: 0.87,
    ps: 1.05,
    psa: 1,
    psy: 0.7,
    gmax: 7,
    resp: 3.6,
    lev: 0.6,
    v0: 165,
    vs: 2.6,
    wd: 0.057, // wave drag near Mach 1
    rr: 3.1, // roll rate, rad/s
    rollT: 4.6,
    tips: [
      [5.34, 0.06, 3.0],
      [1.5, 0.5, -1.2],
    ],
    cam: [0, 1.24, -3.75],
  },
  f22: {
    name: 'F-22A',
    mass: 25000,
    area: 78,
    low: 205000,
    fast: 205000,
    f0: 0,
    f1: 0,
    rate: 1,
    body: body4,
    glass: glass4,
    legs: legs4,
    jet: true,
    ctol: true, // needs a runway: no hover
    foot: 2.2,
    run: 100,
    vconv: 0,
    vout: 95,
    tIn: 5,
    tOut: 5,
    cr: 0.5,
    spool: 1.4,
    hsp: 3,
    vec: 0,
    brk: 3,
    acc: 4,
    yr: 0.6,
    snk: 0.13,
    trim: 0,
    c0: 0.05,
    ca: 3.5,
    st: 0.48,
    cd0: 0.017,
    k: 0.115,
    hcd: 0,
    wd: 0.043,
    alim: 1.05,
    ps: 1.5, // post-stall pitch rate, rad/s
    psa: 9, // no limit: it can turn over backwards
    psy: 0.95,
    gmax: 9,
    resp: 4.6,
    lev: 0.6,
    v0: 190,
    vs: 2.8,
    rr: 3.7,
    rollT: 5.6,
    tips: [
      [6.78, 0.12, 4.9],
      [1.9, 0.62, -1.4],
    ],
    cam: [0, 1.28, -4.95],
  },
};
/* Helicopters. rotor: the flight physics in game/helicopter.js */
KIND.blackhawk = {
  name: 'UH-60M Black Hawk',
  mass: UH60.mass,
  tune: UH60,
  size: 1.12,
  step: [-1.25, 0.2],
  body: body6,
  glass: glass6,
  heli: true,
  rotor: true,
  foot: FOOT6,
  v0: 55,
  vs: 1,
  cam: EYE6,
};
KIND.apache = {
  name: 'AH-64E Apache',
  mass: AH64.mass,
  tune: AH64,
  size: 1,
  step: [-1.1, 0.2],
  body: body7,
  glass: glass7,
  heli: true,
  rotor: true,
  foot: FOOT7,
  v0: 55,
  vs: 1,
  cam: EYE7,
};
/* A flying wing: heavy, slow to answer, and with little drag. It has no afterburner, no gun and no post-stall flight */
KIND.b2 = {
  ...KIND.f22,
  name: 'B-2A Spirit',
  mass: 105000,
  area: 478,
  low: 308000,
  fast: 308000,
  body: body8,
  glass: glass8,
  legs: legs8,
  own: true, // its own cockpit
  noPs: true,
  dry: true,
  size: 2.35,
  foot: FOOT8,
  belly: 1.3,
  spool: 0.5,
  c0: 0.1,
  ca: 3.9,
  st: 0.34,
  alim: 0.25,
  cd0: 0.0085,
  k: 0.055,
  wd: 0.16,
  mdd: 0.04, // the wave drag starts earlier, by this much of Mach 1
  gmax: 2,
  gp: 1.1, // hardest automatic pull, g
  clim: 0.17,
  bmax: 1.05,
  ps: 0,
  resp: 1.5,
  rollT: 0.9,
  rr: 0.45,
  hg: 0.35, // gentle height hold
  lev: 0.4,
  v0: 190,
  tips: [
    [26, 0.1, 6.6],
    [8.4, 0.2, 9.2],
  ],
  cam: EYE8,
};
export let kind = 'sirocco',
  Q = KIND.sirocco;
export function setKind(k) {
  if (!KIND[k]) k = 'sirocco';
  if (KIND[k].tune && KIND[k] !== Q) Object.assign(TU, KIND[k].tune);
  kind = k;
  Q = KIND[k];
  for (const q of Object.values(KIND)) q.body.visible = q === Q;
  if (Q.jet && !Q.own) Q.body.add(cock);
  // the shadow pictures must hold the whole aircraft
  const e = Q.own ? 34 : 20,
    f = Q.own ? 29 : 15;
  Object.assign(maskCam, { left: -e, right: e, top: e, bottom: -e });
  Object.assign(sunL.shadow.camera, { left: -f, right: f, top: f, bottom: -f });
  maskCam.updateProjectionMatrix();
  sunL.shadow.camera.updateProjectionMatrix();
  cock.position.set(Q.cam[0], Q.cam[1] - 1.36, Q.cam[2] + 2.55);
  $('air').value = k;
  if (Q.ctol && !S.landed) S.mode = S.hm = S.th = 0;
  if (Q.jet && !S.landed && S.v.length() < 120 && !S.mode) S.v.set(0, 0, -140).applyQuaternion(S.q);
}

// Cockpit
const dashC = document.createElement('canvas');
dashC.width = 1024;
dashC.height = 320;
export const dg = dashC.getContext('2d'),
  dashT = new THREE.CanvasTexture(dashC);
dashT.colorSpace = THREE.SRGBColorSpace;
export const cock = new THREE.Group();
const dash = add(
  cock,
  new THREE.PlaneGeometry(1.224, 0.281),
  new THREE.MeshBasicMaterial({ map: dashT, color: 0xbbbbbb }),
  0,
  1.025,
  -3.47,
  -0.3,
);
dash.castShadow = false;
const mPad = mat(0x1d2222, 0.9, 0.05);
add(
  cock,
  loft(
    [
      [-4.2, 0.34, 0.03, 0.92, 3],
      [-3.75, 0.56, 0.05, 1.14, 3],
      [-3.4, 0.58, 0.03, 1.175, 3],
    ],
    24,
  ),
  mPad,
);
add(cock, new THREE.BoxGeometry(1.1, 0.42, 0.06), mPad, 0, 0.97, -3.54, -0.3);
add(cock, new THREE.BoxGeometry(1.5, 0.05, 2.4), mPad, 0, 0.845, -2.5);
tube(cock, V3(0, 0.9, -3), V3(0, 1.04, -3.08), 0.016, mSteel);
add(cock, new THREE.BoxGeometry(0.2, 0.03, 0.03), mDark, 0, 1.04, -3.08);
cam.layers.enable(1);
export const maskCam = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 200),
  maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
export const ARMS = {
  b2: {
    gun: 0,
    mis: 16,
    bomb: true, // guided glide bombs: no motor
    rps: 0,
    mv: 200,
    kick: 0,
    muz: [[0, 0, 0]],
    bay: [
      [-1.2, -1.6, 0.6],
      [1.2, -1.6, 0.6],
    ],
  },
  blackhawk: {
    gun: 6000,
    mis: 0,
    rps: 100, // two guns of 3,000 rounds a minute
    mv: 853,
    kick: 0.2,
    sides: 1.5, // one gunner on each side
    turret: [0, -0.42, -1.95, 1.0],
    muz: [[-1.5, -0.4, -2.95]],
    bay: [],
  },
  apache: {
    gun: 1200,
    mis: 16,
    rps: 10.4, // 625 rounds a minute
    mv: 805,
    kick: 0.4,
    turret: [0, -1.34, -3.0, 1.48], // the gun follows the target; the last number is the length of the barrel
    muz: [[0, -1.34, -4.48]],
    bay: [
      [-2.0, -0.7, -0.8],
      [2.0, -0.7, -0.8],
    ],
  },
  f22: {
    gun: 480,
    mis: 6,
    rps: 100,
    mv: 1036,
    kick: 0.6,
    muz: [[1.45, 0.86, -1.5]],
    bay: [
      [-0.6, -1.1, 0.4],
      [0.6, -1.1, 0.4],
    ],
  },
  f35: {
    gun: 220,
    mis: 4,
    rps: 55,
    mv: 1036,
    kick: 0.62,
    muz: [[0, -1.21, -0.4]],
    bay: [
      [-0.65, -1.1, 0.7],
      [0.65, -1.1, 0.7],
    ],
  },
  khamsin: {
    gun: 600,
    mis: 2,
    rps: 9,
    mv: 860,
    kick: 0.7,
    muz: [
      [-0.12, -1.49, -8.8],
      [0.12, -1.49, -8.8],
    ],
    bay: [
      [-1.1, -2.2, 0.6],
      [1.1, -2.2, 0.6],
    ],
  },
  sirocco: {
    gun: 400,
    mis: 4,
    rps: 13,
    mv: 900,
    kick: 0.5,
    muz: [
      [-0.4, -0.7, -6.4],
      [0.4, -0.7, -6.4],
    ],
    bay: [
      [-0.55, -1.2, -0.6],
      [0.55, -1.2, -0.6],
    ],
  },
};
