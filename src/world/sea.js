/* Orrin: one shallow sea over sand banks, and the spray of the great wave */
import * as THREE from 'three';
import { clamp, rnd } from '../core/util.js';
import { S, state } from '../core/state.js';
import { COMMON, U, cam, scene } from '../core/renderer.js';
import { rings } from './ground.js';
import { SEA_GLSL, bigA, bigU, seaAt, seaU, uWash } from './waves.js';
import { STRIP } from './runway.js';
import { RIG } from './rig/plan.js';
import { CN, cP, cV } from '../effects/sand.js';

const vert = `precision highp float;uniform vec3 uLev,uCam;varying vec3 vW;${SEA_GLSL}
void main(){vec2 g=position.xz;float e=max(abs(g.x),abs(g.y))/128.;g-=mod(g,2.)*smoothstep(.72,.93,e);vec2 p=uLev.xy+g*uLev.z;
 float u,h=big(p,u).x,st=max(4.,max(abs(p.x-uCam.x),abs(p.y-uCam.z))/64.),ck=calmF(p);if(ck>0.)h+=roll(0,p,st*1.3,ck).x+roll(1,p,st*1.3,ck).x;
 for(int i=0;i<6;i++){vec4 s=uSw[i];float l=6.2832/length(s.xy);h+=s.z*(1.-smoothstep(l/9.,l/4.,st))*sin(dot(s.xy,p)-s.w);}
 vW=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const frag =
  COMMON +
  SEA_GLSL +
  `uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL;uniform vec4 uRip[14];uniform vec2 uAn,uStone,uRig;uniform vec3 uWash;varying vec3 vW;
