/* What the rig is made of: painted steel, windows in walls, and concrete, with real shadows from its large parts */
import * as THREE from 'three';
import { P } from '../terrain.js';
import { COMMON, U } from '../../core/renderer.js';
import { BLOCKS, DY, HX, HZ, RIG } from './plan.js';

export const uRigP = { value: [0, 0] };
const f = (v) => v.toFixed(1),
  SH = [
    ...BLOCKS,
    { x: 0, z: 0, hx: HX, hz: HZ, y0: 640, y1: DY - 0.6 },
    { x: -365, z: -120, hx: 60, hz: 82, y0: 716, y1: DY - 0.6 },
    { x: 262, z: -178, hx: 30, hz: 30, y0: 800, y1: 803.4 },
  ];
/* kind: 0 steel, 1 wall with windows, 2 concrete */
export const rigMat = (kind) =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, uRigP },
    vertexColors: true,
    side: THREE.DoubleSide,
    defines: { KIND: kind },
    vertexShader: `uniform vec3 uCam;uniform vec2 uRigP;varying vec3 vW,vN,vC,vL;void main(){mat4 m=instanceMatrix;vec2 o=uRigP+${P}.*floor((uCam.xz-uRigP)/${P}.+.5);vec4 l=m*vec4(position,1.);vL=l.xyz;vec4 w=l+vec4(o.x,0.,o.y,0.);vW=w.xyz;vN=normalize(mat3(m)*normal);vC=color;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      COMMON +
      `uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL,uNight;varying vec3 vW,vN,vC,vL;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float hb(vec3 o,vec3 i,vec3 c,vec3 h){vec3 a=(c-h-o)*i,b=(c+h-o)*i,l=min(a,b),g=max(a,b);float n=max(max(l.x,l.y),l.z),x=min(min(g.x,g.y),g.z);return step(max(n,0.)+.05,x);}
float shade(vec3 o){vec3 i=1./(uSun+vec3(1e-5));float s=0.;
${SH.map((b) => ` s=max(s,hb(o,i,vec3(${f(b.x)},${f((b.y0 + b.y1) / 2)},${f(b.z)}),vec3(${f(b.hx - 0.3)},${f((b.y1 - b.y0) / 2 - 0.3)},${f(b.hz - 0.3)})));`).join('\n')}
 return s;}
void main(){vec3 n=normalize(vN),V=uCam-vW;float D=length(V);V/=D;if(!gl_FrontFacing)n=-n;vec3 a=min(vC,vec3(1.)),e=max(vC-1.,0.);
 float wl=1.-smoothstep(.5,.85,abs(n.y)),u=abs(n.x)>abs(n.z)?vL.z:vL.x,y=vL.y,fd=1.-smoothstep(250.,1500.,D),glass=0.,lamp=0.;
 float big=nz(vec2(u,y+vL.z*.3),173.).g,st=nz(vec2(u*1.6,y*.10),29.).r,fine=nz(vec2(u+vL.z,y),11.).b,fl=nz(vL.xz,83.).r*.6+nz(vL.xz,13.).g*.4;
 if(KIND==2){ // concrete shafts: lifting rings, dark wet foot, salt and stains
  float ri=smoothstep(.94,.985,abs(fract(y/9.)-.5)*2.)*wl*fd;a*=(1.-.3*ri)*(.62+.6*st)*(.7+.6*big);a=mix(a,vec3(.40,.25,.16),smoothstep(.60,.8,st)*.3*wl);
  float wet=1.-smoothstep(70.,150.,y+big*50.);a=mix(a,mix(vec3(.030,.038,.032),vec3(.05,.075,.04),fine),wet*.88);a=mix(a,vec3(.55,.55,.52),smoothstep(150.,190.,y+big*50.)*(1.-smoothstep(190.,330.,y+big*70.))*smoothstep(.45,.7,st)*.5);}
 else{ // paint, weld seams, rust that runs down, soot
  float se=smoothstep(.93,.98,abs(fract(u/6.)-.5)*2.)+smoothstep(.93,.98,abs(fract(y/3.4)-.5)*2.);float s2=smoothstep(.95,.985,abs(fract(vL.x/6.)-.5)*2.)+smoothstep(.95,.985,abs(fract(vL.z/6.)-.5)*2.);
  a*=mix(1.-.22*min(s2,1.)*fd,1.-.24*min(se,1.)*fd,wl)*(.74+.5*big)*(.84+.32*fine);
  float rust=smoothstep(.57,.76,st*.7+big*.3)*wl+smoothstep(.60,.74,fl)*(1.-wl)*.7;a=mix(a,vec3(.21,.088,.036)*(.6+.8*fine),clamp(rust,0.,1.)*.62*step(length(e),.01));
  if(n.y>.8)a*=.72+.5*fl;}
 if(KIND==1&&wl>.5){ // windows 1.2 m wide, a storey is 3.4 m
  float w=1.2/2.6,fx=fract(u/2.6),fy=fract((y-722.)/3.4),ds=1.-smoothstep(500.,2200.,D);vec2 id=floor(vec2(u/2.6,(y-722.)/3.4));
  float col=step(.12,hs(vec2(floor(id.x/7.),id.y*.0+3.)));float in1=smoothstep(.5-w*.5-.03,.5-w*.5,fx)*smoothstep(.5+w*.5+.03,.5+w*.5,fx)*smoothstep(.36,.39,fy)*smoothstep(.80,.77,fy)*col;
  glass=mix(.18*col,in1,ds);lamp=glass*step(.52,hs(id+7.));a=mix(a,vec3(.015,.02,.024),glass);
  a*=1.-.35*smoothstep(.04,.0,abs(fy-.02))*ds;}
 float sun=max(dot(n,uSun),0.),lit=stormSh(vW);if(sun>0.&&uSun.y>0.)lit*=1.-shade(vL+n*.12);
 {vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.)))&&n.y>.5)lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;}
 // under the deck and between the floors the sky is hidden
 float in0=smoothstep(8.,-30.,max(abs(vL.x)-310.,abs(vL.z)-210.)),un=step(y,721.)*in0,occ=mix(1.,mix(.30,.6,smoothstep(640.,250.,y)),un);
 vec3 sea=vec3(.03,.12,.13)*uSunE*max(uSun.y,0.)*max(.4-n.y*.6,0.)*.5*(1.-.6*in0);
 vec3 c=a*(uSunE*lit*sun+amb(n)*3.14*occ+sea*3.14)/3.14;
 float F=.03+.97*pow(1.-max(dot(n,V),0.),5.);c+=skyL(reflect(-V,n),glass>.5?1.:4.)*(glass*(.07+.7*F)+.05*F*occ);
 vec3 h=normalize(V+uSun);c+=uSunE*lit*sun*pow(max(dot(n,h),0.),mix(28.,400.,glass))*mix(.035,.8,glass)*float(KIND!=2);
 // work lights: pools of light on the decks at night, and in the dark floors by day
 float dk=max(uNight,un*step(640.,y)*.16);if(y>632.&&dk>0.){vec2 q=fract(vL.xz/34.)-.5;float g=exp(-dot(q,q)*9.);c+=a*vec3(1.,.74,.44)*dk*(.18+.75*g)*(.35+.65*max(n.y,.25));}
 c+=vec3(1.,.70,.38)*lamp*mix(.05,1.3,uNight)+e*mix(.35,1.,uNight)*(e.r>4.*e.g?step(.55,fract(uTime*.45)):1.);
 gl_FragColor=vec4(fogIt(c,vW),1.);}`,
  });
