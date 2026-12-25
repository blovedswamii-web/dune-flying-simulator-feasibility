/* Flares */
import * as THREE from 'three';
import { V3, exp, min, rnd, sin } from '../core/util.js';
import { S, state } from '../core/state.js';
import { gAt } from '../world/terrain.js';
import { U, scene } from '../core/renderer.js';
import { dMat } from './dust.js';

export const FN = 48,
  fP = new Float32Array(FN * 3).fill(-1e5),
  fA = new Float32Array(FN),
  fV = [...Array(FN)].map(() => [0, 0, 0, 0]);
let fq = 0,
  fT2 = 0;
const fGeo = new THREE.BufferGeometry();
fGeo.setAttribute('position', new THREE.BufferAttribute(fP, 3));
fGeo.setAttribute('a', new THREE.BufferAttribute(fA, 1));
const flares = new THREE.Points(
  fGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPx: dMat.uniforms.uPx },
    vertexShader:
      'attribute float a;uniform float uPx;varying float v;void main(){v=a;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(3.6*uPx/max(-m.z,1.),260.);}',
    fragmentShader:
      'varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(14.,7.5,2.8)*(exp(-r*r*70.)*3.+.10*exp(-r*r*9.))*v*step(r,1.),1.);}',
  }),
);
flares.frustumCulled = false;
flares.renderOrder = 16;
scene.add(flares);
export const popFlares = () => {
  if (state.playing && !S.landed && !S.dead && fq < 1) fq = 16;
};
export function flareTick(dt) {
  fT2 -= dt;
  while (fq > 0 && fT2 <= 0) {
    fT2 += 0.09;
    fq--;
    const q = fq % 2 ? 1 : -1,
      o = V3(q * 1.2, -0.4, 2.4)
        .applyQuaternion(S.q)
        .add(S.p),
      v = V3(q * (13 + rnd() * 7), -7 - rnd() * 5, 6)
        .applyQuaternion(S.q)
        .add(S.v);
    fP.set([o.x, o.y, o.z], state.flareNext * 3);
    fV[state.flareNext] = [v.x, v.y, v.z, 3.6 + rnd()];
    state.flareNext = (state.flareNext + 1) % FN;
  }
  if (fT2 < 0) fT2 = 0;
  for (let i = 0; i < FN; i++) {
    const v = fV[i];
    if (v[3] <= 0) {
      fA[i] = 0;
      continue;
    }
    v[3] -= dt;
    const d = exp(-dt * 0.95);
    v[0] *= d;
    v[1] = v[1] * d - 9 * dt;
    v[2] *= d;
    for (let c = 0; c < 3; c++) fP[i * 3 + c] += v[c] * dt;
    if (fP[i * 3 + 1] < gAt(fP[i * 3], fP[i * 3 + 2]) + 0.3) v[3] = min(v[3], 0.3);
    fA[i] = min(1, v[3] * 1.6) * (0.85 + 0.15 * sin(U.uTime.value * 50 + i * 9));
  }
  fGeo.attributes.position.needsUpdate = fGeo.attributes.a.needsUpdate = true;
}