float lodP;vec3 nl(vec2 p,float s){return textureLod(uNoise,p/s,max(lodP-log2(s),0.)).rgb;} // for use inside branches
void main(){vec2 p=vW.xz;float D=length(vW-uCam),u;lodP=8.+log2(max(.5*(length(dFdx(p))+length(dFdy(p))),1e-4));vec3 V=(uCam-vW)/D,B=big(p,u);float ck=calmF(p),rh=0.;vec4 r0=vec4(0.),r1=r0;if(ck>0.){float fw=length(fwidth(p));r0=roll(0,p,fw*.7,ck);r1=roll(1,p,fw*.7,ck);rh=r0.x+r1.x;}vec2 rg=r0.yz+r1.yz,s=B.yz+rg;float sw=0.;
 for(int i=0;i<6;i++){vec4 w=uSw[i];float l=6.2832/length(w.xy),a=dot(w.xy,p)-w.w,f=1.-smoothstep(l*22.,l*60.,D);s+=w.xy*w.z*cos(a)*f;sw+=w.z*sin(a)*f;}
 float T=uTime,wall=smoothstep(.12,.8,length(B.yz));
 // wavelets from 32 m down to 12 cm. Small ones fade with distance and turn into a wider sun glint
 vec2 r=(nz(p+T*vec2(3.,1.2),256.).rg-.5)*.035+(nz(p-T*vec2(.9,1.6),64.).gr-.5)*.07;
 float nr=1.-smoothstep(35.,170.,D),lost=.0;r+=((nz(p+T*vec2(1.1,.5),16.).rg-.5)*.13+(nz(p.yx-T*vec2(.35,.6),8.).gr-.5)*.12)*(1.-.72*nr);
 // close view: real ripples, each with its own direction and speed. A ripple too small to see becomes roughness.
 vec2 wq=vec2(0.);float g1=1.,g2=1.;if(nr>0.){wq=(textureLod(uNoise,p/64.,4.).rg-.5)*4.;g1=.45+1.1*nl(p-T*vec2(1.6,.7),128.).r;g2=.25+1.5*nl(p+T*vec2(.9,-.5),32.).g;
  vec2 o=p-uAn+wq,rs=vec2(0.);float fp=exp2(lodP-8.);for(int i=0;i<14;i++){vec4 w=uRip[i];float k=length(w.xy),f=1.-smoothstep(.12,.42,fp*k*.159),a,A=w.z*(i<6?g1:g2);if(f<=0.){lost+=A*A*.4;continue;}a=dot(w.xy,o)+w.w;rs+=w.xy/k*A*1.9*exp(sin(a)-1.)*cos(a)*f;lost+=A*A*(1.-f)*.4;}
  if(uWash.z>.01){vec2 dv=p-uWash.xy;float d=length(dv);if(d<70.)rs+=dv/max(d,.5)*uWash.z*.34*sin(d*2.6-T*9.+nl(p,8.).r*3.)*exp(-d/17.)*smoothstep(1.,4.,d);}
  r+=rs*nr;}
 r*=.75+.6*nz(p+T*vec2(4.,1.7),1024.).g; // gusts
 {float q=smoothstep(3.,30.,rh);if(q>0.)r+=q*((nl(p+vec2(T*7.,T*2.),110.).rg-.5)*.34+(nl(p.yx-T*vec2(3.,4.),41.).gr-.5)*.22);}
 vec3 n=normalize(vec3(-s.x-r.x,1.,-s.y-r.y)),n0=normalize(vec3(-B.y-rg.x,1.,-B.z-rg.y));
 float lit=stormSh(vW);vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.))))lit*=1.-textureLod(uMask,mu,uMaskL).r*.6;
 {vec2 k=p+uSun.xz/max(uSun.y,.1)*(860.-vW.y)-uStone;k-=P*floor(k/P+.5);float e=length(k/vec2(960.,440.))+(textureLod(uNoise,k/1024.,3.).r-.5)*.8;lit*=1.-.85*(1.-smoothstep(.86,1.04,e));} // shadow of the floating stone
 if(abs(u)<3600.&&D<14000.){float k=1.,s0=1./cosh(clamp(u/(u>0.?330.:900.),-20.,20.)),A=B.x/max(s0*s0,1e-4);if(A<700.)for(int i=1;i<7;i++){float t=float(i*i)*46.,v=u+uSun.x*t,c=1./cosh(clamp(v/(v>0.?330.:900.),-20.,20.));k=min(k,1.-smoothstep(-14.,22.,A*c*c-vW.y-uSun.y*t));}lit*=mix(.06,1.,k);}
 float rd=clamp(B.x/420.,0.,1.);
 vec3 E=(uSunE*lit*max(uSun.y*.8+.2,0.)+amb(vec3(0.,1.,0.))*3.14)/3.14;
 // the bed: sand banks under clear, shallow water, seen through the bent surface
 vec2 pr=vec2(3.*p.x+p.y,3.*p.y-p.x);float bank=textureLod(uNoise,pr/16384.,2.).r*.5+textureLod(uNoise,(pr+(textureLod(uNoise,p/2048.,2.).rg-.5)*1400.)/4096.,2.).g*.38+nz(p,1024.).r*.12;
 float dep=mix(1.1,4.2,smoothstep(.34,.66,bank))+max(B.x+rh-.3,0.);
 vec3 rf=refract(-V,n,.75);float iy=1./max(-rf.y,.3);vec2 q=p+rf.xz*iy*min(dep,6.);float bf=1.-smoothstep(5.,11.,dep);
 float L=dep*(iy+1./sqrt(1.-(1.-uSun.y*uSun.y)*.5625));
 vec3 bs=vec3(.60,.525,.395)*(.80+.22*nz(q,64.).r+.14*nz(q,8.).g+.12*nz(q,1024.).b);
 float bw=dot(vec2(12300.,4100.),fwidth(p))/P,ca=0.;
 if(bw<.45&&dep<12.){float bx=fract(dot(q,vec2(12300.,4100.))/P+(textureLod(uNoise,q/32.,2.5).r-.5)*1.6+(textureLod(uNoise,q/128.,2.5).g-.5)*3.);
  bs*=1.+.26*(smoothstep(0.,.6,bx)*(1.-smoothstep(.7,1.,bx))-.45)*(1.-smoothstep(.12,.45,bw));}
 // caustics: each ripple is a lens. The bed is bright where the curved surface brings the light together.
 if(nr>0.&&dep<12.){bs*=.92+.1*nl(q,2.).r+.08*nl(q,1.).b*(1.-smoothstep(6.,40.,D));
  float d1=min(dep,3.2)*.25,xx=0.,yy=0.,xy=0.,fp=exp2(lodP-8.);vec2 o=q+uSun.xz*.75*dep-uAn+(textureLod(uNoise,q/64.,4.).rg-.5)*4.;
  for(int i=0;i<11;i++){vec4 w=uRip[i];float k2=dot(w.xy,w.xy),k=sqrt(k2);if(fp*k*.159>.42)break;float a=dot(w.xy,o)+w.w,s=sin(a),c=cos(a),e=w.z*1.9*exp(s-1.)*(c*c-s)/k*(i<6?g1:g2)*(1.-smoothstep(.12,.42,fp*k*.159))*exp(-k*dep*.045);xx+=e*w.x*w.x;yy+=e*w.y*w.y;xy+=e*w.x*w.y;}
  float dt=(1.+d1*xx)*(1.+d1*yy)-d1*d1*xy*xy;ca=(min(1./(abs(dt)+.14),5.)-.86)*nr;}
 vec3 ext=vec3(.31,.092,.062),sc=vec3(.010,.083,.124);
 vec3 body=(bs*mix(1.,max(1.+.16*nr+.62*ca,.5),lit*smoothstep(.1,.4,uSun.y))*exp(-L*ext)*bf+sc*(1.-exp(-L*.16))*mix(1.,.42,smoothstep(6.,60.,dep)))*.44;
 float thin=smoothstep(.55,1.,rd)*smoothstep(900.,0.,abs(u)),bl=pow(max(dot(-V,uSun),0.),3.);
 body+=vec3(.03,.20,.17)*(thin*.55+wall*rd*.18);float rt=smoothstep(12.,48.,rh);body+=vec3(.02,.15,.125)*rt*(.25+.75*smoothstep(.1,.5,length(rg)));
 float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);F*=mix(1.,.72,smoothstep(500.,9000.,D));vec3 R=reflect(-V,n);R.y=abs(R.y)+.015;
 float sp=pow(max(dot(n,normalize(V+uSun)),0.),mix(clamp(1.7/(lost+.0011),140.,1500.),90.,smoothstep(0.,2600.,D)));
 vec3 c=mix(body*E*1.6,skyL(normalize(R),1.5),F)+uSunE*lit*(sp*(F*6.+mix(.25,.05,smoothstep(0.,2600.,D)))+vec3(.01,.06,.05)*(thin+rt*.7)*bl);
 // foam: old streaks along the wind, breaking swell, and the torn face and crest of the great wave
 if(abs(u)<2600.){
 float f1=nl(p+vec2(T*3.,0.),420.).r,f2=nl(p-vec2(T*1.2,T),53.).g,f3=nl(p,11.).b;
 float lace=smoothstep(.56,.8,f1*.62+f2*.42+f3*.1)*smoothstep(.45,.62,f1);
 vec2 fall=vec2((u+T*30.)/900.,p.y/170.);float t1=textureLod(uNoise,fall,max(lodP-8.,0.)).r,t2=textureLod(uNoise,fall*vec2(2.3,3.7)+.37,max(lodP-6.4,0.)).g,t3=nl(p+vec2(-T*55.,0.),23.).r;
 float veins=smoothstep(.45,.74,t1*.55+t2*.5+t3*.12),face=smoothstep(0.,120.,u)*wall*smoothstep(.10,.5,rd);
 float lip=smoothstep(130.,10.,abs(u-35.)+(t2-.5)*120.+(t3-.5)*60.)*smoothstep(90.,230.,B.x),toe=smoothstep(170.,0.,abs(u-690.)+(t2-.5)*260.)*smoothstep(.3,.7,t3+t1*.4)*smoothstep(100.,250.,400.*step(.05,rd));
 float back=smoothstep(-1500.,-60.,u)*step(u,0.)*smoothstep(80.,260.,B.x+120.)*.6;
 float foam=clamp(veins*face*.85+lip*.95+lace*back*.7+toe*.5*step(0.,u),0.,1.);foam*=mix(1.,.75,smoothstep(3000.,14000.,D));
 float nl=max(dot(normalize(mix(n0,n,.6)),uSun),0.);
 c=mix(c,vec3(.74,.80,.80)*(uSunE*lit*(nl*.85+.1)+amb(n)*3.14*.9)/3.14*(.7+.4*f3),foam);
 }
 // rollers: only the tall parts break. White water spills from the crest, thin lines of foam stay on the water behind
 float fo=0.,f0=0.;if(ck>0.&&max(r0.x,r1.x)>.6){float t0=nl(p+vec2(T*5.,-T),330.).g,t1=nl(p+vec2(T*6.,T*2.),121.).r,t2=nl(p-vec2(T*3.,T),37.).g,t3=nl(p+vec2(-T*9.,T*4.),9.).b,t4=nl(p+vec2(T*2.,T*3.),2.7).r;f0=t3*.6+t4*.4;
  float rag=t1*.42+t2*.34+t3*.16+t4*.08;
  for(int i=0;i<2;i++){vec4 r=i==0?r0:r1;float w=i==0?1.:.62,v=r.w/w,br=smoothstep(34.*w,62.*w,r.x+(t0-.5)*46.*w);
   float spill=br*smoothstep(-14.,-2.,v)*smoothstep(12.+130.*t1*t0,0.,v)*smoothstep(.36,.56,rag),
    edge=smoothstep(9.,0.,abs(v+2.)+(t2-.5)*14.)*smoothstep(20.*w,40.*w,r.x+(t0-.5)*30.*w)*.8,
    net=1.-abs(rag*2.-1.)*7.,old=clamp(net,0.,1.)*smoothstep(-330.,-20.,v)*step(v,0.)*smoothstep(.42,.62,t0)*.5;
   fo=max(fo,max(max(spill,edge),old));}}
 // white water round the legs of the rig
 {vec2 k=p-uRig;k-=P*floor(k/P+.5);if(max(abs(k.x),abs(k.y))<520.){vec2 q=abs(k)-vec2(215.,135.);float d=length(q)-43.,a=nl(p-vec2(T*4.,T),31.).r,b=nl(p+vec2(T*2.,-T*3.),9.).g;f0=b;
  fo=max(fo,smoothstep(20.+26.*a,0.,d)*smoothstep(.3,.6,a*.5+b*.55+.12*smoothstep(12.,0.,d))*.95);
  vec2 sh=k+uSun.xz/max(uSun.y,.1)*(650.-vW.y);c*=1.-.5*smoothstep(12.,-12.,max(abs(sh.x)-310.,abs(sh.y)-210.))*smoothstep(.02,.15,uSun.y);}
  else{vec2 sh=k+uSun.xz/max(uSun.y,.1)*(650.-vW.y);c*=1.-.5*smoothstep(12.,-12.,max(abs(sh.x)-310.,abs(sh.y)-210.))*smoothstep(.02,.15,uSun.y);}}
 if(fo>0.)c=mix(c,vec3(.74,.80,.80)*(uSunE*lit*(max(dot(normalize(mix(n0,n,.6)),uSun),0.)*.85+.1)+amb(n)*3.14*.9)/3.14*(.7+.4*f0),clamp(fo,0.,1.)*mix(1.,.7,smoothstep(3000.,14000.,D)));
 gl_FragColor=vec4(fogIt(c,vW),1.);}`;
const sheets = [];
export function buildSea() {
  seaU.uStone.value = [STRIP.sea.x, STRIP.sea.z];
  seaU.uRig.value = [RIG.x, RIG.z];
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
  return sheets;
}
/* Spray torn from the crest, near the camera only */
export function sprayTick(dt) {
  const cx = cam.position.x,
    cz = cam.position.z,
    u = bigU(cx, cz),
    low = clamp(1 - S.agl / 34) * (S.hm > 0.5 || S.landed ? 1 : 0);
  uWash.value = [S.p.x, S.p.z, S.p.y < 300 ? low * (S.landed ? 0.12 + 0.6 * S.effC : 1) : 0];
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
