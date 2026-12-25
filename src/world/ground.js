/* Terrain mesh and shader */
import * as THREE from 'three';
import { PI, V3, clamp } from '../core/util.js';
import { CELL, H, N, P, ROCK, at } from './terrain.js';
import { COMMON, HF, U, scene, tex } from '../core/renderer.js';

const GN = 256;
function ringGeo(hole) {
  const g = new THREE.BufferGeometry(),
    p = [],
    ix = [],
    h = GN / 2;
  for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) p.push(i - h, 0, j - h);
  const q = GN / 4 - 2;
  for (let j = 0; j < GN; j++)
    for (let i = 0; i < GN; i++) {
      if (hole && i - h >= -q && i - h < q && j - h >= -q && j - h < q) continue;
      const a = j * (GN + 1) + i;
      ix.push(a, a + GN + 1, a + 1, a + 1, a + GN + 1, a + GN + 2);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
}
const terrV = `precision highp float;precision highp sampler2D;uniform sampler2D uH;uniform vec3 uLev;varying vec3 vW;
float hh(ivec2 i){return texelFetch(uH,i&${N - 1},0).r;}
vec4 cw(float f){return vec4(((2.-f)*f-1.)*f,(3.*f-5.)*f*f+2.,((4.-3.*f)*f+1.)*f,(f-1.)*f*f)*.5;}
float ht(vec2 p){p/=${CELL}.;vec2 b=floor(p);ivec2 i=ivec2(b);vec4 x=cw(p.x-b.x),y=cw(p.y-b.y);float s=0.;for(int q=0;q<4;q++){s+=y[q]*dot(x,vec4(hh(i+ivec2(-1,q-1)),hh(i+ivec2(0,q-1)),hh(i+ivec2(1,q-1)),hh(i+ivec2(2,q-1))));}return s;}
void main(){vec2 g=position.xz;float e=max(abs(g.x),abs(g.y))/${GN / 2}.;g-=mod(g,2.)*smoothstep(.72,.93,e);vec2 p=uLev.xy+g*uLev.z;
 vW=vec3(p.x,max(ht(p),0.),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const terrF =
  COMMON +
  `uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL;varying vec3 vW;
