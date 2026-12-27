/* Shape builder and stone material of Meridane */
import * as THREE from 'three';
import { PI, cos, hypot, sin } from '../../core/util.js';
import { COMMON, U } from '../../core/renderer.js';
import { CELL } from '../terrain.js';

/* Materials: what a surface is made of */
export const M = {
  house: 0, // plaster and limestone with small windows
  mass: 1, // cast mineral composite: joints, long stains
  basalt: 2,
  metal: 3,
  dark: 4, // the inside of an opening
  lamp: 5,
  amber: 6,
  slit: 7, // composite with tall, narrow windows
  cloth: 8,
  paint: 9,
};
export const C = {
  sand: [0.5, 0.375, 0.255],
  lime: [0.6, 0.505, 0.385],
  ivory: [0.66, 0.585, 0.47],
  brown: [0.335, 0.235, 0.165],
  ochre: [0.44, 0.295, 0.175],
  grey: [0.4, 0.36, 0.315],
  conc: [0.43, 0.365, 0.29],
  bas: [0.105, 0.095, 0.092],
  steel: [0.2, 0.185, 0.17],
  rust: [0.27, 0.135, 0.075],
  dark: [0.03, 0.024, 0.02],
  lamp: [1, 0.74, 0.46],
  amb: [1, 0.42, 0.1],
  white: [0.7, 0.66, 0.58],
};
const cells = new Map(),
  Q = 420;
export const boxes = []; // solid parts: { x, z, a, w, d, y0, y1 }
class Buf {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.u = [];
    this.i = [];
  }
}
/* A frame: everything after at() is measured from this place, turned by a, with y from the ground there */
const f = { x: 0, z: 0, y: 0, c: 1, s: 0, a: 0, u: 0 };
export function at(x, z, a, y, u = 0) {
  Object.assign(f, { x, z, y, a, c: cos(a), s: sin(a), u });
}
const wx = (x, z) => f.x + x * f.c + z * f.s,
  wz = (x, z) => f.z - x * f.s + z * f.c;
