/* Maths, random numbers and scratch vectors */
import * as THREE from 'three';

export const $ = (i) => document.getElementById(i),
  { sin, cos, abs, min, max, floor, sqrt, exp, PI, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed = 7;
export const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
export const eul = new THREE.Euler(0, 0, 0, 'YXZ'),
  tv = V3(),
  tw = V3(),
  qi = new THREE.Quaternion(),
  dq = new THREE.Quaternion();
export const cp = V3(),
  cq = new THREE.Quaternion();
