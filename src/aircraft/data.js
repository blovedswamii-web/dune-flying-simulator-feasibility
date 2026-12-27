/* Aircraft data (SI units), aircraft change and cockpit */
import * as THREE from 'three';
import { $, V3 } from '../core/util.js';
import { S } from '../core/state.js';
import { cam } from '../core/renderer.js';
import { add, body3, loft, mDark, mSteel, mat, tube } from './parts.js';
import { body2, glass2 } from './sirocco.js';
import { SIROCCO, TU } from './sirocco/tuning.js';
import { body5, glass5 } from './khamsin.js';
import { EYE, FOOT, KHAMSIN } from './khamsin/config.js';
import { glass3, legs3 } from './f35.js';
import { body4, glass4, legs4 } from './f22.js';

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
export let kind = 'sirocco',
  Q = KIND.sirocco;
export function setKind(k) {
  if (!KIND[k]) k = 'sirocco';
  if (KIND[k].tune && KIND[k] !== Q) Object.assign(TU, KIND[k].tune);
  kind = k;
  Q = KIND[k];
  for (const q of Object.values(KIND)) q.body.visible = q === Q;
  if (Q.jet) Q.body.add(cock);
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
