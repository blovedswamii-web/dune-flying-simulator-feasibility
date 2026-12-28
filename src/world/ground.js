/* Terrain mesh and shader */
import * as THREE from 'three';
import { PI, V3, clamp } from '../core/util.js';
import { CELL, GD, GN as TG, H, HD, HDA, N, P, RD, ROCK, at } from './terrain.js';
import { COMMON, HF, SHIFT, U, scene, tex } from '../core/renderer.js';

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
const terrV = `precision highp float;precision highp sampler2D;uniform sampler2D uH,uN,uHd;uniform vec3 uLev,uCam;varying vec3 vW;
${SHIFT}
float hh(ivec2 i){return texelFetch(uH,i&${N - 1},0).r;}
vec4 cw(float f){return vec4(((2.-f)*f-1.)*f,(3.*f-5.)*f*f+2.,((4.-3.*f)*f+1.)*f,(f-1.)*f*f)*.5;}
float ht(vec2 p){p/=${CELL}.;vec2 b=floor(p);ivec2 i=ivec2(b);vec4 x=cw(p.x-b.x),y=cw(p.y-b.y);float s=0.;for(int q=0;q<4;q++){s+=y[q]*dot(x,vec4(hh(i+ivec2(-1,q-1)),hh(i+ivec2(0,q-1)),hh(i+ivec2(1,q-1)),hh(i+ivec2(2,q-1))));}return s;}
void main(){vec2 g=position.xz;float e=max(abs(g.x),abs(g.y))/${GN / 2}.;g-=mod(g,2.)*smoothstep(.72,.93,e);vec2 p=uLev.xy+g*uLev.z;
 float y=ht(p),d=length(vec3(p.x,y,p.y)-uCam);if(d<1500.){float r=textureLod(uN,(p/${CELL}.+.5)/${N}.,0.).z;if(r>0.)y+=r*${HDA}.*textureLod(uHd,(p/4.+.5)/${HD}.,0.).r*(1.-smoothstep(900.,1500.,d));}
 y+=dfT(p).x;vW=vec3(p.x,max(y,0.),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const terrF =
  COMMON +
  `uniform sampler2D uG,uMk,uHd,uCm;uniform float uNight;uniform vec4 uFd[2],uGlow[2];uniform float uGust;uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL;varying vec3 vW;uniform vec4 uHw;uniform float uWm;
