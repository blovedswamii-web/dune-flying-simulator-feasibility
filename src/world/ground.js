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
float rip(vec2 p,vec2 k,float w,float a,inout vec2 s){float ph=dot(p,k)*${((2 * PI) / P).toFixed(9)}+w,fw=fwidth(ph),f=1.-smoothstep(.7,2.4,fw);float c=cos(ph+.5*sin(ph));s+=normalize(k)*c*a*f;return f;}
void main(){vec2 p=vW.xz,uv=(p/${CELL}.+.5)/TN;vec4 t=texture2D(uN,uv);vec2 s=t.xy;float D=length(vW-uCam);vec3 V=(uCam-vW)/D;
 vec3 n0=normalize(vec3(-s.x,1.,-s.y));float sl=length(s),lh=t.w;
 vec3 q1=nz(p,2048.),q2=nz(p,256.),q3=nz(p,32.),q4=nz(p,4.);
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
  float flatS=(1.-smoothstep(.3,.52,sl))*(1.-rock);vec2 rs=vec2(0.);
  float wa=(q3.r-.5)*7.+(q2.g-.5)*16.;rip(p,vec2(1830.,774.),wa,.055*flatS*(.4+q2.r),rs);rip(p,vec2(9300.,3930.),wa*2.5+(q4.r-.5)*3.,.10*flatS,rs);
  rs+=(q4.rg-.5)*.14*(1.-smoothstep(60.,500.,D));
  vec3 n=normalize(vec3(-s.x-rs.x,1.,-s.y-rs.y));
  vec3 sand=mix(vec3(.60,.335,.185),vec3(.64,.31,.205),smoothstep(.4,.65,q1.r));sand=mix(sand,vec3(.73,.50,.325),smoothstep(.45,.7,q1.g)*.7);
  sand*=.86+.2*q2.r+.12*q3.g;sand=mix(sand,sand*vec3(.86,.8,.76),smoothstep(.35,.62,sl)*.5);
  float hi=smoothstep(90.,300.,vW.y);sand=mix(sand,vec3(.80,.56,.36),hi*.4);
  float iron=smoothstep(.52,.74,texture2D(uNoise,vec2(dot(p,WD)/3100.,dot(p,vec2(-WD.y,WD.x))/520.)).r)*(1.-smoothstep(.1,.34,sl));sand=mix(sand,vec3(.40,.215,.15),iron*.5);
  float cr=smoothstep(10.,1.,lh+(q2.r-.5)*8.)*(1.-rock);sand=mix(sand,vec3(.80,.74,.66)*(.82+.3*q3.b),cr);
  if(rock>.01){float b;vec3 rc=rockA(vW,n0,b);n=normalize(mix(n,bump(n0,vW,b,2.4/(1.+D*.0006)),rock));sand=mix(sand,rc,rock);}
  float along=dot(p,WD),acr=dot(p,vec2(-WD.y,WD.x));float st=texture2D(uNoise,vec2((along-uTime*17.)/420.,acr/46.)).r*texture2D(uNoise,vec2((along-uTime*11.)/150.,acr/19.)).g;
  st=smoothstep(.23,.42,st)*(1.-rock)*(1.-smoothstep(200.,2600.,D))*(1.-cr)*smoothstep(.02,.3,dot(n0,uSun))*lit;
  float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),0.);nl=mix(nl,sqrt(nl)*max(dot(n0,uSun)*2.,0.)*.5,.18*(1.-rock));
  float gl=pow(max(dot(normalize(reflect(-uSun,n)),V),0.),6.);
  vec3 E=uSunE*lit*nl+amb(n)*3.14*(1.-.35*rock*(1.-q3.r));
  col=sand*E/3.14+uSunE*lit*gl*.022*(1.-rock)*nl;
  float spk=step(.985,texture2D(uNoise,p*1.7).a)*step(.9,fract(texture2D(uNoise,p*.61).a+dot(V,vec3(7.,11.,5.))));col+=uSunE*lit*spk*nl*.35*(1.-rock)*(1.-smoothstep(8.,55.,D));
  col=mix(col,vec3(.74,.50,.32)*(uSunE*lit*(.25+.5*max(uSun.y,0.))+amb(vec3(0.,1.,0.))*3.14)/3.14,st*.26);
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
