/* Draws the harrow that is nearest to the surface. The shapes bend along the path in the vertex shader */
import * as THREE from 'three';
import { V3, abs, clamp, lerp, max, ss } from '../../core/util.js';
import { hAt, wrap } from '../terrain.js';
import { COMMON, R, U, cam, scene } from '../../core/renderer.js';
import { CFG, HALF_W } from './config.js';
import { along, high } from './sim.js';
import { SKIN, harrowGeo, sheetGeo } from './shape.js';

const M = 64;
const data = new Float32Array(M * 3 * 4),
  nodes = new THREE.DataTexture(data, M, 3, THREE.RGBAFormat, THREE.FloatType);
export const uB = {
  uBn: { value: nodes },
  uBk: { value: 1 },
  uBl: { value: 420 },

  uBp: { value: 0 },
  uOp: { value: 0 }, // mouth: 0 shut, 1 wide open
};
export const den = new THREE.Scene();
den.visible = false;
scene.add(den);
const BEND = `uniform sampler2D uBn;uniform float uBk,uBl,uBp;attribute vec4 aC;
vec4 nd(float u,int r){u=clamp(u,0.,${M - 1}.);int i=int(min(floor(u),${M - 2}.));return mix(texelFetch(uBn,ivec2(i,r),0),texelFetch(uBn,ivec2(i+1,r),0),u-float(i));}
vec4 bend(vec3 b,vec3 nb,out vec3 n,out vec3 side){
 float wv=sin(b.z*.052-uBp*1.6);b.xy*=1.+.018*wv*smoothstep(20.,90.,b.z); // slow squeeze that runs to the tail
 b*=uBk;float u=b.z/uBl*${M - 1}.;vec4 p=nd(u,0),t=nd(u,1);vec3 T=normalize(t.xyz),r=normalize(cross(T,vec3(0.,1.,0.))),v=cross(r,T);
 float rl=t.w*900.*uBk;rl=clamp(rl,-.16,.16);vec3 r2=r*cos(rl)+v*sin(rl);v=v*cos(rl)-r*sin(rl);r=r2; // it leans into a turn
 float ex=b.z<0.?-b.z:min(uBl-b.z,0.);n=normalize(r*nb.x+v*nb.y-T*nb.z);side=r;return vec4(p.xyz+T*ex+r*b.x+v*b.y,p.w);}`;
const vert = (depth) =>
  `precision highp float;precision highp sampler2D;${BEND}varying vec3 vW,vN,vL,vS;varying vec4 vC;varying float vP;uniform float uOp;attribute vec4 aO;
void main(){vec3 b=position,s;b+=aO.xyz*(smoothstep(aO.w,1.,uOp)+.05*sin(uBp*2.+aO.w*19.)*uOp);float m=floor(aC.x+.5);if(m==${SKIN.fringe}.){float f=aC.w*aC.w;b.y+=f*7.*sin(b.z*.1-uBp*3.);b.z+=f*3.*cos(b.z*.1-uBp*3.);}
 if(m==${SKIN.raker}.)b.z+=aC.w*2.2*sin(uBp*1.3+b.x*.12);
 vec4 w=bend(b,normal,vN,s);vW=w.xyz;vP=w.w;vL=position;vS=normal;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz,1.);}`;
