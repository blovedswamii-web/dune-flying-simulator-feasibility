s=open('index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r("// Cockpit\nconst dashC","""/* ---------- The Sirocco: wide flat hull, two sail wings that beat like a hawkmoth's ---------- */
const body2=new THREE.Group();craft.add(body2);
const canv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const hull2T=canv(2048,1024,g=>{g.fillStyle='#1b2f55';g.fillRect(0,0,2048,1024);g.fillStyle='#b9683a';g.fillRect(0,0,120,1024);g.fillRect(1480,0,46,1024);g.fillRect(1550,0,14,1024);g.fillStyle='#12203c';g.fillRect(1760,0,288,1024);
  for(const y of[0,512]){g.fillStyle='#b9683a';g.fillRect(120,y-13,1640,26)}g.fillRect(120,1011,1640,13);
  for(let i=0;i<2400;i++){g.fillStyle=`rgba(${rnd()<.55?'214,160,110':'8,14,30'},${rnd()*.07})`;g.fillRect(rnd()*2048,rnd()*1024,rnd()*170,1+rnd()*4)}
  g.strokeStyle='#070d1c';g.lineWidth=2.5;for(const x of[120,300,480,690,900,1120,1300,1480,1760]){g.beginPath();g.moveTo(x,0);g.lineTo(x,1024);g.stroke();g.fillStyle='#8fa3c455';for(let y=8;y<1024;y+=18)g.fillRect(x+7,y,2.5,2.5)}
  for(const y of[70,170,256,342,442,582,690,768,846,950]){g.beginPath();g.moveTo(120,y);g.lineTo(1760,y);g.stroke()}
  g.fillStyle='#e6c3a0';g.font='600 74px "Saira Condensed",sans-serif';g.textAlign='center';g.fillText('S-12',1390,240);g.fillText('S-12',1390,330)});
const wingT=canv(1024,512,g=>{const q=g.createLinearGradient(0,0,1024,0);q.addColorStop(0,'#7d3f22');q.addColorStop(.35,'#bd6b3b');q.addColorStop(1,'#d99461');g.fillStyle=q;g.fillRect(0,0,1024,512);
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?'60,24,10':'255,214,170'},${rnd()*.09})`;g.fillRect(rnd()*1024,rnd()*512,1+rnd()*3,rnd()*160)}
  g.strokeStyle='#17284a';for(let k=1;k<10;k++){g.lineWidth=9-k*.5;g.beginPath();g.moveTo(k*72-30,46);g.quadraticCurveTo(k*88,230,k*104+6,512);g.stroke()}
  g.lineWidth=2.5;g.strokeStyle='#5a2c16aa';for(const y of[150,250,350,430]){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y+18);g.stroke()}
  g.fillStyle='#17284a';g.fillRect(0,488,1024,24);g.fillStyle='#1a2b4e';g.fillRect(0,0,1024,44)});
const mHull2=mat(0xffffff,.36,.45,{map:hull2T}),mCop=mat(0xb9683a,.32,.85),mBlue=mat(0x14233f,.42,.6);
add(body2,loft([[-6.4,.3,.05,-.04,2],[-5.7,1.0,.26,0,2.2],[-4.3,1.7,.52,.06,2.3],[-2.3,2.1,.68,.09,2.4],[0,2.05,.74,.12,2.4],[2,1.5,.58,.16,2.3],[4,.8,.32,.2,2],[5.3,.34,.14,.24,2]],44),mHull2);
const glass2=add(body2,loft([[-5.3,.1,.05,.3,2],[-4.5,.74,.44,.42,2.1],[-3.3,1.04,.86,.56,2.2],[-2,1.04,.92,.6,2.2],[-.8,.74,.6,.68,2],[.3,.25,.2,.8,2]],34),mGlass);glass2.castShadow=false;glass2.renderOrder=20;
for(const[z,w,h,y]of[[-1.95,1.05,.93,.6],[-.8,.76,.62,.68]])add(body2,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(new THREE.EllipseCurve(0,0,w,h,0,PI).getPoints(24).map(q=>V3(q.x,q.y+y,z))),24,.04,6),mCop);
const fins=[-1,1].map(q=>{
  add(body2,new THREE.SphereGeometry(.62,28,18),mCop,q*1.72,.5,-.5).scale.set(1,.72,1.5);add(body2,new THREE.TorusGeometry(.44,.07,10,28),mSteel,q*2.12,.52,-.5,0,PI/2);
  add(body2,new THREE.BoxGeometry(.75,.2,.5),mDark,q*.95,.12,3.7);add(body2,new THREE.PlaneGeometry(.6,.09),mHot,q*.95,.12,3.96);
  add(body2,loft([[-3.9,.05,.03,0,2],[-3.2,.3,.13,0,2.6],[-1.6,.3,.15,0,2.6],[-1,.08,.05,0,2]],16),mDark,q*1.62,-.2,-.6);
  const g=new THREE.Group();g.position.set(q*.62,.38,4);g.rotation.z=-q*.62;body2.add(g);
  const sh=new THREE.Shape();sh.moveTo(0,-.7);sh.quadraticCurveTo(1.2,-.2,2.1,1.15);sh.quadraticCurveTo(1.5,1.25,.9,.95);sh.quadraticCurveTo(.4,.85,0,.8);
  const f=new THREE.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.02,bevelSegments:2,curveSegments:14});f.rotateX(PI/2);f.rotateZ(PI/2);add(g,f,mCop);g.q=q;return g});
/* One sail: every point is placed from the stroke cycle, so the tip lags, the sail twists and it flips at each stroke end. */
const GH=7,NS=20,NC=7,HS=12,HC=5,NR=6,CT=(NS+1)*(NC+1)+(HS+1)*(HC+1)+(NS+1)*(NR+1);
function sailGeo(){const g=new THREE.BufferGeometry(),uv=[],ix=[];let o=0;const grid=(a,b,f)=>{for(let i=0;i<=a;i++)for(let j=0;j<=b;j++)uv.push(i/a,f(j/b));for(let i=0;i<a;i++)for(let j=0;j<b;j++){const p=o+i*(b+1)+j,q=p+b+1;ix.push(p,q,p+1,p+1,q,q+1)}o+=(a+1)*(b+1)};
  grid(NS,NC,c=>.9*(1-c));grid(HS,HC,c=>.9*(1-c));grid(NS,NR,()=>.97);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(CT*3),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
function sail(g,side,ph,A,hov,mean,fold,load){ // A stroke half-angle, hov 1 = level hovering stroke, 0 = up-and-down cruise stroke
  const P0=g.attributes.position.array,tl=hov*1.12,az=cos(tl),ay=sin(tl);let n=0;
  const place=(R0,x,ph1,th,c,ch,zl,sw,rx,ry)=>{ // chord point -> twist -> fold -> stroke rotation
    const cb=ch*.34*c*(1-c)*(hov*cos(ph1)+(1-hov)*(.55+load)),y0=-sin(th)*c*ch+cos(th)*cb+(ry||0),z0=zl+cos(th)*c*ch+sin(th)*cb+(rx||0),cs=cos(sw),sn=sin(sw),X=x*cs-z0*sn*.35,Z=z0*(cs+(1-cs)*.35)+x*sn;
    const f=A*sin(ph1)+mean+(1-hov)*(.10+load*.5*(x/R0)),co=cos(f),si=sin(f),d=(y0*ay+Z*az)*(1-co);
    P0[n++]=side*(X*co+(ay*Z-az*y0)*si);P0[n++]=y0*co+az*X*si+ay*d;P0[n++]=Z*co-ay*X*si+az*d};
  const twist=(q,k)=>lerp(.07+.05*k-load*.12+min(A,1)*.62*(.3+k)*cos(q+.25),PI/2-.9*Math.tanh(2.4*cos(q+.38)),hov*(.55+.45*k))*(1-fold)+.05*fold;
  const LE=t=>-1.25*sin(t*PI*.8)+2.5*t*t*t,CH=t=>3.3*sqrt(max(0,1-t**2.8))*(.62+.5*sin(PI*min(1,t*.9+.12)))*(1-.05*abs(sin(t*PI*5)))*(1-.45*fold);
  for(let i=0;i<=NS;i++){const t=i/NS,q=ph-t*.6*(A>.02?1:0),th=twist(q,t),ch=CH(t);for(let j=0;j<=NC;j++)place(10.4,t*10.4,q,th,j/NC,ch,LE(t),fold*1.22)}
  for(let i=0;i<=HS;i++){const t=i/HS,q=ph-.35-t*.55*(A>.02?1:0),th=twist(q,t*.8),ch=2.5*sqrt(max(0,1-t**2.4))*(.75+.35*sin(PI*t))*(1-.4*fold);for(let j=0;j<=HC;j++)place(6,t*5.9,q,th,j/HC,ch,1.55+t*2.1,fold*1.0)}
  for(let i=0;i<=NS;i++){const t=i/NS,q=ph-t*.6*(A>.02?1:0),w=.17*(1-.86*t);for(let j=0;j<=NR;j++){const a=j/NR*2*PI;place(10.4,t*10.4,q,0,0,1,LE(t),fold*1.22,cos(a)*w*1.3,sin(a)*w)}}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals()}
const sails=[-1,1].map(side=>[...Array(GH)].map((_,i)=>{const m=add(body2,sailGeo(),new THREE.MeshStandardMaterial({map:wingT,roughness:.38,metalness:.55,side:THREE.DoubleSide}),side*1.75,.52,-.5);m.frustumCulled=false;m.renderOrder=5+i;m.castShadow=i%3==0;return m}));
const legs2=[[-1.3,1],[1.3,1],[0,-3.5]].map(([x,z])=>{const g=new THREE.Group();g.position.set(x,-.45,z);body2.add(g);tube(g,V3(),V3(x*.45,-1.05,.45),.085,mCop);tube(g,V3(x*.45,-1.05,.45),V3(x*.5,-2,0),.065,mSteel);add(g,new THREE.CylinderGeometry(.34,.42,.09,20),mDark,x*.5,-2.02,0);return g});

/* ---------- Aircraft data ---------- */
const KIND={
  sirocco:{name:'Sirocco',mass:2600,area:46,low:42000,fast:26500,f0:4.6,f1:8.4,rate:1.35,body:body2,glass:glass2,moth:true},
  egret:{name:'Egret',mass:3200,area:60,low:42500,fast:25000,f0:1.1,f1:3.1,rate:1,body,glass,moth:false}};
let kind='sirocco',Q=KIND.sirocco;
function setKind(k){if(!KIND[k])return;kind=k;Q=KIND[k];body.visible=k=='egret';body2.visible=!body.visible;Q.body.add(cock);strut.forEach(m=>m.visible=!Q.moth);sideP.forEach(m=>m.visible=Q.moth);$('air').value=k}
// Cockpit
const dashC""")
r("for(const x of[-1,1])tube(cock,V3(x*.47,1.0,-4.4),V3(x*.52,1.44,-2.5),.024,mDark);","""const strut=[-1,1].map(x=>tube(cock,V3(x*.47,1.0,-4.4),V3(x*.52,1.44,-2.5),.024,mDark));
const sideC=[0,1].map(()=>{const c=document.createElement('canvas');c.width=c.height=320;return c}),sideT=sideC.map(c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}),
 sideP=[-1,1].map((x,i)=>{const g=new THREE.Group();g.position.set(x*.74,.97,-3.33);g.rotation.set(-.3,-x*.5,0,'YXZ');cock.add(g);add(g,new THREE.PlaneGeometry(.27,.27),new THREE.MeshBasicMaterial({map:sideT[i],color:0xbbbbbb}),0,0,.035).castShadow=false;add(g,new THREE.BoxGeometry(.33,.33,.05),mPad);return g});""")
r("scene.environment=env.texture;o?.dispose();","scene.environment=env.texture;o?.dispose();")
# ---- flight
r("const MASS=3200,G=9.81,AREA=60;","const G=9.81;S.tuck=0;S.ctl=V3();S.hz=0;S.hov=0;")
r("fast=ss(14,42,V);S.alpha=al;S.ias=V;","fast=ss(14,42,Q.moth?-vb.z:V),MASS=Q.mass;S.alpha=al;S.ias=V;S.fast=fast;\n  S.tuck=lerp(S.tuck,I.fold&&!S.landed?1:0,1-exp(-dt*(I.fold?5:3.2)));const tk=S.tuck,AREA=Q.area*(1-.72*tk)*(Q.moth?clamp(-vb.z/max(V,1)):1);")
r("L=qd*cl*sweep,","L=clamp(qd*cl*sweep,-3*MASS*G,6*MASS*G),")
r("+.05*S.gear*.4;","+.05*S.gear*.4;const drag=Q.moth?.5*1.18*V*V*Q.area*(1-.45*tk)*cd:qd*cd;")
r("addScaledVector(ad,-qd*cd)","addScaledVector(ad,-drag)")
r("dt*2*PI*lerp(1.1,3.1,min(S.eff,1.1))*(S.landed&&S.eff<.1?.0:1);","dt*2*PI*(S.hz=lerp(Q.f0,Q.f1,min(S.eff,1.1))*(S.landed&&S.eff<.1?0:1));S.hov=1-fast;")
r("Tm=S.eff*lerp(42500,25000,fast),pulse=1+.28*sin(S.phase)*S.amp;","""lean=Q.moth&&$('assist').checked?1/clamp(up.y,.8,1):1,Tm=S.eff*lerp(Q.low*lean,Q.fast,fast)*(1-tk),
    pulse=Q.moth?1+.4*cos(2*S.phase)*S.amp:1+.28*sin(S.phase)*S.amp; // a hovering stroke lifts twice per beat, a bird's stroke once""")
r("F.x-=S.v.x*c*.45;F.z-=S.v.z*c*.45","const h=Q.moth?.36:.45;F.x-=S.v.x*c*h;F.z-=S.v.z*c*h")
r("let wp=I.pitch*lerp(.8,1.15,fast),wr=-I.roll*2.3*au,wy=-I.yaw*lerp(1.1,.45,fast);","let wp=I.pitch*lerp(.8,1.15,fast)*Q.rate,wr=-I.roll*2.3*au*Q.rate,wy=-I.yaw*lerp(1.1*Q.rate,.45,fast);")
r("    if(al>.2)wp-=","""    if(tk>.05)S.hold=0; // wings open again: pull out to level flight
    if(Q.moth&&fast<1){ // hover: the stick sets the lean of the body, and the lean moves the craft
      const h=(1-fast)**.6;wp=lerp(wp,(I.pitch*.34-pit)*3.4,h);wr=lerp(wr,(-I.roll*.46-bank)*3.8,h)}
    if(al>.2)wp-=""")
r("else wp+=clamp((S.hold-ga)*1.5,-.4,.4)*cos(bank)}","else wp+=clamp((S.hold-ga)*1.5,-.4,.4)*cos(bank)*(1-tk)}")
r("S.w.lerp(wt,k);","S.ctl.lerp(tw.copy(wt).sub(S.w),1-exp(-dt*14));S.w.lerp(wt,k);")
# ---- input
r("I={pitch:0,roll:0,yaw:0,boost:0}","I={pitch:0,roll:0,yaw:0,boost:0,fold:0}")
r("I.boost=lerp(I.boost,b,k);","I.boost=lerp(I.boost,b,k);I.fold=K.KeyF||touchFold||(g&&g.buttons[1].pressed)?1:0;")
r("let padB=[];","let padB=[],touchFold=0;$('fold').onpointerdown=e=>{touchFold=1;$('fold').setPointerCapture(e.pointerId)};$('fold').onpointerup=$('fold').onpointercancel=()=>touchFold=0;\nconst swap=()=>{setKind(kind=='egret'?'sirocco':'egret');say(Q.name)};$('air').onchange=e=>setKind(e.target.value);")
r("if(e.code=='KeyB')toggleStorm()","if(e.code=='KeyB')toggleStorm();if(e.code=='KeyC')swap()")
# ---- pose
r("  const f=S.fold,load=","  const f=max(S.fold,S.tuck*.65),load=")
r("ss(75,125,V),1-exp(-dt*1.5))","max(ss(75,125,V),S.tuck),1-exp(-dt*(1.5+3*S.tuck)))")
r("  legs.forEach((l,i)=>","  if(Q.moth)poseSirocco(dt);\n  (Q.moth?legs2:legs).forEach((l,i)=>")
r("let menuA=0;","""function poseSirocco(dt){
  const hov=clamp(S.hov)*(1-S.tuck),a=S.amp,fo=max(S.fold,S.tuck*.86,ss(80,135,S.ias)*.28),A0=a*lerp(.5,1.02,hov)*(1-fo*.7),ld=clamp((S.g-1)*.09,-.12,.3),c=S.ctl;
  const span=2*PI*S.hz*clamp(dt,.008,.034)*.85,bl=ss(.1,.55,span*A0),op=lerp(1,.3,bl); // copies across the shutter time make true motion blur
  sails.forEach((W,k)=>{const s=k?1:-1,A=A0*(1+clamp(s*c.z*.16,-.22,.22)),mean=hov*clamp(c.x*.16,-.22,.22)+hov*s*clamp(c.y*.12,-.14,.14)+(1-hov)*clamp(s*c.z*.05,-.12,.12);
    W.forEach((m,i)=>{m.visible=!i||bl>.02;if(!m.visible)return;m.material.opacity=i?op*bl:op;const t=bl>.02;if(m.material.transparent!==t){m.material.transparent=t;m.material.depthWrite=!t;m.material.needsUpdate=true}
      sail(m.geometry,s,(S.phase||0)-span*i/(GH-1)*(bl>.02?1:0),A,hov,mean,fo,ld)})});
  fins.forEach(g=>{g.rotation.x=-clamp(I.pitch*.3,-.3,.3);g.rotation.y=clamp(-I.yaw*.4,-.4,.4)});
  body2.position.y=.012*cos(2*(S.phase||0))*a}
let menuA=0;""")
r("glass.visible=view!=1||!playing;","Q.glass.visible=view!=1||!playing;")
r("+body.position.y*.35","+Q.body.position.y*.35") if "+body.position.y*.35" in s else r("cam.position.y+=body.position.y*.35","cam.position.y+=Q.body.position.y*.35")
r("S.phase=(S.phase||0)+dt*5.5;S.amp=.42;S.ias=60;S.eff=S.pow}","S.hz=Q.moth?5.2:.88;S.phase=(S.phase||0)+dt*2*PI*S.hz;S.amp=Q.moth?.8:.42;S.hov=.75;S.ias=60;S.eff=S.pow;I.fold=0;S.tuck=0}")
# ---- instruments
r("dashT.needsUpdate=true}","""dashT.needsUpdate=true;
  if(Q.moth)[['beats/s',S.hz.toFixed(1),S.hz/9],['g load',S.g.toFixed(1),S.g/6]].forEach(([l,v,f],i)=>{const g=sideC[i].getContext('2d');g.fillStyle='#0b1220';g.fillRect(0,0,320,320);g.lineWidth=14;for(const[c,e]of[['#2c4270',1],['#e08a52',clamp(f)]]){g.strokeStyle=c;g.beginPath();g.arc(160,165,125,.75*PI,(.75+1.5*e)*PI);g.stroke()}g.fillStyle='#fff6ea';g.textAlign='center';g.font='600 92px "Saira Condensed",sans-serif';g.fillText(v,160,190);g.font='500 36px "Saira Semi Condensed",sans-serif';g.fillStyle='#8fb4ff';g.fillText(l,160,250);sideT[i].needsUpdate=true})}""")
# ---- sound: noise gated by an oscillator at the true lift-pulse rate
r("wind:nz('bandpass',500,.5),","wind:nz('bandpass',500,.5),thr:(()=>{const t=nz('lowpass',210,1.4),o=AC.createOscillator(),d=AC.createGain();o.type='triangle';o.frequency.value=12;d.gain.value=0;o.connect(d).connect(t.g.gain);o.start();return{o,d,g:t.g,b:t.b}})(),")
r("s(au.beat.g.gain,b*b*S.amp*1.7);s(au.swish.g.gain,b**3*S.amp*.16);","const m=Q.moth?S.amp:0,n=1-!!Q.moth;s(au.beat.g.gain,b*b*S.amp*1.7*n);s(au.swish.g.gain,b**3*S.amp*.16*n);s(au.thr.o.frequency,max(1,S.hz*2));s(au.thr.d.gain,m*.75);s(au.thr.g.gain,m*.75);s(au.thr.b.frequency,130+(S.eff||0)*170);")
# ---- menu
r('<div id="pow"><i></i></div>','<div id="pow"><i></i></div><button id="fold">Fold wings</button>')
r("#stick i,#pow i{","#fold{position:fixed;right:104px;bottom:26px;background:#0d2f3399;border:0;border-radius:6px;padding:0 14px;touch-action:none}\n#stick i,#pow i{")
r('<label>Quality','<label>Aircraft <select id="air"><option value="sirocco">Sirocco, fast and agile</option><option value="egret">Egret, long glides</option></select></label>\n<label>Quality')
r("Fly the Egret, a feather-winged ornithopter, over the dunes of Tevaar.","Fly an ornithopter over the dunes of Tevaar: the quick, sail-winged Sirocco or the feathered Egret.")
r("<dt>B</dt>","<dt>F</dt><dd>Fold the wings and dive while held</dd>\n<dt>C</dt><dd>Change aircraft</dd>\n<dt>B</dt>")
r("To hover, slow below 60 km/h and hold about 75% power.","To hover, slow below 60 km/h and hold about 60% power (Egret: 75%). In a hover, the Sirocco also moves sideways and backward.")
r("The player flies the Egret, a feather-winged ornithopter that flaps, glides, hovers and lands,","The player flies one of two ornithopters, the copper and dark blue sail-winged Sirocco or the feathered Egret, which flap, glide, dive, hover and land,")
# ---- save
r("S.pow=s.pow;t=s.t;","S.pow=s.pow;t=s.t;setKind(s.k||'egret');")
r("resize();setTime(t);cam","if(!s)setKind(kind);resize();setTime(t);cam")
r("pow:S.pow,t:tod","pow:S.pow,k:kind,t:tod")
r("window.SW={ST,","window.SW={setKind,craft,sails,ST,")
open('index.html','w').write(s)
