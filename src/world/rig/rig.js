/* The rig Morrow over the sea of Orrin: puts the parts together, and moves the cranes, the flare and its smoke */
import * as THREE from 'three';
import { clamp, hypot, sin } from '../../core/util.js';
import { U, cam, scene } from '../../core/renderer.js';
import { inst, merge } from '../../core/meshes.js';
import { P, wrap } from '../terrain.js';
import { CRANES, FLARE, RIG } from './plan.js';
import { craneParts, rigParts } from './model.js';
import { rigMat, uRigP } from './steel.js';

let fine = null,
  parts = [],
  jibs = [],
  flame = null;
const o3 = new THREE.Object3D();
export const rigFar = (p) => hypot(wrap(p.x - RIG.x), p.y - 740, wrap(p.z - RIG.z));
export const flareFar = (p) =>
  hypot(wrap(p.x - RIG.x - FLARE.b[0]), p.y - FLARE.b[1], wrap(p.z - RIG.z - FLARE.b[2]));
const makeFlame = () => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      // a tongue of fire that the wind bends, then soot
      fragmentShader: `uniform sampler2D uNoise;uniform float uTime,uNight;varying vec2 v;void main(){vec2 p=vec2((v.x-.22)*1.7,v.y);float T=uTime;
 float w=(texture2D(uNoise,vec2(p.x*.35+.1,p.y*.45-T*.33)).r-.5),z=(texture2D(uNoise,vec2(p.x*.9,p.y*1.1-T*.72)).g-.5);
 float x=p.x-.55*p.y*p.y-(w*.36+z*.2)*smoothstep(0.,.45,p.y),r=.045+.13*smoothstep(0.,.3,p.y)*(1.-smoothstep(.35,.8,p.y+z*.3));
 float f=smoothstep(r,r*.15,abs(x))*smoothstep(0.,.02,p.y)*smoothstep(.74+w*.4,.35,p.y),h=smoothstep(r*.7,0.,abs(x))*(1.-smoothstep(.1,.5,p.y));
 vec3 c=mix(vec3(5.5,1.35,.14),vec3(9.,5.4,1.7),h)*f;
 float s=smoothstep(.26,.0,abs(x-.05))*smoothstep(.3,.6,p.y)*smoothstep(1.,.7,p.y)*smoothstep(.32,.66,texture2D(uNoise,vec2(p.x*.7,p.y*.8-T*.2)).b+.12)*.62*(1.-f);
 gl_FragColor=vec4(c+vec3(.05,.045,.04)*s*(1.-uNight*.9),clamp(f*.7+s,0.,1.));}`,
    }),
  );
  m.renderOrder = 6;
  m.frustumCulled = false;
  scene.add(m);
  return m;
};
export function buildRig(at) {
  RIG.x = ((at.x % P) + P) % P;
  RIG.z = ((at.z % P) + P) % P;
  uRigP.value = [RIG.x, RIG.z];
  const p = rigParts(),
    one = [{ x: 0, y: 0, z: 0 }],
    steel = rigMat(0),
    out = [
      inst(merge(p.s), steel, one),
      inst(merge(p.w), rigMat(1), one),
      inst(merge(p.c), rigMat(2), one),
      (fine = inst(merge(p.n), steel, one)),
    ];
  parts = out;
  jibs = CRANES.map((c) => inst(merge(craneParts(c.l, c.el)), steel, one));
  flame = makeFlame();
  // draw these first: the water behind them is then skipped
  for (const m of [...out, ...jibs]) m.renderOrder = -5;
  return [...out, ...jibs, flame];
}
export function rigTick() {
  if (!fine) return;
  const T = U.uTime.value,
    D = rigFar(cam.position);
  fine.visible = D < 1900;
  CRANES.forEach((c, i) => {
    c.a = c.a0 + 0.34 * sin(T * 0.021 + i * 2.1);
    o3.position.set(c.x, c.y, c.z);
    o3.rotation.set(0, c.a, 0);
    o3.updateMatrix();
    jibs[i].setMatrixAt(0, o3.matrix);
    jibs[i].instanceMatrix.needsUpdate = true;
  });
  const X = RIG.x + P * Math.round((cam.position.x - RIG.x) / P) + FLARE.b[0],
    Z = RIG.z + P * Math.round((cam.position.z - RIG.z) / P) + FLARE.b[2],
    s = 120 * (1 + 0.06 * sin(T * 1.7)) * clamp(1 + D / 30000, 1, 1.3);
  flame.scale.set(s, s, 1);
  flame.rotation.set(0, Math.atan2(cam.position.x - X, cam.position.z - Z), 0);
  // the foot of the flame is at 22 % of the width of the picture
  const c = Math.cos(flame.rotation.y),
    n = Math.sin(flame.rotation.y);
  flame.position.set(X + 0.28 * s * c, FLARE.b[1] + 4 + s / 2, Z - 0.28 * s * n);
}
export const flameAt = () => [
  flame.position.x - RIG.x,
  flame.position.y,
  flame.position.z - RIG.z,
  flame.scale.x,
  flame.visible ? 1 : 0,
];
export const rigSize = () => [...parts, ...jibs].map((m) => m.geometry.attributes.position.count / 3);