export const hide = new THREE.ShaderMaterial({
  uniforms: { ...U, ...uB },
  side: THREE.DoubleSide,
  vertexShader: vert(),
  fragmentShader:
    COMMON +
    `varying vec3 vW,vN,vL,vS;varying vec4 vC;varying float vP;
void main(){vec3 n=normalize(vN),V=uCam-vW;float D=length(V);V/=D;if(dot(n,V)<-.15&&int(vC.x+.5)==4)n=-n;
 int m=int(vC.x+.5);vec2 q=m==${SKIN.raker}||m==${SKIN.muscle}?vec2(vL.x,vL.y):vec2(atan(vL.x,vL.y*1.6)*30.,vL.z);
 float n1=nz(q,83.).r,n2=nz(q,17.).g,n3=nz(q,3.7).r,fd=1.-smoothstep(350.,1600.,D),nr=1.-smoothstep(60.,420.,D),ro=.85,ao=vC.y,wet=0.;vec3 a;
 float gr=nz(vec2(q.x*1.6,q.y*.13),11.).r; // grooves and scratches run along the body
 if(m==0||m==2){ // plates: slate that the sand has worn pale at the edges, with mineral crusts
  a=mix(vec3(.082,.080,.080),vec3(.205,.158,.118),smoothstep(.3,.72,n1*.55+vC.z*.45));if(m==2)a=mix(vec3(.30,.265,.215),vec3(.44,.39,.32),n1);
  a*=.62+.75*n2;a=mix(a,a*.45,smoothstep(.56,.40,gr)*.7*fd);
  float wear=smoothstep(.55,1.,vC.w+.35*(n3-.5))*.75+.25*smoothstep(.62,.75,n2);a=mix(a,vec3(.40,.35,.275),wear*.62*(.5+n3));
  a=mix(a,vec3(.47,.43,.36),smoothstep(.64,.74,n1*.5+n3*.5)*.5);a=mix(a,vec3(.25,.115,.06),smoothstep(.60,.78,nz(q,29.).b)*.35);
  float cr=smoothstep(.035,.0,abs(nz(q,23.).g-.5))*nr;a*=1.-.55*cr;ao*=1.-.4*cr;
  vec3 b=vec3(nz(q+vec2(.35,0.),4.1).r-n3,0.,nz(q+vec2(0.,.35),4.1).r-n3);n=normalize(n+(b.x*normalize(cross(n,vec3(0.,1.,.01)))+b.z*vec3(0.,1.,0.))*1.6*fd);
 }else if(m==1||m==6){a=mix(vec3(.085,.052,.040),vec3(.205,.105,.066),n2*.6+n1*.4);a*=.7+.5*sin(vL.z*2.1+3.*n2)*.3+.3*n3;ro=.7;if(m==6)a=mix(a,vec3(.30,.24,.18),smoothstep(.6,1.,vC.w)*.6);}
 else if(m==3){float st=sin(q.x*1.9+4.*n1);a=mix(vec3(.10,.043,.032),vec3(.27,.135,.092),.5+.35*st*n2+.3*(n1-.5));a*=.75+.4*sin(vL.z*.42);ro=.55;wet=.35;}
 else if(m==4){a=mix(vec3(.15,.10,.07),vec3(.42,.36,.27),vC.w*.8+.25*vC.z);a*=.75+.5*n3;ro=.6;}
 // sand lies on it when it comes up; it runs off steep places first and stays in the gaps
 float up=n.y,rec=1.-ao,cv=smoothstep(.0,.42,vP*1.55-(1.-up)*.72+rec*.5-.38+.35*(n2-.5))*(m==4?.4:1.);
 cv=max(cv,rec*.55*smoothstep(.1,.7,up)*float(m<3));a=mix(a,vec3(.43,.295,.185)*(.8+.4*n3),cv);ro=mix(ro,.95,cv);wet*=1.-cv;
 vec2 sp=(vW.xz/16.+.5)/TN;float gy=texture2D(uN,sp).w,lit=(1.-smoothstep(0.,6.,shD(sp)-max(vW.y-gy,0.)))*stormSh(vW)*dzSh(vW+n*1.2,.0011);
 if(m==3||m==4)lit*=smoothstep(.02,.5,ao);
 float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),.05);vec3 h=normalize(V+uSun);float r2=ro*ro;r2*=r2;float nh=max(dot(n,h),0.),d=nh*nh*(r2-1.)+1.,s2=min(r2/(3.14*d*d)*.25/max(nl+nv*.5,.25),6.);
 vec3 f=vec3(.035)+.08*wet;float sky=ao*mix(.4,1.,smoothstep(-.6,.6,n.y));
 vec3 c=a*(uSunE*lit*nl/3.14+amb(n)*sky)+uSunE*lit*nl*s2*f*ao;
 gl_FragColor=vec4(fogIt(c,vW),1.);}`,
});
const shade = new THREE.ShaderMaterial({
  uniforms: { ...U, ...uB },
  side: THREE.DoubleSide,
  colorWrite: false,
  vertexShader: vert(),
  fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
});
const sheetM = new THREE.ShaderMaterial({
  uniforms: { ...U, ...uB },
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
  vertexShader: `precision highp float;precision highp sampler2D;${BEND}varying vec3 vW;varying vec4 vC;varying float vA;
void main(){vec3 n,s;vec4 w=bend(position,normal,n,s);float v=aC.y,u=position.z*uBk/uBl*${M - 1}.;w.xyz+=s*sign(position.x)*3.*uBk*sqrt(v+.01)*smoothstep(4.,20.,abs(position.x));w.y-=v*(.35+.65*v)*aC.w*uBk;
 vA=nd(u,2).x;vC=aC;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz,1.);}`,
  fragmentShader:
    COMMON +
    `varying vec3 vW;varying vec4 vC;varying float vA;void main(){if(vA<.02)discard;float t=uTime;vec2 u=vec2(vC.x*2.+vC.z*7.,vC.y*vC.w*.05-t*.42*(1.+vC.y));float a=texture2D(uNoise,u*vec2(.16,.3)).r*.6+texture2D(uNoise,u*vec2(.5,.7)).g*.6;
 float e=smoothstep(0.,.22,vC.x)*smoothstep(1.,.78,vC.x),al=smoothstep(.86-.5*vA,1.-.3*vA,a)*e*(1.-vC.y*vC.y)*min(vA*2.5,1.);if(al<.01)discard;
 float lit=stormSh(vW)*dzSh(vW,.003);vec3 c=mix(vec3(.46,.31,.20),vec3(.60,.44,.30),a)*(uSunE*lit*.42+amb(vec3(0.,1.,0.))*2.2)/3.14;gl_FragColor=vec4(fogIt(c,vW),al*.9);}`,
});
const lods = new Map(); // shapes, one set for each animal that was seen. At most two sets stay in memory
let mesh = null,
  sheets = null,
  rtS = null;
const sCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10);
export const info = { tris: 0, lod: -1, sets: 0 };
function shapes(h) {
  let q = lods.get(h.id);
  if (!q) {
    q = [null, null, null];
    lods.set(h.id, q);
    for (const [id, l] of lods)
      if (lods.size > 2 && id != h.id) {
        l.forEach((g) => g?.dispose());
        lods.delete(id);
      }
  }
  info.sets = lods.size;
  return q;
}
const o = { x: 0, y: 0, z: 0 },
  o2 = { x: 0, y: 0, z: 0 },
  mid = V3(),
  dir = V3(),
  rt = V3(),
  upv = V3();
/* Places the skeleton and works out which part is free of the sand */
export function drawHarrow(h, dt) {
  U.uHzOn.value = 0;
  if (!mesh) {
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), hide);
    sheets = new THREE.Mesh(sheetGeo(), sheetM);
    mesh.frustumCulled = sheets.frustumCulled = false;
    sheets.renderOrder = 9;
    den.add(mesh, sheets);
    const t = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType);
    rtS = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: t, depthBuffer: true });
    U.uHz.value = t;
  }
  den.visible = false;
  info.tris = 0;
  if (!h) return;
  h.cover = h.cover || new Float32Array(M).fill(1);
  const cx = cam.position.x,
    cz = cam.position.z,
    ox = cx + wrap(h.x - cx) - h.x,
    oz = cz + wrap(h.z - cz) - h.z;
  const lag = h.lag || 0;
  let free = 0,
    lx = 0,
    lz = 0;
  h.shed = 0;
  for (let i = 0; i < M; i++) {
    const s = (i / (M - 1)) * h.L;
    along(h, s + lag, o);
    along(h, max(s + lag - 3 * h.k - 2, 0), o2);
    let tx = o2.x - o.x,
      ty = o2.y - o.y,
      tz = o2.z - o.z,
      l = Math.hypot(tx, ty, tz);
    if (l < 0.5) {
      tx = -Math.sin(h.yaw);
      tz = -Math.cos(h.yaw);
      ty = Math.tan(h.pitch);
      l = Math.hypot(tx, ty, tz);
    }
    // height of the back above the moving ground beside it
    const g = hAt(o.x, o.z),
      e = o.y + high(i / (M - 1)) * h.k - g,
      out = ss(0, 8 * h.k, e);
    if (e > 0) free = max(free, e);
    const c = h.cover[i];
    h.cover[i] = clamp(out > 0.02 ? c - dt * out * 0.13 * (0.25 + c) : c + dt * 0.5);
    const shed = out * ss(0.05, 0.5, c) * (0.3 + 0.7 * c);
    h.shed = max(h.shed, shed);
    data.set([o.x + ox, o.y, o.z + oz, h.cover[i]], i * 4);
    const cur = i ? (tx * lz - tz * lx) / (l * (h.L / (M - 1))) : 0;
    data.set([tx / l, ty / l, tz / l, cur], (M + i) * 4);
    data.set([shed, out, 0, 0], (2 * M + i) * 4);
    lx = tx / l;
    lz = tz / l;
  }
  data[M * 4 + 3] = data[M * 4 + 7];
  h.free = free;
  if (free <= 0 && !CFG.xray) return;
  nodes.needsUpdate = true;
  const D = Math.hypot(wrap(h.x - cx), h.y - cam.position.y, wrap(h.z - cz)),
    lod = D < 1100 * max(h.k, 0.6) ? 0 : D < 3200 * max(h.k, 0.6) ? 1 : 2,
    L = shapes(h);
  L[lod] = L[lod] || harrowGeo(h.seed + 1, lod);
  mesh.geometry = L[lod];
  info.lod = lod;
  info.tris = L[lod].index.count / 3;
  uB.uBk.value = h.k;
  uB.uBl.value = h.L;
  uB.uBp.value = h.phase;
  uB.uOp.value = h.open || 0;
  hide.depthTest = !CFG.xray;
  sheets.visible = h.shed > 0.03 && D < 6000;
  den.visible = true;
}
/* The animal seen from the sun, for its shadow on the sand and on itself */
export function harrowShadow() {
  if (!den.visible || CFG.xray || U.uSun.value.y < 0.03) return;
  const i = M * 4 * 0 + (M >> 1) * 4 - 32,
    r = uB.uBl.value * 0.62,
    s = U.uSun.value;
  mid.set(data[i], data[i + 1], data[i + 2]);
  Object.assign(sCam, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4 });
  sCam.updateProjectionMatrix();
  sCam.position.copy(mid).addScaledVector(s, r * 2);
  sCam.up.set(0, abs(s.y) > 0.98 ? 0 : 1, abs(s.y) > 0.98 ? 1 : 0);
  sCam.lookAt(mid);
  sCam.updateMatrixWorld();
  U.uHzM.value.multiplyMatrices(sCam.projectionMatrix, sCam.matrixWorldInverse);
  const v = sheets.visible;
  sheets.visible = false;
  mesh.material = shade;
  R.setRenderTarget(rtS);
  R.clear();
  R.render(den, sCam);
  mesh.material = hide;
  sheets.visible = v;
  U.uHzOn.value = 1;
}
/* Does a point touch the animal? */
export function touch(h, x, y, z, r = 1.5) {
  if (!h || !h.cover || Math.hypot(wrap(x - h.x), wrap(z - h.z)) > h.L * 1.15 || y > h.y + 120 * h.k)
    return 0;
  let b = 1e9,
    n = 0;
  const px = wrap(x - h.x) + h.x,
    pz = wrap(z - h.z) + h.z;
  for (let i = 0; i <= 40; i++) {
    along(h, (i / 40) * h.L + (h.lag || 0), o);
    const d = (o.x - px) ** 2 + (o.z - pz) ** 2 + (o.y - y) ** 2 * 3;
    if (d < b) {
      b = d;
      n = i;
      mid.set(o.x, o.y, o.z);
    }
  }
  const t = n / 40,
    W = (HALF_W * h.k * widthAt(t) + r) * 1,
    H = high(t) * h.k + r;
  // distance to the axis: along the body between two samples counts less
  const e = Math.hypot(mid.x - px, mid.z - pz) / W,
    f = abs(mid.y - y) / H;
  return e * e + f * f < 1 ? 1 : 0;
}
const widthAt = (t) => lerp(0.8, 1, ss(0, 0.16, t)) * lerp(1, 0.14, ss(0.35, 1, t));
