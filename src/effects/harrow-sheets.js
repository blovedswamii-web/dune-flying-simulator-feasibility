/* Sheets of sand that slide down a steep face, as one piece. Each lies on the ground that moves below it */
import * as THREE from 'three';
import { exp, hypot, min, sin, cos } from '../core/util.js';
import { state } from '../core/state.js';
import { hBase, wrap } from '../world/terrain.js';
import { COMMON, U, cam, scene } from '../core/renderer.js';
import { events, liftAt, rnd } from '../world/harrow/shift.js';
import { movers } from './sand.js';

const MAX = 40,
  A = 4,
  B = 9,
  V = A * B;
const pos = new THREE.BufferAttribute(new Float32Array(MAX * V * 3), 3),
  inf = new THREE.BufferAttribute(new Float32Array(MAX * V * 4), 4); // across, down, age, seed
const g = new THREE.BufferGeometry(),
  ix = [];
for (let s = 0; s < MAX; s++)
  for (let j = 0; j < B - 1; j++)
    for (let i = 0; i < A - 1; i++) {
      const a = s * V + j * A + i;
      ix.push(a, a + A, a + 1, a + 1, a + A, a + A + 1);
    }
g.setIndex(ix);
g.setAttribute('position', pos);
g.setAttribute('aI', inf);
const mesh = new THREE.Mesh(
  g,
  new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    vertexShader:
      'attribute vec4 aI;varying vec3 vW;varying vec4 vI;void main(){vI=aI;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:
      COMMON +
      `varying vec3 vW;varying vec4 vI;void main(){float u=vI.x,v=vI.y,t=vI.z;if(t<0.||t>1.)discard;
 vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.y<0.)n=-n;
 // threads of sand run faster than the sheet; its lower edge moves down and breaks up
 float a=texture2D(uNoise,vec2(u*.35+vI.w*7.,v*.22-t*.55+vI.w)).r,b=texture2D(uNoise,vec2(u*1.3+vI.w*3.,v*.5-t*1.5)).g,front=t*1.7,e=smoothstep(front,front-.35,v+.3*(a-.5))*smoothstep(t*1.9-1.1,t*1.9-.7,v+.25*(b-.5)+.02);
 float al=e*smoothstep(0.,.25,u+.2*(b-.5))*smoothstep(1.,.75,u-.2*(a-.5))*smoothstep(.22,.55,a*.6+b*.55)*smoothstep(0.,.08,t)*smoothstep(1.,.75,t);if(al<.02)discard;
 float lit=stormSh(vW)*dzSh(vW,.003);n=normalize(n+vec3(a-.5,0.,b-.5)*.5);
 vec3 c=vec3(.42,.265,.155)*(.72+.6*b)*(uSunE*lit*max(dot(n,uSun),0.)+amb(n)*3.14)/3.14;gl_FragColor=vec4(fogIt(c,vW),al*.93);}`,
  }),
);
mesh.frustumCulled = false;
mesh.renderOrder = 7;
mesh.visible = false;
scene.add(mesh);
export const sheets = Array.from({ length: MAX }, () => ({ t: 9, T: 1, base: new Float32Array(V) }));
let due = 0,
  ni = 0;
function start(x, z) {
  for (const s of sheets) if (s.t < s.T && hypot(s.x - x, s.z - z) < 13) return;
  const s = sheets[ni],
    k0 = ni * V,
    wide = 9 + 12 * rnd();
  if (s.t < s.T) return;
  // it follows the slope down from the crest
  let px = x,
    pz = z,
    dx = 0,
    dz = 0,
    n = 0;
  const H = (a, b) => hBase(a, b) + liftAt(a, b);
  for (let j = 0; j < B; j++) {
    const gx = (H(px + 4, pz) - H(px - 4, pz)) / 8,
      gz = (H(px, pz + 4) - H(px, pz - 4)) / 8,
      l = hypot(gx, gz);
    if (l > 0.3) n = j;
    if (j == 0 && l < 0.4) return;
    if (l > 0.05) ((dx = dx * 0.5 - (gx / l) * 0.5), (dz = dz * 0.5 - (gz / l) * 0.5));
    const q = hypot(dx, dz) || 1,
      w = wide * (0.7 + 0.5 * (j / B)) * min(1, 0.45 + j * 0.3);
    for (let i = 0; i < A; i++) {
      const o = (i / (A - 1) - 0.5) * w,
        X = px - (dz / q) * o,
        Z = pz + (dx / q) * o,
        k = k0 + j * A + i;
      pos.array[k * 3] = X;
      pos.array[k * 3 + 2] = Z;
      s.base[j * A + i] = hBase(X, Z);
      inf.array.set([i / (A - 1), j / (B - 1), 0, s.seed || 0.5], k * 4);
    }
    px += (dx / q) * 5;
    pz += (dz / q) * 5;
  }
  if (n < 2) return;
  Object.assign(s, { t: 0, T: 2.2 + 1.6 * rnd(), x, z, seed: rnd() });
  ni = (ni + 1) % MAX;
}
export let active = 0;
export function sheetTick(dt, near) {
  if (state.sea) return void (mesh.visible = false);
  if (dt && near && events.L.length) {
    due = min(due + (dt * events.slide) / 260, 3);
    while (due > 1) {
      due--;
      const q = events.L[(rnd() * events.L.length) | 0];
      if (q[3] > 0.08)
        start(cam.position.x + wrap(q[0] - cam.position.x), cam.position.z + wrap(q[2] - cam.position.z));
    }
  }
  active = 0;
  sheets.forEach((s, n) => {
    if (s.t > s.T + 0.2) return;
    s.t += dt;
    if (s.t < s.T) active++;
    for (let i = 0; i < V; i++) {
      const k = n * V + i;
      pos.array[k * 3 + 1] = s.base[i] + liftAt(pos.array[k * 3], pos.array[k * 3 + 2]) + 0.35;
      inf.array[k * 4 + 2] = s.t / s.T;
      inf.array[k * 4 + 3] = s.seed;
    }
  });
  mesh.visible = active > 0;
  if (active) pos.needsUpdate = inf.needsUpdate = true;
}
export function clearSheets() {
  for (const s of sheets) s.t = 9;
  inf.array.fill(9);
  mesh.visible = false;
}
movers.push((k, o) => {
  for (let i = k; i < pos.array.length; i += 3) pos.array[i] += o;
  for (const s of sheets) s[k ? 'z' : 'x'] += o;
});