#ifdef HOLE
uniform vec4 uHo[2],uHo2[2];
#endif
${SHIFT}
vec2 fwP;float lodP;vec3 nl(vec2 p,float s){return textureLod(uNoise,p/s,max(lodP-log2(s),0.)).rgb;} // for use inside branches
// Wind ripples: k = whole waves across the map, w = bend. Long slope to windward, short steep lee. Returns the crest.
float rip(vec2 p,vec2 k,float w,float a,inout vec2 s){float c=dot(p,k)/P,fw=dot(abs(k),fwP)/P,f=1.-smoothstep(.12,.42,fw);if(f<=0.)return 0.;float x=fract(c+w),lee=smoothstep(.66,.78,x)*(1.-smoothstep(.92,1.,x));s+=normalize(k)*(.2-.78*lee)*a*f;return (smoothstep(.2,.68,x)*(1.-smoothstep(.7,.95,x))-.35)*f*min(a*6.,1.);}
vec3 sm(vec2 p,float s){return textureLod(uNoise,p/s,3.2).rgb;} // broad bends only
// marks: r = pressed by tracks, g = dug, b = waste sand, a = fulgur taken
vec4 mk(vec2 p){for(int i=0;i<2;i++){vec2 q=p-uFd[i].xy;q-=P*floor(q/P+.5);if(uFd[i].w>.5&&max(abs(q.x),abs(q.y))<510.)return texture2D(uMk,vec2((q.x/1024.+.5+float(i))*.5,q.y/1024.+.5));}return vec4(0.);}
void main(){vec2 p=vW.xz;
#ifdef HOLE
 for(int i=0;i<2;i++)if(uHo2[i].z>.5){vec2 q=p-uHo[i].xy;q-=P*floor(q/P+.5);if(max(abs(q.x),abs(q.y))<uHo2[i].y*1.3){float c=cos(uHo[i].z),s=sin(uHo[i].z);vec2 e=vec2(q.x*c-q.y*s,q.x*s+q.y*c)/uHo2[i].xy;float t=atan(e.y,e.x),k=uHo[i].w;if(length(e)<1.+.05*sin(t*3.+k)+.03*sin(t*7.+k*2.3)+.012*sin(t*13.+k*1.7))discard;}}
#endif
 vec2 uv=(p/${CELL}.+.5)/TN;vec4 t=texture2D(uN,uv);vec2 s=t.xy;float D=length(vW-uCam);if(t.z>.01)s+=texture2D(uHd,(p/4.+.5)/${HD}.).gb*t.z*${HDA}.*(1.-smoothstep(900.,2600.,D));vec3 V=(uCam-vW)/D;
 vec3 dq=dfQ(p);vec2 df=dq.xy;if(abs(df.x)+df.y>.004){float e=max(D>1800.?16.:4.,D*.0016);s+=vec2(dfT(p+vec2(e,0.)).x-dfT(p-vec2(e,0.)).x,dfT(p+vec2(0.,e)).x-dfT(p-vec2(0.,e)).x)/(2.*e);}
 vec3 n0=normalize(vec3(-s.x,1.,-s.y));float sl=length(s),lh=t.w;
 fwP=fwidth(p);lodP=8.+log2(max(.5*(length(dFdx(p))+length(dFdy(p))),1e-4));vec3 q1=nz(p,2048.),q2=nz(p,256.),q3=nz(p,32.),q4=nz(p,4.);
 float rock=smoothstep(.02,.2,t.z)*smoothstep(.6,.85,sl+(q3.r-.5)*.25+(q2.g-.5)*.2);
 vec4 gd=texture2D(uG,p/P+.5/1024.);vec4 km=D<5000.?mk(p):vec4(0.);float sd=shD(uv),lit=1.-smoothstep(.5,4.5,sd);
 vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.))))lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;
 lit*=stormSh(vW)*dzSh(vW,.0025);
 // the moving ridge throws its own shadow: a short walk toward the sun over the disturbed ground
 if(uHw.w>.5&&uSun.y<.75&&lit>.01){vec2 hq=p-uHw.xy;hq-=P*floor(hq/P+.5);if(length(hq)<uHw.z){vec2 sd2=uSun.xz/max(length(uSun.xz),1e-3);float tn=uSun.y/max(length(uSun.xz),1e-3),oc=0.;
  for(int i=0;i<8;i++){float t=10.*pow(1.55,float(i))*(.8+.4*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))));vec2 pp=p+sd2*t;oc=max(oc,(texture2D(uN,(pp/${CELL}.+.5)/TN).w+dfT(pp).x-vW.y-t*tn-.6)/(1.+t*.035));}lit*=1.-smoothstep(0.,1.6,oc);}}
 vec3 col;
 if(lh<0.){ // brine
  float d=-lh,nf=1./(1.+D*.0012);vec2 w=(nz(p+uTime*vec2(1.6,.7),64.).rg+nz(p-uTime*vec2(.6,1.3),16.).gr*.7+nz(p+uTime*.7,4.).rg*.35-1.025)*.16*nf;
  vec3 n=normalize(vec3(w.x,1.,w.y));float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(-V,n);r.y=abs(r.y)+.01;
  vec3 E=(uSunE*lit*max(uSun.y,0.)+amb(vec3(0.,1.,0.))*3.14)/3.14;
  vec3 bed=vec3(.66,.55,.44)*(.8+.4*q3.r)*exp(-d*vec3(.75,.13,.17)*1.5)+vec3(.012,.2,.2)*(1.-exp(-d*.5));
  vec3 hv=normalize(V+uSun);float sp=pow(max(dot(n,hv),0.),mix(900.,160.,smoothstep(0.,4000.,D)));
  col=mix(bed*E,skyL(normalize(r),1.),F)+uSunE*lit*sp*(F*8.+.25);
 }else{
  float dug=clamp(max(km.r,max(km.g,km.b))*1.3,0.,1.),pan=smoothstep(.35,.75,gd.g+(q2.g-.5)*.4+(q3.r-.5)*.2)*(1.-smoothstep(.1,.24,sl))*(1.-rock)*(1.-dug);
  float slip=smoothstep(.42,.56,sl)*(1.-rock),open=(1.-dug)*(1.-.8*pan)*(1.-smoothstep(.34,.5,sl))*(1.-rock)*(1.-.85*smoothstep(10.,1.,lh));vec2 rs=vec2(0.);
  // four sizes of ripple, as on real dunes: 48 m, 12 m, 3 m and 0.35 m. Each size bends and dies out in its own places
  vec3 w1=nz(p,512.),w2=nz(p,128.),a0=sm(p,2048.),a1=sm(p,512.),a2=sm(p,128.);
  float cr1=rip(p,vec2(628.,266.),(a1.r-.5)*1.2+(a0.g-.5)*3.5,.085*open*smoothstep(.36,.6,q1.b*.4+w1.g*.6),rs);
  float cr2=rip(p,vec2(2460.,1180.),(a2.r-.5)*1.1+(a1.g-.5)*3.,.08*open*smoothstep(.34,.6,w1.r),rs);
  float cr3=0.,cr4=0.;
  if(D<1500.)cr3=rip(p,vec2(10260.,3760.),(sm(p,32.).r-.5)*1.5+(a2.g-.5)*4.,.13*open*smoothstep(.3,.58,w2.g),rs);
  if(D<260.)cr4=rip(p,vec2(86200.,36500.),(sm(p,8.).r-.5)*2.+(sm(p,32.).g-.5)*5.,.2*open,rs);
  // avalanche tongues down the steep faces
  float tg=0.;
  if(slip>.01){float ac=dot(p,vec2(-WD.y,WD.x)),dn=dot(p,WD);tg=textureLod(uNoise,vec2(ac/40.,dn/330.),max(lodP-6.5,0.)).r+textureLod(uNoise,vec2(ac/11.,dn/140.),max(lodP-5.,0.)).g*.5-.75;
   rs+=vec2(-WD.y,WD.x)*tg*.5*slip*(1.-smoothstep(300.,1600.,D));}
  if(dug>.01&&D<1400.){float e=.5+D*.0008;vec4 a=mk(p+vec2(e,0.)),b=mk(p-vec2(e,0.)),c=mk(p+vec2(0.,e)),d=mk(p-vec2(0.,e));vec4 w=vec4(-.55,-.25,.5,0.);rs+=vec2(dot(a-b,w),dot(c-d,w))/(2.*e)*(1.-smoothstep(500.,1400.,D));
   if(D<400.)rs+=(vec2(nl(p,5.).r,nl(p.yx,5.3).g)-.5)*(km.g+km.b)*.9*(1.-smoothstep(150.,400.,D));}
  if(pan>.01&&D<300.)rs+=(vec2(nl(p,2.6).r,nl(p.yx,2.9).g)-.5)*pan*.55*(1.-smoothstep(80.,300.,D));
  vec3 n=normalize(vec3(-s.x-rs.x,1.,-s.y-rs.y));
  vec3 sand=mix(vec3(.475,.300,.172),vec3(.495,.285,.165),smoothstep(.4,.65,q1.r));sand=mix(sand,vec3(.56,.395,.255),smoothstep(.42,.72,q1.g)*.7);{vec3 q0=texture2D(uNoise,p/P+.31).rgb;sand=mix(sand,vec3(.60,.475,.335),smoothstep(.48,.72,q0.r)*.75);sand=mix(sand,vec3(.47,.25,.125),smoothstep(.52,.74,q0.g)*.6);}
  sand*=.93+.10*q2.r+.06*q3.g;sand*=1.+(cr1*.025+cr2*.03+cr3*.06+cr4*.10);
  sand=mix(sand,sand*vec3(1.07,1.05,1.02)*(1.+tg*.22),slip);
  // single grains
  if(D<220.)sand*=1.+(textureLod(uNoise,p*1.7,max(lodP+.77,0.)).a-.5)*.5*(1.-smoothstep(5.,45.,D))+(textureLod(uNoise,p*.37,max(lodP-1.43,0.)).a-.5)*.16*(1.-smoothstep(20.,220.,D));
  float hi=smoothstep(90.,300.,vW.y);sand=mix(sand,vec3(.60,.42,.27),hi*.4);
  float iron=smoothstep(.52,.74,texture2D(uNoise,vec2(dot(p,WD)/3100.,dot(p,vec2(-WD.y,WD.x))/520.)).r)*(1.-smoothstep(.1,.34,sl));sand=mix(sand,vec3(.36,.215,.14),iron*.2);
  { // hard ground: gravel, small stones and wind streaks between the dunes
   vec3 gr=mix(vec3(.36,.285,.215),vec3(.235,.20,.175),smoothstep(.35,.65,q1.b*.5+q2.r*.5));gr=mix(gr,vec3(.12,.105,.10),gd.b*.6*smoothstep(.4,.6,q2.g));
   gr=mix(gr,sand,smoothstep(.45,.62,texture2D(uNoise,vec2(dot(p,WD)/900.,dot(p,vec2(-WD.y,WD.x))/70.)).r)*.75);
   if(D<160.){float s1=textureLod(uNoise,p*.9,max(lodP-.15,0.)).a,s2=textureLod(uNoise,p*.21,max(lodP-2.25,0.)).a;gr*=1.+((s1-.5)*.7+(s2-.5)*.5)*(1.-smoothstep(30.,160.,D));}
   sand=mix(sand,gr,pan);}
  // the capital: bedrock of the basin, paved roads, and sand blown over both
  vec2 cq=p-uCity.xy;float cd=length(cq),lamp=0.;if(cd<5200.){
   float br=smoothstep(3900.,2700.,cd+(q1.r-.5)*1500.+(q2.g-.5)*500.)*(1.-rock);
   if(br>.01){float ck=abs(textureLod(uNoise,p/61.,max(lodP-5.9,0.)).b-.5),ck2=abs(textureLod(uNoise,p/19.,max(lodP-4.2,0.)).b-.5),be=texture2D(uNoise,vec2(dot(p,vec2(.8,.6))/900.,dot(p,vec2(-.6,.8))/150.)).r;
    vec3 bk=mix(vec3(.235,.18,.135),vec3(.37,.295,.215),smoothstep(.35,.65,be));bk=mix(bk,vec3(.19,.155,.13),smoothstep(.56,.7,q2.b)*.6);
    bk*=1.-.45*(1.-smoothstep(.0,.02,ck))*(1.-smoothstep(300.,1500.,D))-.3*(1.-smoothstep(.0,.02,ck2))*(1.-smoothstep(60.,400.,D));bk*=.8+.4*q3.g;
    float dr=smoothstep(.44,.6,texture2D(uNoise,vec2(dot(p,WD)/700.,dot(p,vec2(-WD.y,WD.x))/110.)).r*.7+q2.r*.3);sand=mix(sand,mix(bk,sand,dr*.75),br);}
   vec2 cu=cq/6144.+.5;if(all(greaterThan(cu,vec2(0.)))&&all(lessThan(cu,vec2(1.)))){vec4 cm=texture2D(uCm,cu);float ao=max(textureLod(uCm,cu,2.).a,textureLod(uCm,cu,3.5).a*.9);
    float dr=smoothstep(.45,.62,texture2D(uNoise,vec2(dot(p,WD)/240.,dot(p,vec2(-WD.y,WD.x))/37.)).r*.65+q3.r*.35);
    vec3 dirt=vec3(.255,.185,.127)*(.72+.35*q3.r+.25*q2.g);sand=mix(sand,mix(dirt,sand,dr*.3),cm.g*.9);
    float rd=smoothstep(.35,.65,cm.r+(q4.r-.5)*.25);vec2 sl2=abs(fract(cq/vec2(9.,9.))-.5);float jt=smoothstep(.485,.497,max(sl2.x,sl2.y))*(1.-smoothstep(90.,420.,D));
    vec3 pv=vec3(.185,.155,.13)*(.78+.3*q3.g+.16*q4.r)*(1.-.35*jt);pv*=1.-.16*smoothstep(.4,.6,texture2D(uNoise,p/vec2(310.,310.)).g);sand=mix(sand,mix(pv,sand,dr*.36),rd);
    n=normalize(mix(n,n0,max(cm.g,rd)*.85));lamp=cm.b*uNight;sand*=1.-.55*ao*(1.-rd*.4);}}
  { // fulgur: brown glass grains, thickest where the wind has cut the sand away
   float o=gd.r*(1.-km.a)*(1.-rock);o*=smoothstep(.12,.7,o+(q2.b-.5)*.7+(q3.g-.5)*.5+(texture2D(uNoise,vec2(dot(p,WD)/210.,dot(p,vec2(-WD.y,WD.x))/28.)).r-.5)*.7);o=clamp(o*1.25,0.,1.);
   sand=mix(sand,mix(vec3(.34,.165,.085),vec3(.225,.115,.072),q3.b),o*.72);
   if(D<160.)sand+=vec3(.5,.22,.09)*step(.965,textureLod(uNoise,p*1.3,0.).a)*o*(1.-smoothstep(20.,160.,D))*lit;}
  sand=mix(sand,sand*vec3(.70,.68,.67),km.g*.75);sand=mix(sand,vec3(.55,.43,.32)*(.86+.28*q3.r),clamp(km.b,0.,1.)*.8);sand*=1.-km.r*.22;
  if(df.y>.01){ // fresh sand: darker, broken into lumps, and it runs down the slopes
   float ch=clamp(df.y*(1.3+smoothstep(1200.,3000.,D)*.9),0.,1.)*(1.-rock);float mv=smoothstep(.05,.9,dq.z);vec2 fd=s/max(sl,.05)*min(sl*2.2,1.)*(9.+D*.004)*(.12+.88*mv);float f1=fract(uTime*.42),f2=fract(f1+.5),mxx=abs(f1*2.-1.),sz=D<900.?14.:60.;
   float fl=mix(nl(p+fd*f1,sz).r,nl(p+fd*f2,sz).r,mxx),fg=mix(nl(p+fd*f1,sz*.27).g,nl(p+fd*f2,sz*.27).g,mxx);
   sand=mix(sand,vec3(.375,.225,.125)*(.45+.75*fl+.4*fg),ch*.7);sand*=1.-.35*ch*smoothstep(.52,.36,fl)*(1.-smoothstep(1500.,5000.,D));
   n=normalize(n+vec3(fl-.5,0.,fg-.5)*ch*.55*(1.-smoothstep(400.,2500.,D)));}
  float cr=smoothstep(10.,1.,lh+(q2.r-.5)*8.)*(1.-rock);sand=mix(sand,vec3(.70,.65,.57)*(.82+.3*q3.b),cr);
  if(rock>.01){float b;vec3 rc=rockA(vW,n0,b);{float mt=max(smoothstep(330.,760.,vW.y),smoothstep(9500.,7500.,length(p-uCity.xy)));float lm=dot(rc,vec3(.35,.45,.2));vec3 dk=mix(vec3(.125,.10,.088),vec3(.36,.275,.21),smoothstep(.06,.36,lm*.75+q2.r*.12))*(.72+.5*q3.g);dk=mix(dk,vec3(.09,.08,.076),smoothstep(.55,.72,q1.g)*.45);dk*=.72+.62*smoothstep(.3,.7,texture2D(uNoise,vec2(dot(p,vec2(.7,.7))/170.,vW.y/1900.)).r);rc=mix(rc,dk,mt*.94);}rc=mix(rc,vec3(.075,.068,.07)*(.6+.8*q3.r),gd.b*.85);rc=mix(rc,sand,smoothstep(.62,.42,sl)*.8*smoothstep(.3,.6,q2.r*.5+q3.g*.5));n=normalize(mix(n,bump(n0,vW,b,2.4/(1.+D*.0006)),rock));sand=mix(sand,rc,rock);}
  float along=dot(p,WD),acr=dot(p,vec2(-WD.y,WD.x));float st=texture2D(uNoise,vec2((along-uTime*17.)/420.,acr/46.)).r*texture2D(uNoise,vec2((along-uTime*11.)/150.,acr/19.)).g;
  st=smoothstep(.23,.42,st)*(1.-rock)*(1.-smoothstep(60.,700.,D))*(1.-cr)*smoothstep(.02,.3,dot(n0,uSun))*lit;
  float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),0.);nl=mix(nl,sqrt(nl)*max(dot(n0,uSun)*2.,0.)*.5,.18*(1.-rock));
  float gl=pow(max(dot(normalize(reflect(-uSun,n)),V),0.),6.);
  vec3 E=uSunE*lit*nl+amb(n)*3.14*(1.-.35*rock*(1.-q3.r));
  col=sand*E/3.14+uSunE*lit*gl*.012*(1.-rock)*nl;
  float spk=step(.985,texture2D(uNoise,p*1.7).a)*step(.9,fract(texture2D(uNoise,p*.61).a+dot(V,vec3(7.,11.,5.))));col+=uSunE*lit*spk*nl*.35*(1.-rock)*(1.-smoothstep(8.,55.,D));
  col=mix(col,vec3(.74,.50,.32)*(uSunE*lit*(.25+.5*max(uSun.y,0.))+amb(vec3(0.,1.,0.))*3.14)/3.14,st*(.12+.4*uGust));
  col+=sand*vec3(1.,.66,.36)*lamp*.55;
  for(int i=0;i<2;i++){vec2 q=p-uGlow[i].xy;q-=P*floor(q/P+.5);float g=uGlow[i].w;if(g>0.)col+=sand*vec3(1.,.74,.48)*g*.55*exp(-dot(q,q)/3000.);}
 }
 if(uWm>.5){vec3 g=vec3(.42)*(uSunE*lit*max(dot(n0,uSun),0.)/3.14+amb(n0));if(uWm>1.5)g=mix(g,df.x>0.?vec3(.8,.35,.1):vec3(.1,.3,.8),clamp(abs(df.x)/9.,0.,.85));if(uWm>2.5)g=mix(g,vec3(.1,.7,.2),.6*step(.05,df.y));col=g;}
 gl_FragColor=vec4(fogIt(col,vW),1.);if(uWm>3.5)gl_FragColor=vec4(floor(vW.y/256.)/255.,floor(mod(vW.y,256.))/255.,fract(vW.y),1.); // 4 = plain height, for the check of the collisions
}`;
export const rings = [];
/* A second version of the ground that can have holes. It is slower, so it is used only while a hole is open */
let cut = false;
export function cutGround(on) {
  if (on == cut) return;
  cut = on;
  rings.forEach((b) => (b.material = on ? b.cut : b.whole));
}
export function buildTerrain() {
  const g0 = ringGeo(false),
    g1 = ringGeo(true);
  for (let l = 0; l < 8; l++) {
    const m = new THREE.ShaderMaterial({
        vertexShader: terrV,
        fragmentShader: terrF,
        uniforms: { ...U, uLev: { value: V3() } },
      }),
      b = new THREE.Mesh(l ? g1 : g0, m);
    b.frustumCulled = false;
    b.step = 4 * 2 ** l;
    b.whole = m;
    b.cut = new THREE.ShaderMaterial({
      vertexShader: terrV,
      fragmentShader: terrF,
      uniforms: m.uniforms,
      defines: { HOLE: 1 },
    });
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
      d[k + 3] = h(clamp(H[j * N + i], -30, 4000));
    }
  U.uN.value = tex(d, N, THREE.RGBAFormat, HF, 1);
  U.uHd.value = tex(Uint16Array.from(RD, h), HD, THREE.RGBAFormat, HF, 1);
  U.uG.value = tex(GD, TG, THREE.RGBAFormat, THREE.UnsignedByteType, 1);
}
