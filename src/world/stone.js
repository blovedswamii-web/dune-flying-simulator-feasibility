/* Natural floating stone: one shape function, used for the mesh and for collisions */
import * as THREE from 'three';
import { PI, abs, cos, floor, hypot, max, min, sin, sqrt } from '../core/util.js';
import { COMMON, U } from '../core/renderer.js';
import { P } from './terrain.js';

const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/* value noise, -1 to 1 */
export function n3(x, y, z) {
  const i = floor(x),
    j = floor(y),
    k = floor(z);
  let u = x - i,
    v = y - j,
    w = z - k;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  w *= w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t,
    e = (b, c) => l(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return l(l(e(0, 0), e(1, 0), v), l(e(0, 1), e(1, 1), v), w) * 2 - 1;
}
/* A stone: big fracture planes, then spurs, cracks, layers and small breaks.
   ax = half length, half height up, half height down, half width; f = size of the detail in metres */
export function makeStone(seed, ax, f, spurs = [], np = 46, vary = 0.24) {
  const pl = [];
  for (let i = 0; i < np; i++) {
    const y = 1 - (2 * (i + 0.5)) / np,
      t = i * 2.39996 + seed,
      r = sqrt(1 - y * y),
      n = [r * cos(t), y, r * sin(t)],
      up = y > 0 ? ax[1] : ax[2];
    pl.push([...n, hypot(n[0] * ax[0], n[1] * up, n[2] * ax[3]) * (1 - vary * hash(i, seed, 7))]);
  }
  /* distance from the centre to the surface along a unit direction */
  return (x, y, z) => {
    // soft minimum over the planes, so that edges are worn and not sharp
    let s = 0;
    for (const p of pl) {
      const d = p[0] * x + p[1] * y + p[2] * z;
      if (d < 0.05) continue;
      const q = (d / p[3]) ** 2,
        q3 = q * q * q;
      s += q3 * q3 * q;
    }
    let r = s ** (-1 / 14);
    for (const q of spurs) {
      const d = x * q[0] + y * q[1] + z * q[2];
      if (d > 0.4) r += q[3] * Math.exp((d - 1) * q[4]);
    }
    const o = seed * 17.3;
    r *= 1 + 0.17 * n3((x * r) / (f * 9) + o, (y * r) / (f * 9), (z * r) / (f * 9));
    const X = x * r,
      Y = y * r,
      Z = z * r,
      ridge = 1 - abs(n3(X / (f * 4.6) + o, Y / (f * 5.5), Z / (f * 4.6))),
      crack = 1 - abs(n3(X / (f * 2) + 9, Y / (f * 11) + o, Z / (f * 2))),
      bed = (Y + f * 0.7 * n3(X / (f * 7), o, Z / (f * 7))) / (f * 1.05),
      led = bed - floor(bed),
      hard = 0.35 + 0.65 * hash(floor(bed), seed, 3);
    return (
      r -
      f * 1.1 * ridge ** 3 -
      f * 0.95 * crack ** 7 +
      f * 0.42 * hard * (min(1, led * 5) - led * 0.8) +
      f * 0.2 * n3(X / (f * 0.8), Y / (f * 0.8) + o, Z / (f * 0.8))
    );
  };
}
/* Mesh over a cube sphere. cut(a, y, c) = height of the open valley floor above the centre, or null. */
export function stoneGeo(rad, ax, res, cut) {
  const ids = new Map(),
    pos = [],
    idx = [],
    V = (x, y, z) => {
      const key = (x * res + res) * 4e6 + (y * res + res) * 2e3 + z * res + res,
        k = Math.round(key);
      if (ids.has(k)) return ids.get(k);
      const t = (v) => Math.tan((v * PI) / 4);
      let X = t(x) * ax[0],
        Y = t(y) * (ax[1] + ax[2]) * 0.5,
        Z = t(z) * ax[3];
      const l = hypot(X, Y, Z);
      X /= l;
      Y /= l;
      Z /= l;
      let r = rad(X, Y, Z);
      if (cut && Y * r > cut(X * r, Z * r)) {
        let a = 0,
          b = r;
        for (let i = 0; i < 18; i++) {
          const m = (a + b) / 2;
          if (Y * m > cut(X * m, Z * m)) b = m;
          else a = m;
        }
        r = a;
      }
      const n = pos.length / 3;
      pos.push(X * r, Y * r, Z * r);
      ids.set(k, n);
      return n;
    };
  for (let d = 0; d < 3; d++)
    for (const s of [-1, 1])
      for (let i = 0; i < res; i++)
        for (let j = 0; j < res; j++) {
          const q = (a, b) => {
            const u = (2 * (i + a)) / res - 1,
              v = (2 * (j + b)) / res - 1;
            return d == 0 ? V(s, u, v) : d == 1 ? V(v, s, u) : V(u, v, s);
          };
          const a = q(0, 0),
            b = q(1, 0),
            c = q(1, 1),
            e = q(0, 1);
          if (s > 0) idx.push(a, b, c, a, c, e);
          else idx.push(a, c, b, a, e, c);
        }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // cavities: how far a point lies below its neighbours. Dark in cracks, pale on worn edges.
  const n = pos.length / 3,
    sum = new Float32Array(n * 3),
    cnt = new Uint8Array(n),
    N = g.attributes.normal.array,
    ao = new Float32Array(n);
  for (let t = 0; t < idx.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = idx[t + k],
        b = idx[t + ((k + 1) % 3)];
      for (let m = 0; m < 3; m++) sum[a * 3 + m] += pos[b * 3 + m];
      cnt[a]++;
    }
  for (let i = 0; i < n; i++) {
    let d = 0,
      e = 0;
    for (let m = 0; m < 3; m++) {
      const v = sum[i * 3 + m] / cnt[i] - pos[i * 3 + m];
      d += v * N[i * 3 + m];
      e += v * v;
    }
    ao[i] = max(-1, min(1, (d / (sqrt(e) + ax[0] / res)) * 1.6));
  }
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  return g;
}
/* Grey layered stone: joints, bedding, wet streaks, salt, and lichen where rain can fall */
export const stoneMat = () =>
  new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `uniform vec3 uCam;attribute float ao;varying vec3 vW,vN,vL;varying float vA;void main(){mat4 m=instanceMatrix;m[3].xz+=${P}.*floor((uCam.xz-m[3].xz)/${P}.+.5);vec4 w=m*vec4(position,1.);vW=w.xyz;vL=mat3(length(m[0].xyz),0.,0.,0.,length(m[1].xyz),0.,0.,0.,length(m[2].xyz))*position;vN=normalize(mat3(m)*normal);vA=ao;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      COMMON +
      `varying vec3 vW,vN,vL;varying float vA;uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL;
vec3 tri(vec3 p,vec3 a,float s){return nz(p.zy,s)*a.x+nz(p.xz,s)*a.y+nz(p.xy,s)*a.z;}
void main(){vec3 n=normalize(vN),V=uCam-vW;float D=length(V);V/=D;vec3 a=pow(abs(n),vec3(3.));a/=a.x+a.y+a.z;float up=smoothstep(.45,.85,n.y),wl=1.-smoothstep(.45,.9,abs(n.y));
 vec3 t0=tri(vL,a,410.),t1=tri(vL,a,97.),t2=tri(vL,a,23.),t3=D<1400.?tri(vL,a,5.3):vec3(.5),t4=D<160.?tri(vL,a,1.2):vec3(.5);
 // vertical joints and thin beds
 vec3 lv=vL*vec3(1.,.13,1.);float jt=abs(nz(lv.zy,61.).r*a.x+nz(lv.xy,61.).r*a.z-.5*(a.x+a.z))*2.,cr=(1.-smoothstep(.0,.075,jt))*wl;
 float y=vL.y+t0.g*17.+t1.r*3.,b1=texture2D(uNoise,vec2(.31,y/170.)).r,b2=texture2D(uNoise,vec2(.77,y/31.)).g;
 vec3 c=mix(vec3(.098,.096,.094),vec3(.235,.222,.200),smoothstep(.34,.66,b1*.6+t1.g*.4));c=mix(c,vec3(.345,.315,.265),smoothstep(.58,.74,b2)*.5);
 c=mix(c,vec3(.23,.15,.095),smoothstep(.56,.74,t1.r*.5+t0.r*.5)*.45); // iron stain
 c*=.55+.42*t2.r+.36*t3.g+.26*(t4.r-.5)+.1;
 float st=nz(vec2(dot(vL.xz,normalize(vec2(n.z,-n.x)+1e-4)),vL.y*.05),47.).r;c*=mix(1.,smoothstep(.28,.62,st)*.62+.45,wl); // water streaks
 c=mix(c,vec3(.50,.49,.45),smoothstep(.62,.76,st)*wl*.35*smoothstep(.45,.7,t0.b*.4+t1.b*.6)); // salt
 float li=smoothstep(.44,.62,t1.r*.5+t2.g*.35+t0.g*.25)*up;c=mix(c,mix(vec3(.105,.115,.055),vec3(.20,.185,.095),t3.r),li*.72);
 c=mix(c,vec3(.27,.245,.205)*(.7+.6*t3.r),up*(1.-li)*.5);
 c*=(1.-.6*cr)*clamp(1.-vA*.75,.35,1.45);
 float h=t1.r*2.6*(1.-smoothstep(1200.,5000.,D)*.7)+t2.r*.75*(1.-smoothstep(500.,1800.,D))+t3.r*.17*(1.-smoothstep(120.,450.,D))+t4.r*.035-cr*.8*(1.-smoothstep(400.,1500.,D))+smoothstep(.45,.6,b2)*.7*(1.-smoothstep(900.,3000.,D));{vec3 nb=bump(n,vW,h,.6);n=normalize(mix(n,nb,.72));}
 float lit=stormSh(vW)*smoothstep(-.06,.16,dot(normalize(vN),uSun));{vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.)))&&n.y>.4)lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;}
 vec3 sea=vec3(.03,.13,.14)*uSunE*max(uSun.y,0.)*max(-n.y*.6+.4,0.)*.55; // light that the sea throws up
 vec3 o=c*(uSunE*lit*max(dot(n,uSun),0.)+amb(n)*3.14*clamp(1.-vA*.8,.4,1.)+sea*3.14)/3.14;
 gl_FragColor=vec4(fogIt(o,vW),1.);}`,
  });
