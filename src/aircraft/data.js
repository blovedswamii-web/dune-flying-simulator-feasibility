/* Aircraft data (SI units), aircraft change and cockpit */
import * as THREE from 'three';
import { $, V3 } from '../core/util.js';
import { S } from '../core/state.js';
import { cam } from '../core/renderer.js';
import { add, body3, loft, mDark, mSteel, mat, tube } from './parts.js';
import { body2, glass2, legs2 } from './sirocco.js';
import { glass3, legs3 } from './f35.js';
import { body4, glass4, legs4 } from './f22.js';
import { body5, glass5, legs5 } from './halberd.js';

const KIND = {
  sirocco: {
    name: 'Sirocco',
    mass: 2600,
    area: 46,
    low: 42000,
    fast: 26500,
    f0: 4.6,
    f1: 8.4,
    rate: 1.35,
    body: body2,
    glass: glass2,
    legs: legs2,
    moth: true,
    foot: 2.5,
    run: 38,
    vconv: 140,
    vout: 32,
    tIn: 1.4,
    tOut: 2.2,
    cr: 0.5,
    spool: 4,
    hsp: 6,
    vec: 0.35,
    brk: 4.2,
    acc: 4.5,
    yr: 1.1,
    snk: 0.24,
    trim: 0.02,
    c0: 0.22,
    ca: 5.1,
    st: 0.29,
    cd0: 0.026,
    k: 0.052,
    hcd: 0.16,
    alim: 0.2,
    gmax: 6,
    resp: 5.5,
    lev: 0.55,
    v0: 62,
    vs: 1,
    cam: [0, 1.36, -2.55],
  },
  f35: {
    name: 'F-35B',
    mass: 17000,
    area: 42.7,
    low: 186000,
    fast: 125000,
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
    st: 0.5,
    cd0: 0.019,
    k: 0.12,
    hcd: 0.07,
    alim: 0.42,
    gmax: 7,
    resp: 4,
    lev: 0.18,
    v0: 165,
    vs: 2.6,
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
    st: 0.62,
    cd0: 0.017,
    k: 0.115,
    hcd: 0,
    wd: 0.026,
    alim: 0.55,
    gmax: 9,
    resp: 4.8,
    lev: 0.18,
    v0: 190,
    vs: 2.8,
    cam: [0, 1.28, -4.95],
  },
  halberd: {
    name: 'Halberd',
    mass: 15000,
    area: 50,
    low: 215000,
    fast: 165000,
    f0: 0,
    f1: 0,
    rate: 1,
    body: body5,
    glass: glass5,
    legs: legs5,
    jet: true,
    grav: true, // lift plates: hovers without a fan
    foot: 2.2,
    run: 92,
    vconv: 150,
    vout: 80,
    tIn: 1.8,
    tOut: 2.2,
    cr: 0.55,
    spool: 2.4,
    hsp: 4.5,
    vec: 0.8,
    brk: 6,
    acc: 8,
    yr: 0.9,
    snk: 0.16,
    trim: 0.03,
    c0: 0.05,
    ca: 3.6,
    st: 0.55,
    cd0: 0.016,
    k: 0.11,
    hcd: 0.05,
    wd: 0.024,
    alim: 0.46,
    gmax: 10,
    resp: 5.5,
    lev: 0.2,
    v0: 190,
    vs: 2.8,
    cam: [0, 1.02, -4.3],
  },
};
export let kind = 'sirocco',
  Q = KIND.sirocco;
export function setKind(k) {
  if (!KIND[k]) k = 'sirocco';
  kind = k;
  Q = KIND[k];
  for (const q of Object.values(KIND)) q.body.visible = q === Q;
  Q.body.add(cock);
  cock.position.set(Q.cam[0], Q.cam[1] - 1.36, Q.cam[2] + 2.55);
  $('air').value = k;
  dash.scale.set(Q.jet ? 1.36 : 1, 1, 1);
  dash.position.y = Q.jet ? 1.025 : 0.985;
  sideP.forEach((m) => (m.visible = !Q.jet));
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
body2.add(cock);
const dash = add(
  cock,
  new THREE.PlaneGeometry(0.9, 0.281),
  new THREE.MeshBasicMaterial({ map: dashT, color: 0xbbbbbb }),
  0,
  0.985,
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
export const sideC = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 320;
    return c;
  }),
  sideT = sideC.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }),
  sideP = [-1, 1].map((x, i) => {
    const g = new THREE.Group();
    g.position.set(x * 0.7, 1.03, -3.36);
    g.rotation.set(-0.3, -x * 0.5, 0, 'YXZ');
    cock.add(g);
    add(
      g,
      new THREE.PlaneGeometry(0.27, 0.27),
      new THREE.MeshBasicMaterial({ map: sideT[i], color: 0xbbbbbb }),
      0,
      0,
      0.035,
    ).castShadow = false;
    add(g, new THREE.BoxGeometry(0.33, 0.33, 0.05), mPad);
    return g;
  });
cam.layers.enable(1);
export const maskCam = new THREE.OrthographicCamera(-17, 17, 17, -17, 1, 200),
  maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
export const ARMS = {
  halberd: {
    gun: 360,
    mis: 4,
    rps: 24,
    mv: 1200,
    kick: 0.4,
    muz: [
      [-6.32, 0.36, -4.1],
      [6.32, 0.36, -4.1],
    ],
    bay: [
      [-0.9, -1.05, 0.4],
      [0.9, -1.05, 0.4],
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
  sirocco: {
    gun: 400,
    mis: 4,
    rps: 13,
    mv: 900,
    kick: 0.5,
    muz: [
      [-0.36, -0.32, -6.8],
      [0.36, -0.32, -6.8],
    ],
    bay: [
      [-1.45, -0.9, -1.8],
      [1.45, -0.9, -1.8],
    ],
  },
};