const buf = (det) => {
  const k = Math.floor(f.x / Q) + ',' + Math.floor(f.z / Q) + (det ? 'd' : 'm');
  let b = cells.get(k);
  if (!b) cells.set(k, (b = new Buf()));
  return b;
};
/* v: 4 corners in frame space, uv: their wall coordinates in metres */
export function quad(b, v, uv, col, m) {
  const o = b.p.length / 3,
    ax = v[1][0] - v[0][0],
    ay = v[1][1] - v[0][1],
    az = v[1][2] - v[0][2],
    bx = v[3][0] - v[0][0],
    by = v[3][1] - v[0][1],
    bz = v[3][2] - v[0][2];
  let nx = ay * bz - az * by,
    ny = az * bx - ax * bz,
    nz = ax * by - ay * bx;
  const l = hypot(nx, ny, nz) || 1;
  nx /= l;
  ny /= l;
  nz /= l;
  const X = nx * f.c + nz * f.s,
    Z = -nx * f.s + nz * f.c;
  for (let k = 0; k < 4; k++) {
    const [x, y, z] = v[k];
    b.p.push(wx(x, z), f.y + y, wz(x, z));
    b.n.push(X * 127, ny * 127, Z * 127);
    b.c.push(Math.sqrt(col[0]) * 255, Math.sqrt(col[1]) * 255, Math.sqrt(col[2]) * 255, m);
    b.u.push(uv[k][0] + f.u, uv[k][1]);
  }
  b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
/* A tapered block. w, d: half sizes; t, u: size of the top as a part of the base; o.sl: slope of the roof along x;
   o.s = 1: solid; o.det = 1: small part, not drawn from far; o.bot = 1: with an underside */
export function box(x, y, z, w, d, h, col, m = 1, o = {}) {
  const b = buf(o.det),
    t = o.t ?? 1,
    u = o.u ?? t,
    e = o.e || 0,
    W = w * t,
    D = d * u,
    r = o.sl || 0,
    A = [
      [x - w, y, z + d],
      [x + w, y, z + d],
      [x + w, y, z - d],
      [x - w, y, z - d],
    ],
    T = [
      [x - W + e, y + h - r, z + D],
      [x + W + e, y + h + r, z + D],
      [x + W + e, y + h + r, z - D],
      [x - W + e, y + h - r, z - D],
    ];
  for (let k = 0; k < 4; k++) {
    const q = (k + 1) % 4,
      L = k % 2 ? d : w,
      l = k % 2 ? D : W,
      c = k * 37;
    quad(
      b,
      [A[k], A[q], T[q], T[k]],
      [
        [c - L, y],
        [c + L, y],
        [c + l, y + h],
        [c - l, y + h],
      ],
      col,
      m,
    );
  }
  const g = m == M.house || m == M.slit ? M.mass : m;
  quad(
    b,
    T,
    T.map((p) => [p[0], p[2]]),
    col,
    g,
  );
  if (o.bot)
    quad(
      b,
      [A[3], A[2], A[1], A[0]],
      [A[3], A[2], A[1], A[0]].map((p) => [p[0], p[2]]),
      col,
      g,
    );
  if (o.s) {
    const k = (1 + t) / 2,
      j = (1 + u) / 2;
    boxes.push({
      x: wx(x + e / 2, z),
      z: wz(x + e / 2, z),
      a: f.a,
      w: w * k,
      d: d * j,
      y0: y < 1 ? -1e3 : f.y + y,
      y1: f.y + y + h,
    });
  }
}
export function cyl(x, y, z, r0, r1, h, col, m = 1, n = 12, o = {}) {
  const b = buf(o.det),
    P = (k, r, Y) => [x + cos((k / n) * 2 * PI) * r, Y, z - sin((k / n) * 2 * PI) * r],
    U0 = (k, r, Y) => [(k / n) * 2 * PI * r, Y];
  for (let k = 0; k < n; k++) {
    quad(
      b,
      [P(k, r0, y), P(k + 1, r0, y), P(k + 1, r1, y + h), P(k, r1, y + h)],
      [U0(k, r0, y), U0(k + 1, r0, y), U0(k + 1, r0, y + h), U0(k, r0, y + h)],
      col,
      m,
    );
    if (!o.open && k % 2 == 0)
      quad(
        b,
        [[x, y + h, z], P(k, r1, y + h), P(k + 1, r1, y + h), P(k + 2, r1, y + h)],
        [
          [0, 0],
          [r1, 0],
          [r1, r1],
          [0, r1],
        ],
        col,
        m,
      );
  }
  if (o.s)
    boxes.push({
      x: wx(x, z),
      z: wz(x, z),
      a: f.a,
      w: r0 * 0.88,
      d: r0 * 0.88,
      y0: y < 1 ? -1e3 : f.y + y,
      y1: f.y + y + h,
    });
}
/* A long vault: half-round roof along x */
export function vault(x, y, z, L, r, h, col, m = 1, n = 8, o = {}) {
  const b = buf(o.det),
    P = (k, X) => [X, y + sin((k / n) * PI) * h, z + cos((k / n) * PI) * r];
  for (let k = 0; k < n; k++)
    quad(
      b,
      [P(k, x - L), P(k, x + L), P(k + 1, x + L), P(k + 1, x - L)],
      [
        [-L, k * 2],
        [L, k * 2],
        [L, k * 2 + 2],
        [-L, k * 2 + 2],
      ],
      col,
      m,
    );
  for (const s of [-1, 1])
    for (let k = 0; k < n; k++) {
      const c = [x + s * L, y, z],
        a = P(s > 0 ? k + 1 : k, x + s * L),
        e = P(s > 0 ? k : k + 1, x + s * L);
      quad(
        b,
        [c, e, a, a],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        col,
        m,
      );
    }
  if (o.s)
    boxes.push({ x: wx(x, z), z: wz(x, z), a: f.a, w: L, d: r * 0.85, y0: -1e3, y1: f.y + y + h * 0.9 });
}
export function pipe(a, c, r, col, m = 3, n = 6, o = {}) {
  const b = buf(o.det),
    d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
    L = hypot(...d);
  const e = d.map((v) => v / L),
    s = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let p = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]];
  const l = hypot(...p);
  p = p.map((v) => v / l);
  const q = [e[1] * p[2] - e[2] * p[1], e[2] * p[0] - e[0] * p[2], e[0] * p[1] - e[1] * p[0]],
    P = (k, o) => {
      const g = (k / n) * 2 * PI;
      return [0, 1, 2].map((i) => o[i] + (p[i] * cos(g) + q[i] * sin(g)) * r);
    };
  for (let k = 0; k < n; k++)
    quad(
      b,
      [P(k, a), P(k + 1, a), P(k + 1, c), P(k, c)],
      [
        [k, 0],
        [k + 1, 0],
        [k + 1, L],
        [k, L],
      ],
      col,
      m,
    );
}
export const town = new THREE.Scene(),
  chunks = [];