vec2 fwP;float lodP;vec3 nl(vec2 p,float s){return textureLod(uNoise,p/s,max(lodP-log2(s),0.)).rgb;} // for use inside branches
// Wind ripples: k = whole waves across the map, w = bend. Long slope to windward, short steep lee. Returns the crest.
float rip(vec2 p,vec2 k,float w,float a,inout vec2 s){float c=dot(p,k)/P,fw=dot(abs(k),fwP)/P,f=1.-smoothstep(.12,.42,fw);if(f<=0.)return 0.;float x=fract(c+w),lee=smoothstep(.66,.78,x)*(1.-smoothstep(.92,1.,x));s+=normalize(k)*(.24-1.2*lee)*a*f;return (smoothstep(.2,.68,x)*(1.-smoothstep(.7,.95,x))-.35)*f*min(a*6.,1.);}
vec3 sm(vec2 p,float s){return textureLod(uNoise,p/s,3.2).rgb;} // broad bends only
void main(){vec2 p=vW.xz,uv=(p/${CELL}.+.5)/TN;vec4 t=texture2D(uN,uv);vec2 s=t.xy;float D=length(vW-uCam);vec3 V=(uCam-vW)/D;
 vec3 n0=normalize(vec3(-s.x,1.,-s.y));float sl=length(s),lh=t.w;
 fwP=fwidth(p);lodP=8.+log2(max(.5*(length(dFdx(p))+length(dFdy(p))),1e-4));vec3 q1=nz(p,2048.),q2=nz(p,256.),q3=nz(p,32.),q4=nz(p,4.);
 float rock=smoothstep(.02,.2,t.z)*smoothstep(.6,.85,sl+(q3.r-.5)*.25+(q2.g-.5)*.2);
 float sd=texture2D(uD,uv).r*51.,lit=1.-smoothstep(.5,4.5,sd);
 vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.))))lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;
 lit*=stormSh(vW);
 vec3 col;
 if(lh<0.){ // brine
  float d=-lh,nf=1./(1.+D*.0012);vec2 w=(nz(p+uTime*vec2(1.6,.7),64.).rg+nz(p-uTime*vec2(.6,1.3),16.).gr*.7+nz(p+uTime*.7,4.).rg*.35-1.025)*.16*nf;
  vec3 n=normalize(vec3(w.x,1.,w.y));float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(-V,n);r.y=abs(r.y)+.01;
  vec3 E=(uSunE*lit*max(uSun.y,0.)+amb(vec3(0.,1.,0.))*3.14)/3.14;
  vec3 bed=vec3(.66,.55,.44)*(.8+.4*q3.r)*exp(-d*vec3(.75,.13,.17)*1.5)+vec3(.012,.2,.2)*(1.-exp(-d*.5));
  vec3 hv=normalize(V+uSun);float sp=pow(max(dot(n,hv),0.),mix(900.,160.,smoothstep(0.,4000.,D)));
  col=mix(bed*E,skyL(normalize(r),1.),F)+uSunE*lit*sp*(F*8.+.25);
 }else{
  float slip=smoothstep(.42,.56,sl)*(1.-rock),open=(1.-smoothstep(.34,.5,sl))*(1.-rock)*(1.-.85*smoothstep(10.,1.,lh));vec2 rs=vec2(0.);
  // four sizes of ripple, as on real dunes: 48 m, 12 m, 3 m and 0.35 m. Each size bends and dies out in its own places
  vec3 w1=nz(p,512.),w2=nz(p,128.),a0=sm(p,2048.),a1=sm(p,512.),a2=sm(p,128.);
  float cr1=rip(p,vec2(314.,133.),(a1.r-.5)*1.2+(a0.g-.5)*3.5,.085*open*smoothstep(.36,.6,q1.b*.4+w1.g*.6),rs);
  float cr2=rip(p,vec2(1230.,590.),(a2.r-.5)*1.1+(a1.g-.5)*3.,.08*open*smoothstep(.34,.6,w1.r),rs);
  float cr3=0.,cr4=0.;
  if(D<1500.)cr3=rip(p,vec2(5130.,1880.),(sm(p,32.).r-.5)*1.5+(a2.g-.5)*4.,.17*open*smoothstep(.3,.58,w2.g),rs);
  if(D<260.)cr4=rip(p,vec2(43100.,18250.),(sm(p,8.).r-.5)*2.+(sm(p,32.).g-.5)*5.,.26*open,rs);
  // avalanche tongues down the steep faces
  float tg=0.;
  if(slip>.01){float ac=dot(p,vec2(-WD.y,WD.x)),dn=dot(p,WD);tg=textureLod(uNoise,vec2(ac/40.,dn/330.),max(lodP-6.5,0.)).r+textureLod(uNoise,vec2(ac/11.,dn/140.),max(lodP-5.,0.)).g*.5-.75;
   rs+=vec2(-WD.y,WD.x)*tg*.5*slip*(1.-smoothstep(300.,1600.,D));}
  vec3 n=normalize(vec3(-s.x-rs.x,1.,-s.y-rs.y));
  vec3 sand=mix(vec3(.475,.300,.172),vec3(.495,.285,.165),smoothstep(.4,.65,q1.r));sand=mix(sand,vec3(.56,.395,.255),smoothstep(.42,.72,q1.g)*.7);
  sand*=.93+.10*q2.r+.06*q3.g;sand*=1.+(cr1*.025+cr2*.03+cr3*.06+cr4*.10);
  sand=mix(sand,sand*vec3(1.07,1.05,1.02)*(1.+tg*.22),slip);
  // single grains
  if(D<220.)sand*=1.+(textureLod(uNoise,p*1.7,max(lodP+.77,0.)).a-.5)*.5*(1.-smoothstep(5.,45.,D))+(textureLod(uNoise,p*.37,max(lodP-1.43,0.)).a-.5)*.16*(1.-smoothstep(20.,220.,D));
  float hi=smoothstep(90.,300.,vW.y);sand=mix(sand,vec3(.60,.42,.27),hi*.4);
  float iron=smoothstep(.52,.74,texture2D(uNoise,vec2(dot(p,WD)/3100.,dot(p,vec2(-WD.y,WD.x))/520.)).r)*(1.-smoothstep(.1,.34,sl));sand=mix(sand,vec3(.36,.215,.14),iron*.2);
  float cr=smoothstep(10.,1.,lh+(q2.r-.5)*8.)*(1.-rock);sand=mix(sand,vec3(.70,.65,.57)*(.82+.3*q3.b),cr);
  if(rock>.01){float b;vec3 rc=rockA(vW,n0,b);n=normalize(mix(n,bump(n0,vW,b,2.4/(1.+D*.0006)),rock));sand=mix(sand,rc,rock);}
  float along=dot(p,WD),acr=dot(p,vec2(-WD.y,WD.x));float st=texture2D(uNoise,vec2((along-uTime*17.)/420.,acr/46.)).r*texture2D(uNoise,vec2((along-uTime*11.)/150.,acr/19.)).g;
  st=smoothstep(.23,.42,st)*(1.-rock)*(1.-smoothstep(60.,700.,D))*(1.-cr)*smoothstep(.02,.3,dot(n0,uSun))*lit;
  float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),0.);nl=mix(nl,sqrt(nl)*max(dot(n0,uSun)*2.,0.)*.5,.18*(1.-rock));
  float gl=pow(max(dot(normalize(reflect(-uSun,n)),V),0.),6.);
  vec3 E=uSunE*lit*nl+amb(n)*3.14*(1.-.35*rock*(1.-q3.r));
  col=sand*E/3.14+uSunE*lit*gl*.012*(1.-rock)*nl;
  float spk=step(.985,texture2D(uNoise,p*1.7).a)*step(.9,fract(texture2D(uNoise,p*.61).a+dot(V,vec3(7.,11.,5.))));col+=uSunE*lit*spk*nl*.35*(1.-rock)*(1.-smoothstep(8.,55.,D));
  col=mix(col,vec3(.74,.50,.32)*(uSunE*lit*(.25+.5*max(uSun.y,0.))+amb(vec3(0.,1.,0.))*3.14)/3.14,st*.16);
 }
 gl_FragColor=vec4(fogIt(col,vW),1.);}`;
export const rings = [];
export function buildTerrain() {
  const g0 = ringGeo(false),
    g1 = ringGeo(true);
  for (let l = 0; l < 7; l++) {
    const m = new THREE.ShaderMaterial({
        vertexShader: terrV,
        fragmentShader: terrF,
        uniforms: { ...U, uLev: { value: V3() } },
      }),
      b = new THREE.Mesh(l ? g1 : g0, m);
    b.frustumCulled = false;
    b.step = 4 * 2 ** l;
    b.renderOrder = l;
    rings.push(b);
    scene.add(b);
  }
  U.uH.value = tex(H, N, THREE.RedFormat, THREE.FloatType);
  const h = THREE.DataUtils.toHalfFloat,
    d = new Uint16Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4;
      d[k] = h((at(H, i + 1, j) - at(H, i - 1, j)) / (2 * CELL));
      d[k + 1] = h((at(H, i, j + 1) - at(H, i, j - 1)) / (2 * CELL));
      d[k + 2] = h(ROCK[j * N + i]);
      d[k + 3] = h(clamp(H[j * N + i], -30, 1000));
    }
  U.uN.value = tex(d, N, THREE.RGBAFormat, HF, 1);
}
