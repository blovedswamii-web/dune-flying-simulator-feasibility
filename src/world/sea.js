/* Orrin: the sea surface, the basalt reef and the spray */
import * as THREE from 'three';
import { PI, cos, floor, hypot, rnd, sin, sqrt, ss } from '../core/util.js';
import { S, state } from '../core/state.js';
import { P, station, wrap } from './terrain.js';
import { COMMON, U, cam, scene } from '../core/renderer.js';
import { inst, merge, objMat, paint } from '../core/meshes.js';
import { rings } from './ground.js';
import { SEA_GLSL, bigA, bigU, seaAt, seaU } from './waves.js';
import { CN, cP, cV } from '../effects/sand.js';

const vert = `precision highp float;uniform vec3 uLev,uCam;varying vec3 vW;${SEA_GLSL}
void main(){vec2 g=position.xz;float e=max(abs(g.x),abs(g.y))/128.;g-=mod(g,2.)*smoothstep(.72,.93,e);vec2 p=uLev.xy+g*uLev.z;
 float u,h=big(p,u).x,st=max(4.,max(abs(p.x-uCam.x),abs(p.y-uCam.z))/64.);
 for(int i=0;i<6;i++){vec4 s=uSw[i];float l=6.2832/length(s.xy);h+=s.z*(1.-smoothstep(l/9.,l/4.,st))*sin(dot(s.xy,p)-s.w);}
 vW=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const frag =
  COMMON +
  SEA_GLSL +
  `uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL;varying vec3 vW;
