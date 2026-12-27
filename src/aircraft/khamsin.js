/* The Khamsin: a heavy armoured ornithopter for patrol, escort and rescue. This file joins its modules */
import * as THREE from 'three';
import { S } from '../core/state.js';
import { craft } from './parts.js';
import { O, TU } from './sirocco/tuning.js';
import { hull, live, makeFins } from './khamsin/hull.js';
import { dustK, glassK, glazing, tint } from './khamsin/glazing.js';
import { cabin } from './khamsin/cabin.js';
import { makeWings } from './khamsin/wings.js';
import { makeGear } from './khamsin/gear.js';
import { EYE } from './khamsin/config.js';

export const body5 = new THREE.Group();
body5.visible = false;
craft.add(body5);
hull.add(glazing, dustK);
export const wings5 = makeWings(O, S, TU),
  gear5 = makeGear(O.comp),
  fins5 = makeFins(live);
body5.add(hull, live, cabin, glassK, tint, wings5.group, gear5.group);
export { glassK as glass5, tint as tint5 };

/* The outside of another Khamsin, for the escorts. It shares the shapes, so it needs little memory */
export function makeKhamsin(o, s, k) {
  const group = new THREE.Group(),
    h = hull.clone(),
    w = makeWings(o, s, k),
    g = makeGear(o.comp),
    far = new THREE.Group();
  makeFins(far);
  const pane = glassK.clone();
  pane.material = glassK.material.clone();
  pane.material.opacity = 1; // nobody sits behind this glass
  pane.material.transparent = false;
  pane.material.depthWrite = true;
  group.add(h, w.group, g.group, far, pane);
  group.traverse((q) => (q.receiveShadow = q.castShadow = false));
  return { group, wings: w, gear: g };
}
void EYE;
