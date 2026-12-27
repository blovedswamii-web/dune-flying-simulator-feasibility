/* The Sirocco: a heavy assault ornithopter. This file joins its modules */
import * as THREE from 'three';
import { rnd } from '../core/util.js';
import { craft, mat } from './parts.js';
import { hull } from './sirocco/hull.js';
import { cabin } from './sirocco/cabin.js';
import { gear } from './sirocco/gear.js';
import { wings } from './sirocco/wings.js';

// The terrain uses the shared random sequence. This loop uses up the numbers that the first paint took,
// so that a new aircraft does not move the map.
for (let i = 0; i < 13000; i++) rnd();
export const body2 = new THREE.Group();
craft.add(body2);
body2.add(hull, cabin, gear, wings);
export const mGlassD = new THREE.MeshPhysicalMaterial({
    color: 0x0b1012,
    roughness: 0.06,
    metalness: 0.7,
    clearcoat: 1,
  }),
  mGun = mat(0x33383b, 0.45, 0.8);
export { glass2 } from './sirocco/cabin.js';