const attrs = (g, b) => {
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.n), 3, true));
  g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(b.c), 4));
  g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(b.u), 2));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.i), 1));
  return g;
};
export function finish() {
  const mat = stone(0);
  let tris = 0;
  for (const [k, b] of cells) {
    const g = attrs(new THREE.BufferGeometry(), b),
      m = new THREE.Mesh(g, mat);
    g.computeBoundingSphere();
    m.frustumCulled = false;
    m.det = k.endsWith('d');
    tris += b.i.length / 3;
    chunks.push(m);
    town.add(m);
  }
  cells.clear();
  return tris;
}
/* One loose shape, for things that move */
export function loose(fn) {
  at(0, 0, 0, 0);
  const keep = [...cells];
  cells.clear();
  fn();
  const b = new Buf();
  for (const c of cells.values()) {
    const o = b.p.length / 3;
    for (const k of 'pncu') for (const v of c[k]) b[k].push(v);
    for (const v of c.i) b.i.push(v + o);
  }
  cells.clear();
  keep.forEach(([k, v]) => cells.set(k, v));
  return attrs(new THREE.BufferGeometry(), b);
}
export const stone = (inst) =>
  new THREE.ShaderMaterial({
    uniforms: U,
    defines: { INST: inst },
    vertexShader: `uniform vec4 uCity;attribute vec4 aC;attribute vec2 aU;varying vec3 vW,vN,vC;varying vec2 vU;varying float vM;
void main(){vec3 p=position,n=normal;
#if INST==1
p=(instanceMatrix*vec4(p,1.)).xyz;n=mat3(instanceMatrix)*n;
#endif
vW=p+vec3(uCity.x,0.,uCity.y);vN=n;vC=aC.rgb*aC.rgb/65025.;vM=aC.a;vU=aU;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader:
      COMMON +
      `uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL,uNight;varying vec3 vW,vN,vC;varying vec2 vU;varying float vM;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
// a rectangle in a cell, with an edge as soft as one pixel
float bx(vec2 q,vec2 c,vec2 r,vec2 w){vec2 d=smoothstep(r+w,r-w*.2,abs(q-c));return d.x*d.y;}
void main(){int m=int(vM+.5);vec3 n=normalize(vN),V=uCam-vW;float D=length(V);V/=D;vec3 a=vC*(m<3||m==7?.70:1.);float wl=1.-smoothstep(.45,.8,abs(n.y)),up=wl>.5?vU.y:vW.y-texture2D(uN,(vW.xz/${CELL}.+.5)/TN).w;vec2 fw=fwidth(vU)+1e-4;
 float bl=nz(vU+vW.y*.2,97.).r,st=nz(vec2(vU.x*1.7,vU.y*.09),31.).r,fi=nz(vU,7.).g,lit=1.,occ=1.,b=0.;vec3 em=vec3(0.);float win=0.,glow=0.;
 bool wall=m==0||m==1||m==2||m==7;
 if(wall){
  float nr=1.-smoothstep(250.,1100.,D);
  // cast courses and block joints, repairs in another stone, long stains, fine cracks
  vec2 js=m==0?vec2(3.1,1.15):vec2(13.,7.5),jq=vU/js;jq.x+=mod(floor(jq.y),2.)*.5;vec2 jf=abs(fract(jq)-.5);
  float jn=max(smoothstep(.5-.05/js.x-fw.x/js.x,.5,jf.x),smoothstep(.5-.05/js.y-fw.y/js.y,.5,jf.y))*(1.-smoothstep(.1,.5,max(fw.x/js.x,fw.y/js.y)*2.));
  if(m==0)jn*=smoothstep(.5,.62,bl);float rp=h1(floor(jq)+floor(vC.r*90.));
  a*=1.-(m==0?.13:.24)*jn*wl;a*=mix(1.,.86+.28*rp,(m==0?.35:.55));if(rp>.965)a=mix(a,vec3(dot(a,vec3(.33)))*1.08,.55);
  a*=mix(1.,(.66+.68*st)*(.8+.4*bl),wl);a*=.84+.32*fi;
  float ck=abs(nz(vU,53.).b-.5);a*=1.-.2*(1.-smoothstep(.0,.005+fw.x*.03,ck))*nr*smoothstep(.55,.66,bl);
  if(m==0&&wl>.5){vec2 g=vec2(3.7,3.35),q=vU/g,id=floor(q),c=fract(q);float r=h1(id),e=(1.-smoothstep(.2,.6,max(fw.x/g.x,fw.y/g.y)*2.));
   win=step(.56,r)*bx(c,vec2(.5,.55),vec2(.085+.05*step(.9,r),.23),fw/g)*step(1.,id.y);
   float door=step(.8,r)*bx(c,vec2(.5,.33),vec2(.17,.35),fw/g)*(1.-step(.5,id.y))*step(0.,id.y);
   glow=win*step(.80,h1(id+7.7));win=max(win,door);a=mix(mix(a*.9,a,e),mix(a,a*.12,win),e);
   a*=1.-.3*step(.56,r)*bx(c,vec2(.5,.14),vec2(.13,.2),fw/g)*e*wl;} // stain below the sill
  if(m==7&&wl>.5){vec2 g=vec2(9.5,19.),q=vU/g,id=floor(q),c=fract(q);float r=h1(id+3.);win=step(.35,r)*bx(c,vec2(.5,.52),vec2(.045,.36),fw/g)*step(.5,id.y);glow=win*step(.72,h1(id+1.3))*.7;a*=1.-.88*win;a*=1.-.22*bx(c,vec2(.5,.07),vec2(.07,.1),fw/g)*step(.35,r);}
  // sand: drifted at the foot, blown pale on the windward side, lying on every flat top
  a=mix(a,vec3(.46,.315,.195),.55*wl*(1.-smoothstep(0.,7.,up+bl*7.-2.)));
  float ww=max(-dot(n.xz,WD),0.);a=mix(a,vec3(.53,.41,.29)*(.8+.4*fi),.35*ww*wl);
  a=mix(a,vec3(.50,.36,.235)*(.75+.5*nz(vW.xz,19.).r),(1.-wl)*(.35+.45*smoothstep(.4,.62,nz(vW.xz,43.).g)));
  occ=mix(1.,mix(.5,1.,smoothstep(0.,26.,up)),wl)*mix(1.,.55,step(n.y,-.5));b=fi*.35+jn*(m==0?-.05:-.2);if(D<500.)n=bump(n,vW,b,.55*(1.-smoothstep(100.,500.,D)));
 }else if(m==3){float rb=nz(vU,11.).r,ru=smoothstep(.5,.68,nz(vU*vec2(1.,.35),17.).g);a=mix(a*(.7+.6*rb),vec3(.23,.105,.055),ru*.6);a=mix(a,vec3(.45,.32,.21),max(n.y,0.)*.5);occ=mix(.6,1.,smoothstep(0.,12.,up));
 }else if(m==4){occ=.3;a*=.6;glow=.22*step(.6,h1(floor(vU/vec2(17.,9.))));
 }else if(m==8){a*=.75+.5*nz(vU,5.).r;}
 else if(m==9){a*=.55+.6*nz(vW.xz,9.).r;}
 vec2 sp=(vW.xz+normalize(n.xz+1e-5)*18.*wl)/${CELL}.+.5;vec4 tn=texture2D(uN,sp/TN);
 if(m!=5&&m!=6){float nl=dot(n,uSun);lit=nl>0.?1.-smoothstep(0.,6.,shD(sp/TN)-max(vW.y-tn.w,0.)):0.;if(lit>0.)lit*=stormSh(vW)*dzS0(vW,.004)*cySh(vW+vN*1.3);
  if(n.y>.5){vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.))))lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;}
  // light that the sunlit ground and the opposite walls send back
  vec3 bounce=uGround*wl*.75*smoothstep(60.,0.,up);
  vec3 c=a*(uSunE*lit*max(nl,0.)+(amb(n)+bounce)*3.14*occ)/3.14;if(m==3)c+=skyL(reflect(-V,n),4.)*.10*occ;
  c+=vec3(1.,.62,.30)*glow*(uNight*.85+.02);gl_FragColor=vec4(fogIt(c,vW),1.);return;}
 float k=m==6?(.45+.55*step(.5,fract(uTime*.55+vC.g*3.))):1.;gl_FragColor=vec4(fogIt(vC*(m==6?3.2:3.4)*k*(.12+uNight),vW),1.);}`,
  });
