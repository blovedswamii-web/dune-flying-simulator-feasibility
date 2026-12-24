s=open('index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r("uMaskL:{value:0}};","uMaskL:{value:0},uSt:{value:new THREE.Vector4(0,0,2600,0)},uFl:{value:new THREE.Vector4(0,0,0,0)}};")
r("uniform float uTime,uHaze;\nconst","uniform float uTime,uHaze;uniform vec4 uSt,uFl;\nconst")
# shader: base haze split out, then the storm in front of it
r("vec3 fogIt(vec3 c,vec3 w){vec3 r=w-uCam;float D=length(r);r/=D;float k=(w.y-uCam.y)/420.;","""// Storm: uSt = centre x, centre z, radius, strength. uFl = lightning position and brightness.
const float SH=1150.;
float stormD(vec3 p){vec2 q=p.xz-uSt.xy;float e=uSt.z-length(q);vec2 m=p.xz-WD*uTime*24.;
 float a=textureLod(uNoise,(m+p.y*vec2(.55,.8))/2048.,1.).r,b=textureLod(uNoise,vec2(m.x-m.y+uTime*9.,p.y*1.3-uTime*14.)/760.,1.).g,c=textureLod(uNoise,(m.yx+p.y*vec2(-.9,.6)+uTime*12.)/300.,1.).r;
 float n=a*.9+b*.7+c*.35-.98;float top=SH*uSt.w*(.82+n*.75);
 return smoothstep(-60.,170.,e+n*620.-p.y*.16)*smoothstep(top,top*.72,p.y)*uSt.w;}
vec4 stormM(vec3 rd,float D,out float t0){t0=0.;if(uSt.w<.01)return vec4(0.);vec2 o=uCam.xz-uSt.xy;float R=uSt.z+420.,T=SH*uSt.w*1.3,a=max(dot(rd.xz,rd.xz),1e-6),b=dot(o,rd.xz),h=b*b-a*(dot(o,o)-R*R);
 if(h<0.)return vec4(0.);h=sqrt(h);t0=max((-b-h)/a,0.);float t1=min((-b+h)/a,D);
 if(rd.y>1e-4)t1=min(t1,(T-uCam.y)/rd.y);else if(uCam.y>T)t0=max(t0,(T-uCam.y)/min(rd.y,-1e-4));
 if(t1<=t0)return vec4(0.);float L=min(t1-t0,2600.),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),pt=0.,Tr=1.;vec3 C=vec3(0.);
 vec3 A=skyL(vec3(0.,1.,0.),5.)*.9+uGround*.5;
 for(int i=0;i<16;i++){float x=(float(i)+j)/15.5;x=min(x,1.);float t=L*x*mix(x,1.,.35),ds=t-pt;pt=t;vec3 p=uCam+rd*(t0+t);float d=stormD(p);if(d<.004)continue;
  float s=stormD(p+uSun*150.),lt=exp(-s*1.9)*.8+.2*smoothstep(0.,SH,p.y),al=1.-exp(-d*ds*.0078);
  vec3 l=uSunE*(.02+.2*lt)+A*(.35+.65*clamp(p.y/SH+.25,0.,1.));vec3 fv=p-uFl.xyz;l+=vec3(.75,.85,1.)*uFl.w*exp(-dot(fv,fv)/360000.);
  C+=Tr*al*l*vec3(.70,.43,.255);Tr*=1.-al;if(Tr<.01)break;}
 return vec4(C,1.-Tr);}
float stormSh(vec3 w){return 1.-.93*uSt.w*smoothstep(-350.,350.,uSt.z-length(w.xz+uSun.xz/max(uSun.y,.25)*350.-uSt.xy));}
vec3 hazeIt(vec3 c,vec3 w){vec3 r=w-uCam;float D=length(r);r/=D;float k=(w.y-uCam.y)/420.;""")
r("return c*T+hz*(1.-T);}","""return c*T+hz*(1.-T);}
vec3 stormOn(vec3 c,vec3 rd,float D){float t;vec4 s=stormM(rd,D,t);if(s.a<.002)return c;return c*(1.-s.a)+hazeIt(s.rgb/s.a,uCam+rd*(t+1.))*s.a;}
vec3 fogIt(vec3 c,vec3 w){vec3 r=w-uCam;float D=length(r);return stormOn(hazeIt(c,w),r/D,D);}""")
r("lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;","lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;\n lit*=stormSh(vW);")
r("float lit=ROCKY==1?1.:1.-smoothstep(0.,4.,g-max(vW.y-lh,0.));","float lit=ROCKY==1?1.:1.-smoothstep(0.,4.,g-max(vW.y-lh,0.));lit*=stormSh(vW);")
r("gl_FragColor=vec4(c,1.);}`});\nconst skyMesh","gl_FragColor=vec4(stormOn(c,d,1e5),1.);}`});\nconst skyMesh")
# simulation
r("/* ---------- Input ---------- */","""/* ---------- Sandstorm: a wall of dust that travels with the wind ---------- */
const ST={x:0,z:0,r:2600,i:0,on:false,left:25,near:0,fl:0,flT:6,warn:false};
function callStorm(gap=1300){ // the front starts upwind of the craft
  const a=ST.first?0:(rnd()-.5)*.9;ST.first=false;const c=cos(a),s=sin(a),dx=WIND.x*c-WIND.z*s,dz=WIND.x*s+WIND.z*c;ST.r=2100+rnd()*900;ST.x=S.p.x-dx*(ST.r+gap);ST.z=S.p.z-dz*(ST.r+gap);ST.on=true;ST.left=300;ST.warn=false}
const toggleStorm=()=>{if(ST.on){ST.on=false;ST.left=150;say('The storm is fading')}else{callStorm();say('Sandstorm rising upwind')}};
const stormEdge=()=>hypot(wrap(S.p.x-ST.x),wrap(S.p.z-ST.z))-ST.r;
function stormTick(dt){
  if(playing){ST.left-=dt;if(ST.left<0){if(ST.on){ST.on=false;ST.left=100+rnd()*120}else{callStorm(2200);say('Sandstorm on the horizon')}}ST.x+=WIND.x*19*dt;ST.z+=WIND.z*19*dt}
  ST.i+=clamp((ST.on?1:0)-ST.i,-dt/14,dt/9);const e=stormEdge(),y=S.p.y/1150;ST.near=ST.i*ss(260,-260,e)*(1-ss(.72,1.05,y/max(ST.i,.05)));
  if(playing&&ST.on&&!ST.warn&&ST.near>.3){ST.warn=true;say('You are in the storm. Climb, turn away, or hold on')}
  ST.flT-=dt;if(ST.flT<0&&ST.i>.6){ST.flT=5+rnd()*9;const a=rnd()*6.3,d=max(0,e)+300+rnd()*700,b=Math.atan2(wrap(ST.z-S.p.z),wrap(ST.x-S.p.x))+(rnd()-.5)*1.1;U.uFl.value.set(S.p.x+cos(b)*d,300+rnd()*400,S.p.z+sin(b)*d,0);ST.fl=1;if(playing)thunder(d)}
  ST.fl*=exp(-dt*3.2);U.uFl.value.w=ST.fl*(calm?1.5:9);
  U.uSt.value.set(cam.position.x+wrap(ST.x-cam.position.x),cam.position.z+wrap(ST.z-cam.position.z),ST.r,ST.i<.01?0:ST.i);
  scene.environmentIntensity=1-.5*ST.near}
function thunder(d){if(!au||!$('snd').checked)return;const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime+d/340;s.buffer=au.noise;s.loop=true;b.type='lowpass';b.frequency.setValueAtTime(260,t);b.frequency.exponentialRampToValueAtTime(50,t+3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(clamp(900/d,.25,1.3),t+.09);g.gain.exponentialRampToValueAtTime(.001,t+3.6);s.connect(b).connect(g).connect(au.out);s.start(t);s.stop(t+3.8)}

/* ---------- Input ---------- */""")
r("const T=U.uTime.value,tb=(.5+1.2*lo)*(calm?.3:1);","const T=U.uTime.value,sn=ST.near,tb=(.5+1.2*lo+sn*3.2)*(calm?.3:1);wind.multiplyScalar(1+sn*(1.5+.5*sin(T*.9)));wind.y+=7*ST.i*exp(-(((stormEdge()-120)/260)**2))*(S.p.y<1150?1:0);")
r("const pw=clamp(S.pow+I.boost*.4,0,1.25);","const pw=clamp(S.pow+I.boost*.4,0,1.25)*(1-.14*sn);")
r("sunL.intensity=sunL.base*ss(-3,2,lit)","sunL.intensity=sunL.base*ss(-3,2,lit)*(1-.9*ST.near)")
r("sMat.opacity=.13*ss(35,110,V)*(playing?1:0)","sMat.opacity=max(.13*ss(35,110,V),.3*ST.near)*(playing?1:0)")
r("+S.stall*.12+","+S.stall*.12+ST.near*.07+")
r("pose(dt);camera(dt);mix()}","pose(dt);camera(dt);stormTick(dt);mix()}")
# sound
r("au={out,","au={out,noise:n,roar:nz('lowpass',420,.6),hiss:nz('highpass',2600,.4),")
r("s(au.wind.b.frequency,250+V*9);","s(au.wind.b.frequency,250+V*9);const q=max(ST.near,ST.i*.35*ss(1500,0,stormEdge()));s(au.roar.g.gain,q*(.75+.25*sin(U.uTime.value*1.3)));s(au.hiss.g.gain,ST.near*.11);")
# HUD, controls
r("ty=innerWidth<600?130:26","ty=innerWidth<1040?(innerWidth<600?130:78):26")
r("  if(S.ias>12&&view<2)","""  if(ST.i>.15){const e=stormEdge(),b=Math.atan2(wrap(ST.x-S.p.x),-wrap(ST.z-S.p.z))*180/PI,o=((b-hd)%360+540)%360-180;if(e<7000){const x=cx+clamp(o,-45,45)*tw/90;g.fillStyle='#ffc58f';if(ST.near<.3){g.beginPath();g.arc(x,ty+34,5,0,7);g.fill()}g.fillText(ST.near>.3?'In the storm':'Storm '+(max(e,0)/1000).toFixed(1)+' km',ST.near>.3?cx:x,ty+54);g.fillStyle='#fff6ea'}}
  if(S.ias>12&&view<2)""")
r("if(e.code=='KeyT')nextTime()","if(e.code=='KeyT')nextTime();if(e.code=='KeyB')toggleStorm()")
r('<button id="bmenu">','<button id="bstorm">Storm</button><button id="bmenu">')
r("$('btime').onclick=nextTime;","$('btime').onclick=nextTime;$('bstorm').onclick=toggleStorm;")
r("<dt>Mouse</dt>","<dt>B</dt><dd>Call or clear a sandstorm</dd>\n<dt>Mouse</dt>")
r("eight weather masts, or just fly.</p>","eight weather masts, or just fly. Watch for sandstorms: they come with the wind.</p>")
r("four times of day and eight weather masts to find.","four times of day, moving sandstorms with lightning, and eight weather masts to find.")
# saved state (older saves have no storm)
r("s.f.forEach((f,i)=>masts[i]&&(masts[i].found=f))}","s.f.forEach((f,i)=>masts[i]&&(masts[i].found=f));if(s.st)Object.assign(ST,s.st)}")
r("f:masts.map(m=>m.found)}}","f:masts.map(m=>m.found),st:{x:ST.x,z:ST.z,r:ST.r,i:ST.i,on:ST.on,left:ST.left}}}")
r("window.SW={S,","window.SW={ST,callStorm,toggleStorm,stormEdge,S,")
open('index.html','w').write(s)
