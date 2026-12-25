/* Dust and speed streaks */
import * as THREE from 'three';
import { rnd } from '../core/util.js';
import { COMMON, U, scene } from '../core/renderer.js';

export const DN = 1500,
  dP = new Float32Array(DN * 3).fill(-1e5),
  dA = new Float32Array(DN * 2),
  dV = [...Array(DN)].map(() => [0, 0, 0, 0, 1, 1]);
let di = 0;
export const dGeo = new THREE.BufferGeometry();
dGeo.setAttribute('position', new THREE.BufferAttribute(dP, 3));
dGeo.setAttribute('aA', new THREE.BufferAttribute(dA, 2));
export const dMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { ...U, uPx: { value: 800 } },
  vertexShader: `attribute vec2 aA;uniform float uPx;varying float vA;varying vec3 vW;void main(){vA=aA.x;vW=position;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aA.y*uPx/max(-m.z,1.),380.);}`,
  fragmentShader:
    COMMON +
    `uniform vec3 uDuC;varying float vA;varying vec3 vW;void main(){vec2 q=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(q))*vA*(.4+.9*texture2D(uNoise,q*.25+vA+vW.xz*.002).r);vec3 c=uDuC*(uSunE*(.2+.45*max(uSun.y,.1))+amb(vec3(0.,1.,0.))*3.14)/3.14;gl_FragColor=vec4(fogIt(c,vW),a);}`,
});
const dust = new THREE.Points(dGeo, dMat);
dust.frustumCulled = false;
dust.renderOrder = 12;
scene.add(dust);
export const puff = (x, y, z, vx, vy, vz, life, size) => {
  const v = dV[di];
  dP.set([x, y, z], di * 3);
  v[0] = vx;
  v[1] = vy;
  v[2] = vz;
  v[3] = life;
  v[4] = life;
  v[5] = size;
  di = (di + 1) % DN;
};
export const SN = 260,
  sO = [...Array(SN)].map(() => [rnd() * 90, rnd() * 90, rnd() * 90]),
  sP = new Float32Array(SN * 6),
  sGeo = new THREE.BufferGeometry();
sGeo.setAttribute('position', new THREE.BufferAttribute(sP, 3));
export const sMat = new THREE.LineBasicMaterial({
    color: 0xffe6c8,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
  }),
  streaks = new THREE.LineSegments(sGeo, sMat);
streaks.frustumCulled = false;
streaks.renderOrder = 13;
scene.add(streaks);
