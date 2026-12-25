import re
s=open('index.v3.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---- remove the Egret
r("/* ---------- The Egret ---------- */\nconst craft=new THREE.Group(),body=new THREE.Group();craft.add(body);scene.add(craft);","/* ---------- Aircraft ---------- */\nconst craft=new THREE.Group();scene.add(craft);")
cut("const hullTex=","const mat=(c,r,m","")
s=re.sub(r"const mHull=mat\(0xffffff,\.42,\.12,\{map:hullTex\}\),mDark=(.*?),mTeal=mat\(0x125054,\.4,\.3\),",r"const mDark=\1,",s,count=1)
cut(" mFea=new"," function loft" if " function loft" in s else "function loft"," mHot=new THREE.MeshBasicMaterial({color:new THREE.Color(5,1.5,.5)});\n")
cut("add(body,loft([[-8.6","const tube=","")
i=s.index("const tube=");j=s.index("\n",i)+1;k=s.index("/* ---------- The Sirocco:");s=s[:j]+s[k:]
# ---- own brushed-silver finish with dark blue and copper details
r("g.fillStyle='#1b2f55';g.fillRect(0,0,2048,1024);g.fillStyle='#b9683a';g.fillRect(0,0,120,1024);","const sg=g.createLinearGradient(0,0,0,1024);for(const[a,c]of[[0,'#b9bfc6'],[.25,'#e2e6ea'],[.5,'#b9bfc6'],[.75,'#8f969f'],[1,'#b9bfc6']])sg.addColorStop(a,c);g.fillStyle=sg;g.fillRect(0,0,2048,1024);for(let i=0;i<5200;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'70,80,92'},${rnd()*.09})`;g.fillRect(rnd()*2048,rnd()*1024,60+rnd()*420,1)}g.fillStyle='#1b2f55';g.fillRect(0,0,120,1024);")
r("'214,160,110':'8,14,30'},${rnd()*.07}","'120,100,84':'40,48,60'},${rnd()*.05}")
r("g.strokeStyle='#070d1c';","g.strokeStyle='#4a525d';"); r("'#8fa3c455'","'#3a424c77'")
r("g.fillStyle='#e6c3a0';g.font='600 74px","g.fillStyle='#1b2f55';g.font='600 74px")
r("mHull2=mat(0xffffff,.36,.45,","mHull2=mat(0xffffff,.27,.88,")
# ---- F-35B
cut("/* ---------- Aircraft data ---------- */","// Cockpit\nconst dashC",r"""/* ---------- F-35B: lift fan, swivel nozzle, moving tail surfaces ---------- */
const body3=new THREE.Group();craft.add(body3);
const jetT=canv(2048,1024,g=>{g.fillStyle='#7b8186';g.fillRect(0,0,2048,1024);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()<.5?'190,196,200':'52,56,60'},${rnd()*.07})`;g.fillRect(rnd()*2048,rnd()*1024,rnd()*150,1+rnd()*5)}
  g.fillStyle='#5f656a';g.fillRect(0,0,140,1024);const saw=x=>{g.beginPath();g.moveTo(x,0);for(let y=0;y<=1024;y+=32)g.lineTo(x+(y/32%2?16:0),y);g.stroke()};g.strokeStyle='#a3a9ad';g.lineWidth=7;[140,520,900,1300,1660].forEach(saw);g.strokeStyle='#4d5358';g.lineWidth=2;for(const x of[330,700,1080,1480,1840]){g.beginPath();g.moveTo(x,0);g.lineTo(x,1024);g.stroke()}for(const y of[60,190,322,452,572,700,824,964]){g.beginPath();g.moveTo(140,y);g.lineTo(2048,y);g.stroke()}});
jetT.wrapS=jetT.wrapT=RP;
const mJet=mat(0xffffff,.56,.28,{map:jetT}),mJetE=mat(0x9aa0a4,.6,.25),mGold=new THREE.MeshPhysicalMaterial({color:0x4a3410,roughness:.05,metalness:.35,transparent:true,opacity:.55,clearcoat:1,depthWrite:false});
add(body3,loft([[-7.8,.03,.03,-.12,2],[-7.1,.34,.24,-.08,1.7],[-5.8,.72,.48,-.02,1.75],[-4.4,1.0,.68,-.05,1.9],[-3,1.12,.8,-.06,2.2],[-1,1.2,.95,-.02,2.6],[1.5,1.35,.92,.02,2.8],[4,1.2,.78,.05,2.6],[5.3,.86,.7,.05,2.2],[5.9,.68,.66,.05,2]],48),mJet);
add(body3,loft([[-3.0,.4,.3,.62,2],[-2.2,.66,.46,.66,2.2],[-.8,.84,.5,.68,2.4],[1.2,.8,.44,.64,2.3],[3.2,.5,.3,.56,2],[5,.12,.1,.6,2]],30),mJet);
const glass3=add(body3,loft([[-5.9,.05,.04,.44,2],[-5.2,.42,.36,.5,2],[-4.2,.58,.66,.6,2.1],[-3.3,.58,.62,.68,2.1],[-2.5,.4,.36,.76,2]],32),mGold);glass3.castShadow=false;glass3.renderOrder=20;
function foil(a,ca,b,cb,th,m,par=body3){ // tapered wing panel between two chords; a, b = leading-edge points
  const p=[],u=[],ix=[],A=6,B=20;for(let i=0;i<=A;i++){const t=i/A,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t),z=lerp(a[2],b[2],t),c=lerp(ca,cb,t),h=th*c;for(let k=0;k<=B;k++){const g=k/B*2*PI,cc=(1-cos(g))/2,s=sin(g),pf=h*1.35*(sqrt(cc)*.9-cc*.25-.65*cc**3)*(s<0?-1:1);p.push(x+(abs(b[1]-a[1])>1?pf:0),y+(abs(b[1]-a[1])>1?0:pf),z+cc*c);u.push(.2+(z+cc*c)*.045,x*.13+y*.13)}}
  for(let i=0;i<A;i++)for(let k=0;k<B;k++){const q=i*(B+1)+k,w=q+B+1;ix.push(q,w,q+1,q+1,w,w+1)}for(const i of[0,A])for(let k=1;k<B-1;k++)ix.push(i*(B+1),i*(B+1)+k,i*(B+1)+k+1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return add(par,g,m)}
const mJet2=mJet.clone();mJet2.side=THREE.DoubleSide;const piv=(x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);body3.add(g);return g};
const jet={flap:[],slat:[],stab:[],rud:[],door:[],vap:[]};
for(const q of[-1,1]){
  add(body3,loft([[-3.9,.34,.6,-.06,2.6],[-3.2,.46,.72,-.04,2.7],[-1.4,.56,.76,-.02,2.8],[1.5,.62,.66,.02,2.8],[4,.46,.44,.05,2.6],[6.3,.2,.2,.12,2.4]],24),mJet,q*1.32,0,0);
  const f=add(body3,new THREE.PlaneGeometry(.6,1.02),mDark,q*1.36,-.06,-3.93,0,PI);f.rotation.y=PI-q*.25;add(body3,new THREE.BoxGeometry(.05,1.16,.1),mJetE,q*1.68,-.06,-3.84);
  foil([q*1.35,.32,-3.4],4.2,[q*2.05,.2,-.3],1.8,.025,mJet2);
  foil([q*1.5,.18,-.75],3.75,[q*5.35,.1,2.05],1.15,.05,mJet2);
  const fl=piv(q*1.7,.17,3.02);foil([0,0,0],1.25,[q*3.5,-.07,.2],.42,.05,mJet2,fl);jet.flap.push([fl,q]);
  const st=piv(q*1.35,.1,5.7);foil([0,0,-1.25],2.7,[q*2.1,-.02,.45],1.05,.04,mJet2,st);jet.stab.push([st,q]);
  const vt=foil([q*1.25,.5,3.5],2.5,[q*2.25,2.75,5.05],1.0,.045,mJet2);const ru=piv(q*1.28,.55,5.72);foil([0,0,0],.7,[q*.92,2.05,.32],.36,.05,mJet2,ru);jet.rud.push(ru);
  const d=piv(q*.52,-.93,-1.5);add(d,new THREE.BoxGeometry(.5,.04,1.5),mJetE,-q*.25,0,0);jet.door.push([d,q]);
  const vp=add(body3,new THREE.PlaneGeometry(3.4,2.6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,alphaMap:canv(128,128,g=>{const a=g.createRadialGradient(64,64,4,64,64,62);a.addColorStop(0,'#fff');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,128,128)})}),q*2.7,.46,1.1,-PI/2);vp.castShadow=false;vp.renderOrder=18;jet.vap.push(vp)}
const fanDoor=piv(0,1.13,-.35);add(fanDoor,loft([[-1.75,.3,.04,.02,2],[-1.3,.64,.07,.02,2.4],[-.2,.72,.07,.04,2.6],[0,.68,.04,.03,2.4]],20),mJet);
const fan=piv(0,1.165,-1.25);add(fan,new THREE.CylinderGeometry(.6,.6,.03,32),mat(0x0c0d0e,.9,.1));const fanB=new THREE.Group();fan.add(fanB);for(let k=0;k<14;k++){const b=add(fanB,new THREE.BoxGeometry(.54,.02,.1),mSteel,cos(k*PI/7)*.32,.03,sin(k*PI/7)*.32,0,-k*PI/7);b.rotation.x=.4}
add(body3,new THREE.SphereGeometry(.62,24,16),mDark,0,.05,5.85);const noz=piv(0,.05,5.85);
const ng=new THREE.CylinderGeometry(.5,.64,1.35,26,1,true);ng.rotateX(PI/2);ng.translate(0,0,.7);const nm=mat(0x55504a,.42,.85,{side:THREE.DoubleSide});add(noz,ng,nm);for(let k=0;k<13;k++){const b=add(noz,new THREE.BoxGeometry(.2,.03,.5),mSteel,0,0,1.3);b.position.set(cos(k*PI/6.5)*.5,sin(k*PI/6.5)*.5,1.3);b.rotation.z=k*PI/6.5+PI/2}
const hotM=new THREE.MeshBasicMaterial({color:new THREE.Color(3,.8,.25)});add(noz,new THREE.CircleGeometry(.44,24),hotM,0,0,.75);
const abG=new THREE.CylinderGeometry(.03,.42,4.6,20,8,true);abG.rotateX(PI/2);abG.translate(0,0,3.6);const abM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{a:{value:0},t:U.uTime},vertexShader:'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float a,t;varying float z;void main(){float u=(z-1.3)/4.6;float d=.55+.45*sin(u*34.-t*3.);gl_FragColor=vec4(mix(vec3(1.2,1.6,4.),vec3(5.,1.7,.5),smoothstep(0.,.7,u))*d,a*(1.-u)*.75);}'});const flame=add(noz,abG,abM);flame.castShadow=false;flame.renderOrder=17;
const legs3=[[-1.75,1.5],[1.75,1.5],[0,-4.6]].map(([x,z],i)=>{const g=piv(x,-.45,z);tube(g,V3(),V3(x*.12,-1.3,0),.09,mSteel);tube(g,V3(0,-.1,i==2?.9:-.9),V3(x*.1,-.95,0),.05,mSteel);const w=new THREE.CylinderGeometry(.42,.42,.24,26);w.rotateZ(PI/2);add(g,w,mat(0x18191a,.9,.05),x*.12,-1.33,0);const h=new THREE.CylinderGeometry(.2,.2,.27,16);h.rotateZ(PI/2);add(g,h,mSteel,x*.12,-1.33,0);const d=add(g,new THREE.BoxGeometry(.04,.75,1.1),mJetE,x?x*.3:.4,-.3,0);return g});

/* ---------- Aircraft data (SI units) ---------- */
const KIND={
  sirocco:{name:'Sirocco',mass:2600,area:46,low:42000,fast:26500,f0:4.6,f1:8.4,rate:1.35,body:body2,glass:glass2,legs:legs2,moth:true,
    foot:2.5,run:38,vconv:140,vout:26,tIn:1.4,tOut:2.2,cr:.5,spool:4,hsp:6,vec:.35,brk:4.2,acc:4.5,yr:1.1,snk:.24,trim:.02,c0:.22,ca:5.1,st:.29,cd0:.026,k:.052,hcd:.16,alim:.2,gmax:6,resp:5.5,lev:.55,v0:62,vs:1,cam:[0,1.36,-2.55]},
  f35:{name:'F-35B',mass:17000,area:42.7,low:186000,fast:125000,f0:0,f1:0,rate:1,body:body3,glass:glass3,legs:legs3,jet:true,
    foot:2.2,run:92,vconv:128,vout:78,tIn:5.5,tOut:4.5,cr:.7,spool:1.1,hsp:3,vec:.72,brk:2.9,acc:4.2,yr:.6,snk:.13,trim:.08,c0:.06,ca:3.5,st:.5,cd0:.019,k:.12,hcd:.07,alim:.42,gmax:7,resp:4,lev:.18,v0:165,vs:2.6,cam:[0,1.24,-3.75]}};
let kind='sirocco',Q=KIND.sirocco;
function setKind(k){if(!KIND[k])k='sirocco';kind=k;Q=KIND[k];for(const q of Object.values(KIND))q.body.visible=q===Q;Q.body.add(cock);cock.position.set(Q.cam[0],Q.cam[1]-1.36,Q.cam[2]+2.55);$('air').value=k;
  if(Q.jet&&!S.landed&&S.v.length()<120&&!S.mode)S.v.set(0,0,-140).applyQuaternion(S.q)}
""")
r("const strut=[-1,1].map(x=>tube(cock,V3(x*.47,1.0,-4.4),V3(x*.52,1.44,-2.5),.024,mDark));\n","")
r("const cons=[-.6,.6].map(x=>add(cock,new THREE.BoxGeometry(.22,.2,1.7),mPad,x,.9,-2.6));","")
# ---- state and spawn
r("S.tuck=0;S.ctl=V3();S.hz=0;S.hov=0;","S.tuck=0;S.ctl=V3();S.hz=0;S.hov=0;\nObject.assign(S,{mode:0,hm:0,vc:0,af:0,ar:0,th:0,effC:.4,cy:0,cv:0,sink:0,ab:0,brake:0}); // mode 0 = cruise, 1 = landing (hover) mode, 2 = leaving it")
r("+130;S.v.copy(d).multiplyScalar(62)","+(Q.jet?260:130);S.v.copy(d).multiplyScalar(Q.v0)")
r("S.w.set(0,0,0);S.pow=.42;S.landed=false;S.hold=null}","S.w.set(0,0,0);S.pow=Q.jet?.55:.42;S.landed=false;S.hold=null;S.mode=S.hm=S.th=0;S.effC=S.pow}\nconst landMode=()=>{if(S.mode==1){S.mode=2;say(S.landed?'Lifting off':'Leaving landing mode')}else{S.mode=1;say(S.landed?'Landing mode. Raise the power to lift off':'Landing mode: slowing to a hover')}};")
# ---- flight core
cut("  const al=V>3?","  S.v.addScaledVector(acc,dt)",r"""  const al=V>3?Math.atan2(-vb.y,max(-vb.z,.01)):0,be=V>3?Math.atan2(vb.x,max(abs(vb.z),.01)):0,fast=Q.jet?1:ss(14,42,-vb.z),MASS=Q.mass,A=$('assist').checked;S.alpha=al;S.ias=V;S.fast=fast;
  if(S.landed&&S.mode==0&&S.vc>0)S.mode=1;
  if(Q.jet&&A&&!S.mode&&!S.landed&&V<68){S.mode=1;say('Too slow for wing lift: landing mode is on')}
  if(S.mode==2&&V>Q.vout){S.mode=0;S.hold=null;S.pow=Q.cr;S.effC=Q.cr}
  const hT=S.mode&&V<Q.vconv?1:0;S.hm+=clamp(hT-S.hm,-dt/Q.tOut,dt/Q.tIn);const hm=ss(0,1,S.hm),slow=S.mode==1&&!hT;S.brake=lerp(S.brake,slow?1:0,1-exp(-dt*2));
  S.tuck=lerp(S.tuck,I.fold&&!S.landed&&!Q.jet&&!S.mode?1:0,1-exp(-dt*(I.fold?5:3.2)));const tk=S.tuck,AREA=Q.area*(1-.72*tk)*clamp(-vb.z/max(V,1));
  const pw=(slow?0:clamp(S.pow+I.boost*(Q.jet?.53:.4),0,Q.jet?1.53:1.25))*(1-.14*sn);S.effC=lerp(S.effC,pw,1-exp(-dt*Q.spool));S.eff=lerp(S.effC,S.th/Q.low,hm);S.ab=Q.jet?ss(1.02,1.45,S.effC)*(1-hm):0;
  // air forces
  const st=Q.st,cl=abs(al)<st?Q.c0+Q.ca*al:(Q.c0+Q.ca*st*Math.sign(al))*max(.35,1-(abs(al)-st)*2.2);S.stall=ss(st-.04,st+.04,abs(al))*ss(10,22,V)*(1-hm);
  const q0=.5*1.18*V*V,qd=q0*AREA,sweep=Q.jet?1:1-.3*S.sweep,L=clamp(qd*cl*sweep,-3*MASS*G,Q.gmax*MASS*G),
    cd=Q.cd0+Q.k*cl*cl+.9*max(0,abs(al)-st)+.02*S.gear+Q.hcd*hm+.09*S.brake+(Q.jet?.042*ss(292,345,V):0),drag=q0*Q.area*(1-.45*tk)*cd;
  const F=V3(),ad=V>.1?air.clone().divideScalar(V):V3(),rt=V3(1,0,0).applyQuaternion(S.q),up=V3(0,1,0).applyQuaternion(S.q),fw=V3(0,0,-1).applyQuaternion(S.q);
  F.addScaledVector(V3().crossVectors(rt,ad).normalize(),L).addScaledVector(ad,-drag).addScaledVector(rt,-qd*be*.75*fast).addScaledVector(S.v,-(1-fast)*260*(1-hm));
  // wingbeat thrust turns from lift at low speed to push at high speed; a jet always pushes along its nose in cruise
  S.phase=(S.phase||0)+dt*2*PI*(S.hz=lerp(Q.f0,Q.f1,min(S.eff,1.1))*(S.landed&&S.eff<.06?0:1));S.hov=max(1-fast,hm*.95);S.amp=lerp(S.amp,Q.jet||(S.landed&&S.eff<.08)?0:ss(.02,.3,S.eff)*lerp(1,.5,1-S.hov)*(.6+.4*S.eff),1-exp(-dt*3));
  const ang=Q.jet?0:lerp(1.55,.06,fast),lean=!Q.jet&&A?1/clamp(up.y,.8,1):1,Tm=S.effC*lerp(Q.low*lean,Q.fast,fast)*(1-tk)*(1-hm),
    pulse=Q.jet?1:1+.4*cos(2*S.phase)*S.amp; // a hovering stroke lifts twice per beat
  F.addScaledVector(fw,Tm*cos(ang)*pulse).addScaledVector(up,Tm*sin(ang)*pulse);
  if(A&&!S.landed){const c=(1-fast)*1500*(1-hm);F.y-=S.v.y*c;const h=.36*(1-.8*max(abs(I.pitch),abs(I.roll)*.5));F.x-=S.v.x*c*h;F.z-=S.v.z*c*h}
  eul.setFromQuaternion(S.q);const bank=eul.z,pit=eul.x,yaw=eul.y,ga=Math.asin(clamp(S.v.y/max(S.v.length(),1),-1,1));
  // landing mode: hold speed over the ground and rate of descent, as a helicopter pilot does with stick and collective
  let hx=0,hy=0,hz=0;
  if(S.mode||hm>0){const sy=sin(yaw),cy=cos(yaw),vf=-S.v.x*sy-S.v.z*cy,vr=S.v.x*cy-S.v.z*sy,dep=S.mode!=1,vc=S.vc;
    let vt=dep?(S.agl<30?3.5:1.5):vc>0?4.5*vc:vc<0?max(7*vc,-(.8+Q.snk*max(S.agl,0))):0,tf=dep?(S.agl<9?0:Q.vout+22):-I.pitch*15,tr=dep?0:I.roll*9;
    if(!dep&&!vc&&V>12&&S.agl<8+V*.35)vt=2.5;
    const kk=1-exp(-dt*2.4);S.af=lerp(S.af,clamp((tf-vf)*.7,-Q.brk,dep?Q.acc:Q.brk*.9),kk);S.ar=lerp(S.ar,clamp((tr-vr)*.8,-3,3),kk);
    const az=clamp((vt-S.v.y)*1.6,-3,2.6),ge=1+.16*exp(-max(S.agl,0)/5),need=S.landed&&vt<=0?0:max(0,MASS*(G+az)-F.y)/max(up.y,.7);
    S.th=lerp(S.th,min(need,Q.low*ge*(1-.14*sn)),1-exp(-dt*(S.landed&&vt<=0?1.6:Q.hsp)));
    F.addScaledVector(up,S.th*hm*pulse);if(!S.landed){F.x+=(-sy*S.af+cy*S.ar)*MASS*Q.vec*hm;F.z+=(-cy*S.af-sy*S.ar)*MASS*Q.vec*hm}
    const cap=q0>300?((.9*MASS*G/(q0*Q.area)-Q.c0)/Q.ca+ga):9,lo2=lerp(.35,1,ss(1,7,S.agl)),pT=min(clamp(-Math.atan(S.af*(1-Q.vec)/G)*(Q.jet?1:1.25),-.38,.38)*lo2+Q.trim,max(cap,-.05)),bT=-S.ar*(1-Q.vec)/G*lo2;
    hx=clamp((pT-pit)*2.8,-.9,.9);hz=clamp((bT-bank)*3,-1.2,1.2);hy=-I.yaw*Q.yr*(S.landed?0:1);
  }else{S.th=S.effC*Q.fast*(Q.jet?.6:1);S.af=S.ar=0}
  F.y-=MASS*G;const acc=F.divideScalar(MASS);S.g=acc.clone().add(tv.set(0,G,0)).dot(up)/G;
  // cruise attitude
  const au=lerp(.75,1,fast);
  let wp=Q.jet?(I.pitch>0?I.pitch*min(.5,(Q.gmax-.6)*G/max(V,60)):I.pitch*min(.35,2.6*G/max(V,60))):I.pitch*lerp(.8,1.15,fast)*Q.rate,wr=-I.roll*(Q.jet?3.3*ss(40,150,V)+.4:2.3*au*Q.rate),wy=-I.yaw*(Q.jet?.16:lerp(1.1*Q.rate,.45,fast));
  if(A){
    if(abs(I.roll)<.05)wr-=bank*lerp(1.6,Q.lev,fast)*(abs(bank)<1.9?1:0);
    if(fast>.6){if(abs(I.pitch)>.05||S.hold===null||cos(bank)<.25)S.hold=clamp(ga,-1.2,1.2);else wp+=clamp((S.hold-ga)*1.5,-.4,.4)*cos(bank)*(1-tk)}
    else{S.hold=null;if(abs(I.pitch)<.05)wp-=(pit-.02)*1.3}
    if(tk>.05)S.hold=0; // wings open again: pull out to level flight
    if(!Q.jet&&fast<1){const h=(1-fast)**.6;wp=lerp(wp,(I.pitch*(I.pitch<0?.46:.32)-pit)*3.4,h);wr=lerp(wr,(-I.roll*.46-bank)*3.8,h)}
    if(al>Q.alim)wp-=(al-Q.alim)*9*fast;if(al<-.13)wp-=(al+.13)*7*fast;
    if(bank&&cos(bank)>.05){const r=G*Math.tan(clamp(bank,-1.35,1.35))/max(V,26),u=V3(0,1,0).applyQuaternion(qi);wp+=r*u.x;wy+=r*u.y}
  }else wp-=S.stall*.6;
  wy-=be*1.5*fast;wr+=S.stall*sin(T*7)*.5;const wt=tv.set(lerp(wp,hx,hm),lerp(wy,hy,hm),lerp(wr,hz,hm)),k=1-exp(-dt*Q.resp),hv=Q.jet?.35:1;
  wt.x+=tb*.02*hv*sin(T*3.1);wt.z+=tb*.035*hv*sin(T*2.2+1);
  if(S.landed)wt.set(0,-I.yaw*.5*ss(0,1,V),0);
  S.ctl.lerp(tw.copy(wt).sub(S.w),1-exp(-dt*14));S.w.lerp(wt,k);dq.setFromEuler(new THREE.Euler(S.w.x*dt,S.w.y*dt,S.w.z*dt,'XYZ'));S.q.multiply(dq).normalize();
""")
r("foot=2.5*S.gear+.9*(1-S.gear)","foot=Q.foot*S.gear+.9*(1-S.gear)")
r("sink>7","sink>6",2); r("h>38","h>Q.run",2)
r("{S.landed=true;say('Landed. Raise the power to take off');for(let i=0;i<50;i++)kick(3)}","{S.landed=true;S.sink=sink;S.cv-=sink*.55;thump(sink);if(!S.mode)S.pow=S.effC=0;say((sink<1.5?'Soft landing, ':'Landed, ')+sink.toFixed(1)+' m/s. Hold ↑ to lift off');for(let i=0;i<40;i++)kick(3)}")
r("const fr=exp(-dt*1.6)","const fr=exp(-dt*(Q.jet&&!S.mode?.45:1.6))")
r("S.v.set(0,0,0)}\nlet msgT","S.v.set(0,0,0);S.mode=S.hm=0}\nlet msgT")
r("for(let i=0;i<DN;i++)dP[i*3+k]+=o}}\n}","for(let i=0;i<DN;i++)dP[i*3+k]+=o}}\n}\nconst onPad=()=>hypot(wrap(S.p.x-station.x),wrap(S.p.z-station.z))<36;")
# rotor-wash dust: a ring that rolls outward and up
r("function crash(t)","""const wash=k=>{const a=rnd()*6.3,r=5+rnd()*7+S.agl*.25,x=S.p.x+cos(a)*r,z=S.p.z+sin(a)*r,v=9+rnd()*9;puff(x,pad(x,z)+.5,z,cos(a)*v*k,1.5+rnd()*4*k,sin(a)*v*k,1.8+rnd()*2,3.5+rnd()*5)};
function crash(t)""")
r("const DN=900","const DN=1500")
# ---- input
r("S.pow=clamp(S.pow+t*dt*.5)}","S.vc=S.mode?clamp(t+tch.t,-1,1):S.landed?max(t,0):0;if(!S.mode&&!S.landed)S.pow=clamp(S.pow+t*dt*.5)}")
r("tch={x:0,y:0}","tch={x:0,y:0,t:0}")
r("S.pow=clamp(.5-y*.62);i.style.top=50+clamp(y,-.8,.8)*50+'%'}","if(S.mode||S.landed)tch.t=abs(y)<.15?0:-y;else S.pow=clamp(.5-y*.62);if(S.landed&&!S.mode&&y<-.2)S.mode=1;i.style.top=50+clamp(y,-.8,.8)*50+'%'},i=>{tch.t=0;if(S.mode)i.style.top='50%'}")
r("setKind(kind=='egret'?'sirocco':'egret')","setKind(kind=='f35'?'sirocco':'f35')")
r("if(e.code=='KeyC')swap()","if(e.code=='KeyC')swap();if(e.code=='KeyG')landMode()")
r("[2,nextTime]]","[2,nextTime],[5,landMode]]")
r("$('bstorm').onclick=toggleStorm;","$('bstorm').onclick=toggleStorm;$('bland').onclick=landMode;")
# ---- pose
cut("function pose(dt){","function poseSirocco(dt){",r"""function pose(dt){
  craft.position.copy(S.p);craft.quaternion.copy(S.q);const V=S.ias;
  S.sweep=lerp(S.sweep,max(ss(75,125,V),S.tuck),1-exp(-dt*(1.5+3*S.tuck)));S.fold=lerp(S.fold,S.landed&&S.eff<.08&&S.vc<=0?1:0,1-exp(-dt*1.6));S.gear=lerp(S.gear,S.landed||(S.mode==1&&V<90)||(S.agl<45&&V<(Q.jet?95:40))?1:0,1-exp(-dt*2.2));
  // legs: a damped spring takes the touchdown
  S.cv+=(-(S.cy+(S.landed?.07*(1-min(S.eff*1.6,1)):0))*110-S.cv*9)*dt;S.cy=clamp(S.cy+S.cv*dt,-.42,.1);
  Q.legs.forEach((l,i)=>{l.rotation.x=(1-S.gear)*(i==2?1.45:-1.45);l.visible=S.gear>.04;l.position.y=-.45-S.cy});
  Q.jet?poseJet(dt):poseSirocco(dt);Q.body.position.y+=S.cy;
  const lit=S.p.y-SH[(Math.round(S.p.z/CELL)&N-1)*N+(Math.round(S.p.x/CELL)&N-1)];sunL.intensity=sunL.base*ss(-3,2,lit)*(1-.9*ST.near);sunL.position.copy(S.p).addScaledVector(U.uSun.value,45);sunL.target.position.copy(S.p);
  if(!S.dead&&playing&&hAt(S.p.x,S.p.z)>0){const hm=S.hm*min(1,S.eff*1.7);if(S.agl<32&&hm>.08){S.wd=(S.wd||0)+(1-S.agl/32)**1.3*hm*(onPad()?.7:5.5)*dt*60;while(S.wd>1){S.wd--;wash(.6+.5*hm)}}
    if(S.agl<26&&hm<.5&&(S.amp>.15||V>25)){const n=(1-S.agl/26)*(S.amp*2.4+V*.02);for(let i=0;i<n;i++)if(rnd()<.75)kick(1.6)}}
  for(let i=0;i<DN;i++){const v=dV[i];if(v[3]<=0){dA[i*2]=0;continue}v[3]-=dt;const t=1-v[3]/v[4],d=exp(-dt*1.4);v[0]=v[0]*d+WIND.x*3*dt;v[1]*=d;v[2]=v[2]*d+WIND.z*3*dt;for(let c=0;c<3;c++)dP[i*3+c]+=v[c]*dt;dA[i*2]=.2*ss(0,.12,t)*(1-t);dA[i*2+1]=v[5]*(.6+2.2*t)}
  dGeo.attributes.position.needsUpdate=dGeo.attributes.aA.needsUpdate=true;
}
let js={p:0,r:0,y:0};
function poseJet(dt){const c=S.ctl,k=1-exp(-dt*12),h=ss(0,.45,S.hm),v=ss(.3,1,S.hm);js.p=lerp(js.p,clamp(c.x*1.1+I.pitch*.16,-.45,.45),k);js.r=lerp(js.r,clamp(-c.z*.28,-.4,.4),k);js.y=lerp(js.y,clamp(-c.y*.8+I.yaw*.25,-.4,.4),k);
  jet.flap.forEach(([f,q])=>f.rotation.x=.55*h+.16*S.gear*(1-h)-js.p*.25+js.r*q*-.8);jet.stab.forEach(([f,q])=>f.rotation.x=js.p*-.8-js.r*q*.45-.1*h);jet.rud.forEach(f=>f.rotation.y=-js.y);
  noz.rotation.x=v*(1.5-clamp(S.af*Q.vec/G,-.25,.45))+js.p*-.05;noz.rotation.y=js.y*.3*v;fanDoor.rotation.x=h*1.15;fan.visible=S.hm>.02;fanB.rotation.y-=dt*(10+S.eff*46)*v;jet.door.forEach(([d,q])=>d.rotation.z=q*h*1.5);
  abM.uniforms.a.value=S.ab*(.85+.15*sin(U.uTime.value*61));flame.visible=S.ab>.02;hotM.color.setRGB(.25+3*S.eff,.06+.8*S.eff*S.eff,.02+.3*S.eff**3);
  const m=ss(3.8,6.5,S.g)*.75+ss(285,320,S.ias)*(1-ss(338,350,S.ias))*.4;jet.vap.forEach((p,i)=>p.material.opacity=m*(.8+.2*sin(U.uTime.value*23+i)));Q.body.position.y=0}
""")
r("+min(A,1)*.62*(.3+k)","+min(A,1)*.62*(.3+k)")
r("else{S.hz=Q.moth?5.2:.88;","else{S.hz=5.2;") if "else{S.hz=Q.moth?5.2:.88;" in s else r("S.hz=Q.moth?5.2:.88;","S.hz=Q.jet?0:5.2;")
r("S.amp=Q.moth?.8:.42;","S.amp=Q.jet?0:.8;")
# ---- camera
r("ss(70,140,V)*.05+","ss(70,140,V/Q.vs)*.05+S.ab*.03+"); r("ss(40,90,V)*.05","ss(40,90,V/Q.vs)*.05")
r("ss(20,120,V)*5)*zoom","ss(20,120,V/Q.vs)*5+S.hm*2)*zoom"); r("ss(30,130,V))}","ss(30,130,V/Q.vs))}")
r("cam.position.set(0,1.36,-2.55)","cam.position.set(...Q.cam)")
# ---- HUD
r("if(S.ias>12&&view<2)","if(S.mode||(S.landed&&S.hm>.1))hoverHud(g,cx,h);if(S.ias>12&&view<2&&!(S.mode&&S.ias<25))")
r("$('pwr').textContent=Math.round(S.pow*100)","$('pwr').textContent=Math.round((S.mode?S.eff:S.pow+(I.boost>.5&&Q.jet?.5:0))*100)")
r("function instruments(hd){","""function hoverHud(g,cx,h){ // circle = craft, line = drift over the ground, bar = rate of descent
  const y=h*.77,R=44,sy=sin(eul.y),cy=cos(eul.y),vf=-S.v.x*sy-S.v.z*cy,vr=S.v.x*cy-S.v.z*sy,l=hypot(vf,vr),k=min(1,12/max(l,.01))*R/12,sl=onPad()?0:hypot(...slope(S.p.x,S.p.z)),wet=hAt(S.p.x,S.p.z)<0,ok=!wet&&sl<.5;
  g.strokeStyle=g.fillStyle='#fff6ea';g.beginPath();g.arc(cx,y,R,0,7);g.moveTo(cx-6,y);g.lineTo(cx+6,y);g.moveTo(cx,y-6);g.lineTo(cx,y+6);g.stroke();g.lineWidth=3;g.beginPath();g.moveTo(cx,y);g.lineTo(cx+vr*k,y-vf*k);g.stroke();
  const v=clamp(-S.v.y/6,-1,1)*R;g.strokeStyle=S.v.y<-5?'#ff9b7a':'#a9f3e8';g.beginPath();g.moveTo(cx+R+16,y);g.lineTo(cx+R+16,y+v);g.stroke();g.lineWidth=1.6;g.textAlign='center';
  g.fillStyle=ok?'#a9f3e8':'#ff9b7a';g.fillText(S.landed?'On the ground':wet?'Water below':!ok?'Too steep to land':S.mode==2?'Leaving landing mode':S.hm<.98&&Q.jet?'Opening lift fan '+Math.round(S.hm*100)+'%':'Clear to land',cx,y+R+18);g.fillStyle='#fff6ea'}
function instruments(hd){""")
r("  if(Q.moth)[['beats/s',S.hz.toFixed(1),S.hz/9],","  [Q.jet?['Mach',(S.ias/340).toFixed(2),S.ias/375]:['beats/s',S.hz.toFixed(1),S.hz/9],")
r("dial(140,'km/h',Math.round(S.v.length()*3.6),0,S.v.length()/140)","dial(140,'km/h',Math.round(S.v.length()*3.6),0,S.v.length()/(140*Q.vs))")
r("dial(640,'power',Math.round(S.pow*100),0,S.pow)","dial(640,'power',Math.round((S.mode?S.eff:S.pow)*100),0,S.mode?S.eff:S.pow)")
# ---- sound
r("const m=Q.moth?S.amp:0,n=1-!!Q.moth;s(au.beat.g.gain,b*b*S.amp*1.7*n);s(au.swish.g.gain,b**3*S.amp*.16*n);","const m=S.amp,j=Q.jet?1:0;s(au.beat.g.gain,j*(S.ab*1.3+S.eff*.35));s(au.swish.g.gain,0);s(au.jet.g.gain,j*(.12+S.eff*.55+S.ab*.6));s(au.jet.b.frequency,260+S.eff*700);s(au.fan.o.frequency,300+S.hm*1500*(.6+.4*min(S.eff,1)));s(au.fan.g.gain,j*S.hm*.035);")
r("s(au.wind.g.gain,clamp(V/120)**1.6*.5)","s(au.wind.g.gain,clamp(V/120/Q.vs)**1.6*.5)"); r("250+V*9","250+min(V,160)*9")
r("au={out,","au={jet:nz('lowpass',500,.5),fan:os('sine',300),out,")
r("function ping(){","function thump(v){if(!au||!$('snd').checked)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(34,t+.25);g.gain.setValueAtTime(min(.9,.2+v*.2),t);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g).connect(au.out);o.start(t);o.stop(t+.45)}\nfunction ping(){")
# ---- menu
r('<button id="bstorm">','<button id="bland">Land</button><button id="bstorm">')
r('<option value="egret">Egret, long glides</option>','<option value="f35">F-35B, jet with lift fan</option>')
r("Fly an ornithopter over the dunes of Tevaar: the quick, sail-winged Sirocco or the feathered Egret.","Fly over the dunes of Tevaar in the Sirocco, a silver ornithopter with sail wings, or in an F-35B jet.")
r("<dt>F</dt><dd>Hold to fold wings and dive</dd>","<dt>G</dt><dd>Landing mode on / off</dd>\n<dt>F</dt><dd>Sirocco: hold to fold wings and dive</dd>")
r("<dd>Hard wingbeats while held</dd>","<dd>Hold for full power (F-35B: afterburner)</dd>")
i=s.index("<p>To hover, slow");j=s.index("</p>",i);s=s[:i]+"<p>To land, push G. The aircraft slows to a hover. Move with W, A, S and D, then hold ↓ to descend. On the ground, hold ↑ to lift off. Push G again to fly away."+s[j:]
r("The player flies one of two ornithopters, the copper and dark blue sail-winged Sirocco or the feathered Egret, which flap, glide, dive, hover and land,","The player flies the Sirocco, a silver sail-winged ornithopter, or an F-35B jet with a lift fan. Both hover and land vertically like a helicopter,")
r("#menu{position:fixed","@media(max-width:600px){#bar button{padding:0 9px;font-size:14px}}\n#menu{position:fixed")
r("setKind(s.k||'egret')","setKind(s.k)")
r("window.SW={setKind,","window.SW={landMode,say,get Q(){return Q},setKind,")
open('index.html','w').write(s)
