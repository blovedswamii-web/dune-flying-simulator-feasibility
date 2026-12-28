/* WebGL renderer, textures and shared shader code */
import * as THREE from 'three';
import { $, V3, clamp, rnd } from './util.js';
import { WIND } from './state.js';
import { N, P, pn } from '../world/terrain.js';

export const R = new THREE.WebGLRenderer({
  canvas: $('gl'),
  antialias: false,
  powerPreference: 'high-performance',
});
R.autoClear = false;
R.toneMapping = THREE.NoToneMapping;
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(62, 1, 1, 90000);
export const HF = THREE.HalfFloatType,
  LF = THREE.LinearFilter,
  RP = THREE.RepeatWrapping;
export const rt = (w, h, o = {}) =>
  new THREE.WebGLRenderTarget(w, h, { type: HF, minFilter: LF, magFilter: LF, depthBuffer: false, ...o });
export const tex = (d, w, f, t, mip) => {
  const x = new THREE.DataTexture(d, w, w, f, t);
  x.wrapS = x.wrapT = RP;
  x.magFilter = mip ? LF : THREE.NearestFilter;
  x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  x.generateMipmaps = !!mip;
  x.anisotropy = mip ? 8 : 1;
  x.needsUpdate = true;
  return x;
};
export const shTex = tex(new Uint8Array(N * N * 2), N, THREE.RGFormat, THREE.UnsignedByteType, 1);
export const skyRT = rt(512, 256, {
  wrapS: RP,
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
});
export const maskRT = rt(256, 256, {
  type: THREE.UnsignedByteType,
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
  depthBuffer: true,
});
const noiseTex = (() => {
  const n = 256,
    // half float: 8 bits show as contour lines when the noise is enlarged or used for slopes
    d = new Uint16Array(n * n * 4),
    hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n,
        k = (j * n + i) * 4;
      let a = 0,
        b = 0;
      for (let o = 0, f = 8, g = 0.55; o < 5; o++, f *= 2, g *= 0.52) {
        a += pn(u, v, f, 40 + o) * g;
        b += pn(u, v, f, 60 + o) * g;
      }
      d[k] = hf(clamp(0.5 + a * 0.62));
      d[k + 1] = hf(clamp(0.5 + b * 0.62));
      d[k + 2] = hf(clamp(0.5 + pn(u, v, 32, 80) * 0.8));
      d[k + 3] = hf(rnd());
    }
  return tex(d, n, THREE.RGBAFormat, THREE.HalfFloatType, 1);
})();
export const U = {
  uH: { value: null },
  uN: { value: null },
  uD: { value: shTex },
  uDm: { value: 1 }, // fade between the last sun shadows and the new ones
  uDay: { value: V3(0, 1, 0) }, // the true sun. uSun is the light in use: at night, the ringed planet
  uG: { value: null },
  uMk: { value: null }, // wheel marks, trenches and waste sand at the two dredge fields
  uFd: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uGlow: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uDz: { value: null }, // shadow depth of the nearest dredge
  uDzM: { value: new THREE.Matrix4() },
  uDzOn: { value: 0 },
  uGust: { value: 0.3 },
  uDf: { value: null }, // ground moved by a harrow: height, disturbance
  uDfC: { value: new THREE.Vector4() }, // middle of that layer, on, blend between its two states
  uWm: { value: 0 }, // ground for checks: 1 grey, 2 height, 3 support
  uHo: { value: [new THREE.Vector4(), new THREE.Vector4()] }, // open holes: x, z, heading, seed
  uHo2: { value: [new THREE.Vector4(), new THREE.Vector4()] }, // half width, half length, on
  uHw: { value: new THREE.Vector4(0, 0, 0, 0) }, // the harrow near the surface: place, reach, on
  uHz: { value: null }, // its shadow depth
  uHzM: { value: new THREE.Matrix4() },
  uHzOn: { value: 0 },
  uNoise: { value: noiseTex },
  uSky: { value: skyRT.texture },
  uSun: { value: V3(0, 1, 0) },
  uSunE: { value: V3(1, 1, 1) },
  uGround: { value: V3() },
  uCam: { value: V3() },
  uCity: { value: new THREE.Vector4(0, 0, 0, 0) }, // capital: place near the camera, ground height, shadow on
  uCs: { value: null }, // its shadow depth
  uCsM: { value: new THREE.Matrix4() },
  uCm: { value: null }, // its roads, lamps and buildings, for the ground
  uNight: { value: 0 },
  uHd: { value: null }, // fine rock relief
  uTime: { value: 0 },
  uHaze: { value: 1 },
  uMask: { value: maskRT.texture },
  uMaskM: { value: new THREE.Matrix4() },
  uMaskL: { value: 0 },
  uSt: { value: new THREE.Vector4(0, 0, 2600, 0) },
  uFl: { value: new THREE.Vector4(0, 0, 0, 0) },
  uSea: { value: 0 },
  uDuC: { value: V3(0.72, 0.48, 0.31) },
  uStC: { value: V3(0.7, 0.43, 0.255) },
};
export const blankTex = tex(new Uint8Array(4), 1, THREE.RGBAFormat, THREE.UnsignedByteType);
const ATM = `uniform float uSea;const vec3 bR=vec3(4.6,10.8,26.5)*1e-6;
#define bM mix(vec3(15.,12.6,9.6)*1e-6,vec3(13.,13.6,13.8)*1e-6,uSea)
#define bA mix(vec3(.8,2.2,5.6)*1e-6,vec3(1.6,.9,1.3)*1e-6,uSea)
const float HR=8000.,HM=1500.,RG=6360e3,RA=6430e3;
float hitS(vec3 o,vec3 d,float r){float b=dot(o,d);return -b+sqrt(max(b*b-dot(o,o)+r*r,0.));}`;
/* Height change and disturbance of the ground that harrows move. Layer 0 = near, 1 = the whole map */
export const SHIFT = `uniform highp sampler2DArray uDf;uniform vec4 uDfC;
vec3 dfQ(vec2 p){vec2 q=p-uDfC.xy;q-=${P}.*floor(q/${P}.+.5);float m=max(abs(q.x),abs(q.y)),e=uDfC.z<.5?0.:1.-smoothstep(1850.,2030.,m);vec3 r=vec3(0.);
 if(e>0.){vec4 t=textureLod(uDf,vec3((p/4.+.5)/1024.,0.),0.);r=vec3(mix(t.r,t.g,uDfC.w),t.ba)*e;}if(e<1.)r+=vec3(textureLod(uDf,vec3((p/32.+.5)/1024.,1.),0.).gb,0.)*(1.-e);return r;}
vec2 dfT(vec2 p){return dfQ(p).xy;}`;
export const COMMON = `precision highp float;precision highp sampler2D;
uniform sampler2D uSky,uNoise,uN,uD,uDz,uCs;uniform mat4 uCsM;uniform vec4 uCity;uniform mat4 uDzM;uniform float uDzOn,uDm;uniform vec3 uSun,uSunE,uGround,uCam;uniform float uTime,uHaze;uniform vec4 uSt,uFl;uniform vec3 uStC;
const float P=${P}.,TN=${N}.;const vec2 WD=vec2(${WIND.x.toFixed(5)},${WIND.z.toFixed(5)});
vec3 skyL(vec3 d,float l){return textureLod(uSky,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb;}
vec3 amb(vec3 n){return skyL(normalize(vec3(n.x*.7,max(n.y,0.)*.8+.35,n.z*.7)),5.)*1.05+uGround*(.22*(1.-n.y)+.20);}
// Storm: uSt = centre x, centre z, radius, strength. uFl = lightning position and brightness.
const float SH=1500.;
float stormD(vec3 p){vec2 q=p.xz-uSt.xy;float e=uSt.z-length(q);vec2 m=p.xz-WD*uTime*24.;
 float a=textureLod(uNoise,(m+p.y*vec2(.55,.8))/2048.,1.).r,b=textureLod(uNoise,vec2(m.x-m.y+uTime*9.,p.y*1.3-uTime*14.)/760.,1.).g,c=textureLod(uNoise,(m.yx+p.y*vec2(-.9,.6)+uTime*12.)/300.,1.).r;
 float n=a*.9+b*.7+c*.35-.98;float top=SH*uSt.w*(.82+n*.75);
 return smoothstep(-60.,170.,e+n*620.-p.y*.16)*smoothstep(top,top*.72,p.y)*uSt.w*(1.-.75*smoothstep(3300.,1800.,length(p.xz-uCity.xy)))*mix(1.,clamp(.12+(b*.6+c*.6-.3)*1.5,.06,1.),smoothstep(100.,500.,e));}
vec4 stormM(vec3 rd,float D,out float t0){t0=0.;if(uSt.w<.01)return vec4(0.);vec2 o=uCam.xz-uSt.xy;float R=uSt.z+420.,T=SH*uSt.w*1.3,a=max(dot(rd.xz,rd.xz),1e-6),b=dot(o,rd.xz),h=b*b-a*(dot(o,o)-R*R);
 if(h<0.)return vec4(0.);h=sqrt(h);t0=max((-b-h)/a,0.);float t1=min((-b+h)/a,D);
 if(rd.y>1e-4)t1=min(t1,(T-uCam.y)/rd.y);else if(uCam.y>T)t0=max(t0,(T-uCam.y)/min(rd.y,-1e-4));
 if(t1<=t0)return vec4(0.);float L=min(t1-t0,2600.),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),pt=0.,Tr=1.;vec3 C=vec3(0.);
 vec3 A=skyL(vec3(0.,1.,0.),5.)*.9+uGround*.5;
 for(int i=0;i<20;i++){float x=(float(i)+.3+j*.45)/19.;x=min(x,1.);float t=L*x*mix(x,1.,.35),ds=t-pt;pt=t;vec3 p=uCam+rd*(t0+t);float d=stormD(p);if(d<.004)continue;
  float s=stormD(p+uSun*150.),lt=exp(-s*1.9)*.8+.2*smoothstep(0.,SH,p.y),al=1.-exp(-d*ds*.0125);
  vec3 l=uSunE*(.012+.17*lt)+A*(.16+.7*clamp(p.y/SH,0.,1.));vec3 fv=p-uFl.xyz;l+=vec3(.75,.85,1.)*uFl.w*exp(-dot(fv,fv)/360000.);
  C+=Tr*al*l*uStC;Tr*=1.-al;if(Tr<.01)break;}
 return vec4(C,1.-Tr);}
float stormSh(vec3 w){return 1.-.93*uSt.w*smoothstep(-350.,350.,uSt.z-length(w.xz+uSun.xz/max(uSun.y,.25)*350.-uSt.xy));}
vec3 hazeIt(vec3 c,vec3 w){vec3 r=w-uCam;float D=length(r);r/=D;float k=(w.y-uCam.y)/420.;
 float od=uHaze*6.2e-5*D*exp(-max(uCam.y,0.)/420.)*(abs(k)<1e-3?1.:(1.-exp(-k))/k)+D*uHaze*1.1e-5;
 vec3 T=exp(-od*vec3(.86,1.,1.2));vec3 hz=skyL(normalize(vec3(r.x,max(r.y,.045),r.z)),1.5);return c*T+hz*(1.-T);}
vec3 stormOn(vec3 c,vec3 rd,float D){float t;vec4 s=stormM(rd,D,t);if(s.a<.002)return c;return c*(1.-s.a)+hazeIt(s.rgb/s.a,uCam+rd*(t+1.))*s.a;}
vec3 fogIt(vec3 c,vec3 w){vec3 r=w-uCam;float D=length(r);return stormOn(hazeIt(c,w),r/D,D);}
float shD(vec2 uv){vec2 d=texture2D(uD,uv).rg;float s=mix(d.r,d.g,uDm);return s*s*600.;}
float dzS0(vec3 w,float bias){if(uDzOn<.5)return 1.;vec4 q=uDzM*vec4(w,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;float r=0.;float a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
 for(int i=0;i<8;i++){float f=(float(i)+.5)/8.,b=float(i)*2.4;vec2 o=m*vec2(cos(b),sin(b))*sqrt(f)*.0021;r+=step(s.z-bias,textureLod(uDz,s.xy+o,0.).r);}return r/8.;}
// shadows inside the capital
float cySh(vec3 w){if(uCity.w<.5||max(abs(w.x-uCity.x),abs(w.z-uCity.y))>3600.)return 1.;vec4 q=uCsM*vec4(w-vec3(uCity.x,0.,uCity.y),1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;float r=0.,a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
 for(int i=0;i<6;i++){float b=float(i)*2.4;r+=step(s.z-.00012,textureLod(uCs,s.xy+m*vec2(cos(b),sin(b))*sqrt((float(i)+.5)/6.)*.00042,0.).r);}return r/6.;}
uniform sampler2D uHz;uniform mat4 uHzM;uniform float uHzOn;
float hwSh(vec3 w){if(uHzOn<.5)return 1.;vec4 q=uHzM*vec4(w,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;float r=0.,a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 for(int i=0;i<6;i++){float b=float(i)*2.4+a;r+=step(s.z-.0016,textureLod(uHz,s.xy+vec2(cos(b),sin(b))*sqrt((float(i)+.5)/6.)*.0028,0.).r);}return r/6.;}
float dzSh(vec3 w,float bias){return dzS0(w,bias)*cySh(w+vec3(0.,.7,0.))*hwSh(w);}
vec3 nz(vec2 p,float s){return texture2D(uNoise,p/s).rgb;}
vec3 rockA(vec3 w,vec3 n,out float b){vec3 a=abs(n);a/=a.x+a.y+a.z;
 float t=nz(w.zy,128.).r*a.x+nz(w.xy,128.).r*a.z+nz(w.xz,128.).r*a.y,f=nz(w.zy,16.).g*a.x+nz(w.xy,16.).g*a.z+nz(w.xz,16.).g*a.y;
 float y=w.y+t*9.+nz(w.xz,2048.).r*40.;float s=texture2D(uNoise,vec2(y/210.,.37)).r,s2=texture2D(uNoise,vec2(y/42.,.71)).g,s3=texture2D(uNoise,vec2(y/11.,.13)).r;
 vec3 c=mix(vec3(.105,.07,.075),vec3(.30,.165,.125),smoothstep(.35,.62,s));c=mix(c,vec3(.52,.40,.31),smoothstep(.55,.75,s2)*.42);
 c*=.92+.16*smoothstep(.35,.65,s3);b=t*2.4+f*.5+s2*.35+s3*.3;return c*(.55+.5*t+.45*f);}
vec3 bump(vec3 n,vec3 w,float b,float k){vec3 x=dFdx(w),y=dFdy(w),r1=cross(y,n),r2=cross(n,x);float d=dot(x,r1);vec3 g=sign(d)*(dFdx(b)*r1+dFdy(b)*r2);return normalize(abs(d)*n-k*g+n*1e-9);}
`;
const quadG = new THREE.PlaneGeometry(2, 2),
  quadM = new THREE.Mesh(quadG),
  quadS = new THREE.Scene(),
  quadC = new THREE.Camera();
