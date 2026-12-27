/* Shared, changing game state */
import * as THREE from 'three';
import { V3 } from './util.js';

/* Values that more than one file changes. */
export const state = {
  playing: false,
  ready: false,
  view: 0,
  scale: 1,
  ceil: 1,
  sandNext: 0,
  flareNext: 0,
  sea: false,
};
export const WIND = V3(26, 0, 11).normalize();
export const PL = V3(0.62, 0.31, -0.7).normalize();
export const S = {
  p: V3(),
  v: V3(),
  q: new THREE.Quaternion(),
  w: V3(),
  pow: 0.45,
  beat: 0,
  amp: 0,
  fold: 0,
  gear: 0,
  agl: 100,
  alpha: 0,
  g: 1,
  ias: 0,
  landed: false,
  dead: 0,
  hold: null,
  stall: 0,
  safe: null,
};
S.tuck = 0;
S.jt = S.gld = 0; // Sirocco: boosters, glide
S.glide = false;
S.ctl = V3();
S.hz = 0;
S.hov = 0;
Object.assign(S, {
  mode: 0,
  hm: 0,
  vc: 0,
  af: 0,
  ar: 0,
  th: 0,
  effC: 0.4,
  cy: 0,
  cv: 0,
  sink: 0,
  ab: 0,
  brake: 0,
}); // mode 0 = cruise, 1 = landing (hover) mode, 2 = leaving it
export const ST = { x: 0, z: 0, r: 2600, i: 0, on: false, left: 25, near: 0, fl: 0, flT: 6, warn: false };
export const K = {},
  I = { pitch: 0, roll: 0, yaw: 0, boost: 0, fold: 0, mx: 0, my: 0 }, // mx, my: mouse or joystick attitude
  mouse = { x: 0, y: 0, live: false },
  look = { x: 0, y: 0, on: false, t: 0 },
  tch = { x: 0, y: 0, t: 0 };
S.sweep = 0;
