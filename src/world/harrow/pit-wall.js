/* Draws the walls of the open holes: a ring of sand on the rim, steep sides, and a floor in the dark */
import * as THREE from 'three';
import { PI, cos, sin } from '../../core/util.js';
import { COMMON, U, cam, scene } from '../../core/renderer.js';
import { hBase, wrap } from '../terrain.js';
import { deep, holes, isOpen, wave } from './opening.js';
import { liftAt } from './shift.js';
import { cutGround } from '../ground.js';

const NU = 160,
  E = [1.012, 1.004, 1.0, 0.985, 0.96, 0.93, 0.89, 0.84, 0.76, 0.66, 0.55, 0.42, 0.28, 0.12, 0.0],
  NV = E.length;
const list = [];
function build() {
  const ix = [];
  for (let j = 0; j < NV - 1; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      ix.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1);
    }
  for (let n = 0; n < 2; n++) {
    const g = new THREE.BufferGeometry();
    g.setIndex(ix);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NV * (NU + 1) * 3), 3));
    g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(NV * (NU + 1) * 3), 3)); // angle, ring, depth
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...U, uO: { value: new THREE.Vector4() }, uO2: { value: new THREE.Vector4() } },
        side: THREE.DoubleSide,
        vertexShader:
          'attribute vec3 aW;varying vec3 vW,vA;void main(){vA=aW;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader:
          COMMON +
          `uniform vec4 uO,uO2;varying vec3 vW,vA;void main(){
 vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,uCam-vW)<0.)n=-n;float D=length(uCam-vW),a=vA.x,d=vA.z;
 // sand runs down the sides without a stop
 float f1=texture2D(uNoise,vec2(a*3.,d*.03-uTime*.12)).r,f2=texture2D(uNoise,vec2(a*13.,d*.045-uTime*.24)).g,f3=nz(vW.xz+vW.y,5.).r;
 vec3 s=mix(vec3(.40,.25,.145),vec3(.27,.165,.10),smoothstep(1.,12.,d))*(.72+.3*f1+.4*f2)*(.85+.3*f3);
 n=normalize(n+vec3(f1-.5,0.,f2-.5)*.8);
 // the sun reaches a place only when the line to it leaves through the opening
 float lit=1.;if(d>.3){vec2 h=uSun.xz*(d/max(uSun.y,.02)),q=vW.xz+h-uO.xy;float c=cos(uO.z),k=sin(uO.z);vec2 e=vec2(q.x*c-q.y*k,q.x*k+q.y*c)/uO2.xy;lit=1.-smoothstep(.85,1.08,length(e));}
 lit*=stormSh(vW)*dzSh(vW,.003);float ao=exp(-d*.085);
 vec3 col=s*(uSunE*lit*max(dot(n,uSun),0.)+amb(n)*3.14*ao+uSunE*uSun.y*.10*ao*ao)/3.14;gl_FragColor=vec4(fogIt(col,vW),1.);}`,
      }),
    );
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    list.push(m);
  }
  return list;
}
export const buildWalls = build;
export function drawWalls() {
  const on = isOpen();
  cutGround(on);
  holes.forEach((o, n) => {
    const m = list[n];
    if (!m) return;
    m.visible = o.q > 0.02;
    if (!m.visible) return;
    const p = m.geometry.attributes.position.array,
      w = m.geometry.attributes.aW.array,
      cx = cam.position.x + wrap(o.x - cam.position.x),
      cz = cam.position.z + wrap(o.z - cam.position.z),
      c = cos(o.yaw),
      s = sin(o.yaw),
      D = o.D * Math.min(1, o.q * 1.4);
    for (let i = 0; i <= NU; i++) {
      const t = (i / NU) * 2 * PI,
        r = wave(t, o.s) * o.q,
        u = cos(t) * o.a * r,
        v = sin(t) * o.b * r;
      for (let j = 0; j < NV; j++) {
        const e = E[j],
          x = cx + (u * c + v * s) * e,
          z = cz + (-u * s + v * c) * e,
          k = (j * (NU + 1) + i) * 3,
          d = e < 1 ? D * deep(e) : 0;
        p[k] = x;
        p[k + 1] = hBase(x, z) + liftAt(x, z) - d + (j < 3 ? 0.05 : 0);
        p[k + 2] = z;
        w[k] = i / NU;
        w[k + 1] = e;
        w[k + 2] = d;
      }
    }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.aW.needsUpdate = true;
    m.material.uniforms.uO.value.set(cx, cz, o.yaw, o.q);
    m.material.uniforms.uO2.value.set(o.a * o.q, o.b * o.q, D, 0);
    U.uHo.value[n].set(o.x, o.z, o.yaw, o.s);
    U.uHo2.value[n].set(o.a * o.q, o.b * o.q, 1, 0);
  });
  holes.forEach((o, n) => o.q <= 0.02 && (U.uHo2.value[n].z = 0));
}