void main(){vec2 p=vW.xz;float D=length(vW-uCam),u;vec3 V=(uCam-vW)/D,B=big(p,u);vec2 s=B.yz;float sw=0.;
 for(int i=0;i<6;i++){vec4 w=uSw[i];float l=6.2832/length(w.xy),a=dot(w.xy,p)-w.w,f=1.-smoothstep(l*22.,l*60.,D);s+=w.xy*w.z*cos(a)*f;sw+=w.z*sin(a)*f;}
 float T=uTime,wall=smoothstep(.12,.8,length(B.yz)),nf=1./(1.+D*.0011);
 vec2 r=(nz(p+T*vec2(5.,2.),210.).rg-.5)*.17+(nz(p-T*vec2(1.2,2.6),61.).gr-.5)*.2*nf+(nz(p+T*vec2(1.7,.8),17.).rg-.5)*.19*nf+(nz(p-T*vec2(.4,.9),5.).gr-.5)*.14*nf*nf;
 vec3 n=normalize(vec3(-s.x-r.x,1.,-s.y-r.y)),n0=normalize(vec3(-B.y,1.,-B.z));
 float lit=stormSh(vW);vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.))))lit*=1.-textureLod(uMask,mu,uMaskL).r*.6;
 if(abs(u)<3600.&&D<14000.){float k=1.,s0=1./cosh(clamp(u/(u>0.?330.:900.),-20.,20.)),A=B.x/max(s0*s0,1e-4);if(A<700.)for(int i=1;i<7;i++){float t=float(i*i)*46.,v=u+uSun.x*t,c=1./cosh(clamp(v/(v>0.?330.:900.),-20.,20.));k=min(k,1.-smoothstep(-14.,22.,A*c*c-vW.y-uSun.y*t));}lit*=mix(.06,1.,k);}
 float rd=clamp(B.x/420.,0.,1.);
 vec3 E=(uSunE*lit*max(uSun.y*.8+.2,0.)+amb(vec3(0.,1.,0.))*3.14)/3.14;
 vec3 body=mix(vec3(.005,.026,.036),vec3(.012,.062,.070),smoothstep(-5.,7.,sw)*.6);
 float thin=smoothstep(.55,1.,rd)*smoothstep(900.,0.,abs(u)),bl=pow(max(dot(-V,uSun),0.),3.);
 body+=vec3(.03,.20,.17)*(thin*.55+wall*rd*.18);
 float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);F*=mix(1.,.72,smoothstep(500.,9000.,D));vec3 R=reflect(-V,n);R.y=abs(R.y)+.015;
 float sp=pow(max(dot(n,normalize(V+uSun)),0.),mix(700.,120.,smoothstep(0.,4500.,D)));
 vec3 c=mix(body*E*1.6,skyL(normalize(R),1.5),F)+uSunE*lit*(sp*(F*7.+.2)+vec3(.01,.06,.05)*thin*bl);
 // foam: old streaks along the wind, breaking swell, and the torn face and crest of the great wave
 float f1=nz(p+vec2(T*3.,0.),420.).r,f2=nz(p-vec2(T*1.2,T),53.).g,f3=nz(p,11.).b;
 float lace=smoothstep(.56,.8,f1*.62+f2*.42+f3*.1)*smoothstep(.45,.62,f1),cap=smoothstep(2.6,5.4,sw+(f2-.5)*4.5)*smoothstep(.42,.66,f2);
 vec2 fall=vec2((u+T*30.)/900.,p.y/170.);float t1=texture2D(uNoise,fall).r,t2=texture2D(uNoise,fall*vec2(2.3,3.7)+.37).g,t3=nz(p+vec2(-T*55.,0.),23.).r;
 float veins=smoothstep(.45,.74,t1*.55+t2*.5+t3*.12),face=smoothstep(0.,120.,u)*wall*smoothstep(.10,.5,rd);
 float lip=smoothstep(130.,10.,abs(u-35.)+(t2-.5)*120.+(t3-.5)*60.)*smoothstep(90.,230.,B.x),toe=smoothstep(170.,0.,abs(u-690.)+(t2-.5)*260.)*smoothstep(.3,.7,t3+t1*.4)*smoothstep(100.,250.,400.*step(.05,rd));
 float back=smoothstep(-1500.,-60.,u)*step(u,0.)*smoothstep(80.,260.,B.x+120.)*.6;
 float foam=clamp(lace*.16+cap*.6+veins*face*.85+lip*.95+lace*back*.7+toe*.5*step(0.,u),0.,1.);foam*=mix(1.,.75,smoothstep(3000.,14000.,D));
 float nl=max(dot(normalize(mix(n0,n,.6)),uSun),0.);
 c=mix(c,vec3(.74,.80,.80)*(uSunE*lit*(nl*.85+.1)+amb(n)*3.14*.9)/3.14*(.7+.4*f3),foam);
 gl_FragColor=vec4(fogIt(c,vW),1.);}`;
const sheets = [];
export const reef = []; // solids of the sea world
export function buildSea() {
  for (const b of rings) {
    const m = new THREE.Mesh(
      b.geometry,
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { ...U, ...seaU, uLev: b.material.uniforms.uLev },
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = b.renderOrder;
    scene.add(m);
    sheets.push(m);
  }
  // basalt: clusters of six-sided columns. The arc by the deck is the reef that breaks the great wave
  let sd = 77;
  const q = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646,
    cols = [],
    cluster = (cx, cz, n, H, r) => {
      for (let k = 0; k < n; k++) {
        const a = k * 2.4,
          R = sqrt(k) * r * 1.62,
          f = 1 - (k / n) ** 0.8,
          h = H * (0.16 + 0.84 * f) * (0.75 + 0.5 * q());
        cols.push({ x: cx + cos(a) * R, z: cz + sin(a) * R, y: h, s: 1, a: 0, r });
      }
      const w = sqrt(n) * r * 1.62;
      reef.push(
        { x: cx, z: cz, y: H * 0.95, r: w * 0.42, m: 'You hit the basalt' },
        { x: cx, z: cz, y: H * 0.42, r: w * 0.9, m: 'You hit the basalt' },
      );
    };
  for (let k = 0; k < 15; k++) {
    const t = (k / 14) * 2 - 1;
    if (Math.abs(t) < 0.12) continue;
    cluster(
      station.x - 1500 + 420 * t * t + q() * 90,
      station.z + t * 1250,
      26 + ((q() * 26) | 0),
      60 + q() * 95,
      10 + q() * 5,
    );
  }
  for (let k = 0; k < 34; k++) {
    const x = q() * P,
      z = q() * P;
    if (hypot(wrap(x - station.x), wrap(z - station.z)) < 2600) continue;
    cluster(x, z, 14 + ((q() * 50) | 0), 70 + q() ** 2 * 330, 9 + q() * 9);
  }
  const L = new Map();
  for (const c of cols) {
    const key = Math.round(c.r / 2);
    (L.get(key) || L.set(key, []).get(key)).push(c);
  }
  const out = [];
  for (const [r, l] of L) {
    const g = new THREE.CylinderGeometry(r * 1.9, r * 2, 460, 6);
    g.translate(0, -230, 0);
    const cap = new THREE.CylinderGeometry(r * 1.86, r * 1.9, 0.6, 6);
    cap.translate(0, 0.2, 0);
    out.push(inst(merge([paint(g, 0.055, 0.058, 0.066), paint(cap, 0.2, 0.22, 0.2)]), objMat(0), l));
  }
  return [...sheets, ...out];
}
/* Spray torn from the crest, near the camera only */
export function sprayTick(dt) {
  const cx = cam.position.x,
    cz = cam.position.z,
    u = bigU(cx, cz);
  if (Math.abs(u) > 2100) return;
  state.spray = (state.spray || 0) + dt * 420;
  while (state.spray > 1) {
    state.spray--;
    const o = (rnd() + rnd() - 1) * 2000,
      z = cz + o,
      A = bigA(z);
    if (A < 130) continue;
    const x = cx - bigU(cx, z) + (rnd() - 0.3) * 90,
      i = state.sandNext++ % CN,
      l = 2.4 + rnd() * 3;
    cP.set([x, seaAt(x, z) + 2, z], i * 3);
    cV[i] = [60 + rnd() * 45, 5 + rnd() * 15, (rnd() - 0.5) * 14, l, l, 24 + rnd() * 38];
  }
}
/* seconds until the crest reaches the craft, or null when it has passed */
export const waveIn = () => {
  const u = bigU(S.p.x, S.p.z);
  return { d: u, h: bigA(S.p.z) };
};