quadM.frustumCulled = false;
quadS.add(quadM);
const QV = `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const post = (f, u) =>
  new THREE.ShaderMaterial({
    vertexShader: QV,
    fragmentShader: 'precision highp float;varying vec2 vU;' + f,
    uniforms: u,
    depthTest: false,
    depthWrite: false,
  });
export const draw = (m, t) => {
  quadM.material = m;
  R.setRenderTarget(t);
  R.render(quadS, quadC);
};
export const skyLutM = post(
  ATM +
    `uniform vec3 uDay,uGround;
#define uSun uDay
void main(){float th=(vU.x-.5)*6.2831853,ph=(vU.y-.5)*3.14159265;vec3 d=vec3(cos(ph)*cos(th),sin(ph),cos(ph)*sin(th));bool dn=d.y<0.;d.y=abs(d.y);d=normalize(d+vec3(0.,.002,0.));
 vec3 o=vec3(0.,RG+120.,0.);float L=hitS(o,d,RA),mu=dot(d,uSun);vec3 tau=vec3(0.),sR=vec3(0.),sM=vec3(0.),ms=vec3(0.);float pt=0.;
 for(int i=0;i<40;i++){float t1=L*pow(float(i+1)/40.,2.6),ds=t1-pt;vec3 p=o+d*(pt+ds*.5);pt=t1;float h=length(p)-RG,r=exp(-h/HR)*ds,m=exp(-h/HM)*ds;
  tau+=bR*r+(bM+bA)*m;float l=hitS(p,uSun,RA);vec3 tl=vec3(0.);float q=0.;for(int j=0;j<8;j++){float e=l*pow(float(j+1)/8.,2.),de=e-q;vec3 pp=p+uSun*(q+de*.5);q=e;float hh=max(length(pp)-RG,0.);tl+=bR*exp(-hh/HR)*de+(bM+bA)*exp(-hh/HM)*de;}
  vec3 A=exp(-tau-tl),B=exp(-tau-tl*.28);sR+=A*r;sM+=A*m;ms+=B*(bR*r+bM*m);}
 float pr=.0597*(1.+mu*mu),g=.74,pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 c=20.*(sR*bR*pr+sM*bM*pm+ms*.052);c+=vec3(.011,.019,.040)*(.6+.8*exp(-d.y*5.));if(dn)c=mix(c,uGround,smoothstep(0.,.12,-sin(ph)));gl_FragColor=vec4(c,1.);}`,
  { uDay: U.uDay, uGround: U.uGround, uSea: U.uSea },
);
