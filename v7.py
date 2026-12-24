s=open('index.v6.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    assert s.count(a)==1,(s.count(a),a); i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---------- airframe corrections
cut("const hullJ=add(body3,hullGeo(","/* Blended centre body","""const hullJ=add(body3,hullGeo([[-7.8,-.1,.012,-.115,.025,-.13,.012,-.145,-.155],[-7.55,.05,.15,.02,.24,-.13,.15,-.3,-.34],[-7.1,.19,.32,.1,.47,-.12,.31,-.44,-.5],[-6.4,.35,.5,.23,.75,-.09,.48,-.57,-.64],[-5.5,.5,.66,.36,1.0,-.03,.65,-.66,-.74],[-4.4,.68,.78,.5,1.16,.05,.77,-.74,-.83],[-3.3,1.0,.84,.72,1.22,.13,.84,-.81,-.91],[-2.3,1.28,.86,.96,1.18,.18,.84,-.82,-.92],[-1.4,1.25,.7,.9,.9,.2,.6,-.6,-.7]]),mJet);
""")
r("[[-3.3,.83,.78,.58,1.1,.32,","[[-3.3,.96,.8,.68,1.12,.34,");r("[-2.2,1.07,.82,.76,1.24,.5,","[-2.2,1.31,.9,.99,1.28,.56,");r("[-.8,1.18,.86,.9,1.34,.62,","[-.8,1.36,.92,1.05,1.38,.66,");r("[.8,1.16,.86,.92,1.36,.63,","[.8,1.25,.9,.99,1.38,.65,")
r("[[-6.25,.05,.03,.33,2],[-5.6,.4,.36,.38,2],[-4.7,.6,.66,.48,2.1],[-3.8,.63,.74,.58,2.1],[-2.95,.5,.5,.74,2],[-2.2,.28,.2,.9,2]]","[[-6.05,.06,.03,.36,2],[-5.5,.42,.34,.4,2],[-4.7,.64,.64,.5,2.1],[-3.9,.68,.72,.62,2.1],[-3.2,.58,.45,.86,2],[-2.6,.36,.18,1.07,2]]")
r("V3(cos(k*PI/24)*.625,.56+sin(k*PI/24)*.745,-4.12)","V3(cos(k*PI/24)*.675,.59+sin(k*PI/24)*.725,-4.12)")
r("{const b=add(body3,new THREE.SphereGeometry(1,28,16),mJetE,-1.42,.5,-1.15);b.scale.set(.2,.17,1.35)} // left shoulder fairing","")
r("piv(0,1.2,-.3)","piv(0,1.36,-.3)");r(".035-.42*x*x",".02-.36*x*x");r("fanDoor.rotation.x=-.075+h*1.25","fanDoor.rotation.x=-.02+h*1.2");r("piv(0,1.19,-1.2)","piv(0,1.35,-1.2)");r("piv(q*.6,1.05,.55)","piv(q*.6,1.13,.55)")
# ---------- paint: neutral satin grey, low-contrast serrated strips
r("B='#56565a',L='#77777a',D='#38383b'","B='#606367',L='#797d81',D='#3f4246'")
r("mJetE=mat(0x56565a,.42,.5)","mJetE=mat(0x606367,.4,.55)");r("mJet=mat(0xffffff,.4,.5,","mJet=mat(0xffffff,.38,.55,")
cut("  // spine: rows of serrated","  clip(1083,1083","""  // absorber strips with saw-tooth edges, in rows over the engine bay and shoulders
  const rib=(z,a,b,w=.13,c='#74787c')=>{const n=max(3,Math.round((b-a)/.1)),p=[];for(let k=0;k<=n;k++)p.push([z-w/2-(k%2?.035:0),a+(b-a)*k/n]);for(let k=n;k>=0;k--)p.push([z+w/2+(k%2?.035:0),a+(b-a)*k/n]);fill(top,p,c)};
  clip(0,1083,()=>{for(let k=0;k<11;k++)rib(1.35+k*.34,.3,k%4==3?1.3:1.02);for(let k=0;k<7;k++)rib(-1.75+k*.3,1.0+(k%2)*.05,1.62);for(let k=0;k<4;k++)rib(.75+k*.3,1.18,1.66);
    fill(top,[[-1.0,1.12],[-.45,1.12],[-.45,1.3],[-.3,1.3],[-.3,1.48],[-.85,1.48],[-.85,1.3],[-1.0,1.3]],'#34373a');line(top,[[1.2,.24],[5.1,.24]],L,9);pan(top,4.95,.08,5.4,.5,4);
    line(top,[[-2.15,.74],[-.32,.74]],D,3);line(top,[[-.3,0],[-.3,.74]],D,3);line(top,[[-.28,.05],[1.12,.05]],D,4);line(top,[[.05,0],[.05,.6],[1.08,.6],[1.08,0]],L,8);
    fill(top,[[2.0,2.75],[2.35,2.7],[2.35,3.15],[2.0,3.2]],'#4a4d51');line(top,[[-7.08,0],[-7.08,1]],D,3);line(top,[[-7.0,0],[-7.0,1]],L,7);line(top,[[-5.95,.0],[-5.6,.5],[-4.6,.74],[-3.6,.78],[-2.6,.45]],L,9)});
""")
r("line(bot,Array.from({length:12},(_,k)=>[-7.05+(k%2?.1:0),k*.08]),L,10)","line(bot,[[-7.04,0],[-7.04,1]],L,7)")
r("line(side,Array.from({length:10},(_,k)=>[-7.05+(k%2?.1:0),.3-k*.1]),L,10)","line(side,[[-7.04,.4],[-7.04,-.7]],L,7)")
for a,b in[("'#434347'","'#52555a'"),("'#39393c'","'#45484c'"),("'#444448'","'#54575b'")]: r(a,b)
cut("  const star=canv(","  const n07=","""  const ring=canv(256,256,g=>{g.clearRect(0,0,256,256);g.strokeStyle='#a9adb0';g.lineWidth=38;g.beginPath();g.arc(128,128,96,0,7);g.stroke()});
  const probe=canv(512,256,g=>{g.clearRect(0,0,512,256);g.strokeStyle='#8a8e92';g.lineWidth=8;g.beginPath();for(let k=0;k<=8;k++)g.lineTo(20+k*59,k%2?34:16);for(let k=8;k>=0;k--)g.lineTo(20+k*59,k%2?222:240);g.closePath();g.stroke();g.strokeStyle='#3f4246';g.lineWidth=3;g.stroke()});
  const warn=canv(512,128,g=>{g.clearRect(0,0,512,128);g.fillStyle='#b4b8ba';g.textAlign='center';g.font='600 34px "Saira Condensed",sans-serif';g.fillText('WARNING: EJECTION SEAT',256,50);g.fillText('AND CANOPY JETTISON',256,92)});
""")
r("decal([-4.1,3,1.9],[0,-1,0],[0,0,-1],1.15,.575,star);decal([4.1,-3,1.9],[0,1,0],[0,0,-1],1.15,.575,star);","decal([-4.1,3,1.9],[0,-1,0],[0,0,-1],.62,.62,ring);decal([4.1,-3,1.9],[0,1,0],[0,0,-1],.62,.62,ring);decal([6,.3,-4.9],[-1,0,0],[0,1,0],1.5,.42,probe);")
r("decal([q*6,-.12,-.75],[-q,0,0],[0,1,0],.7,.35,star);","decal([q*6,.2,-5.35],[-q,0,0],[0,1,0],.62,.155,warn);")
# ---------- weapon hardware
r("const mTyre=",r"""// GPU-9/A style centreline gun pod, and two weapon bays with doors
add(body3,hullGeo([[-.15,-1.16,.06,-1.17,.09,-1.2,.06,-1.24,-1.25],[.35,-1.0,.2,-1.02,.32,-1.2,.2,-1.37,-1.4],[1.5,-.9,.26,-.98,.4,-1.18,.25,-1.42,-1.46],[2.8,-.8,.22,-.9,.34,-1.12,.2,-1.32,-1.35],[3.7,-.86,.05,-.92,.1,-.98,.05,-1.04,-1.05]],1),mJetE);
{const b=new THREE.CylinderGeometry(.075,.075,.5,16);b.rotateX(PI/2);add(body3,b,mDark,0,-1.21,.02);for(let k=0;k<4;k++){const c=new THREE.CylinderGeometry(.02,.02,.56,8);c.rotateX(PI/2);add(body3,c,mSteel,cos(k*PI/2)*.042,-1.21+sin(k*PI/2)*.042,-.02)}}
for(const q of[-1,1]){const a=[[0,-.4],[-q*.58,-.4],[-q*.58,1.9],[0,1.9]],w=plate(body3,a,.004,mBlk,q*.96,-.945,0,-.045,0,q*.1);w.castShadow=false;const d=piv(q*.96,-.965,0);d.rotation.set(-.045,0,q*.1);plate(d,a,.02,mJet,0,0,0);jet.bay.push([d,q])}
const mTyre=""")
r("aux:[],post:[]}","aux:[],post:[],bay:[]}")
r("jet.aux.forEach(([d,q])=>d.rotation.z=-q*(.27+h));","jet.aux.forEach(([d,q])=>d.rotation.z=-q*(.27+h));jet.bay.forEach(([d,q])=>d.rotation.z=q*(.1+1.45*WP.door));")
s=s.replace("/* One sail:","""for(const q of[-1,1]){tube(body2,V3(q*.36,-.3,-4.6),V3(q*.36,-.32,-6.35),.045,mGun);tube(body2,V3(q*.36,-.32,-6.35),V3(q*.36,-.322,-6.75),.026,mDark);add(body2,new THREE.BoxGeometry(.2,.22,.9),mGun,q*.38,-.27,-4.7)} // nose cannons
/* One sail:""",1)
# ---------- weapons
r("/* ---------- Time of day ---------- */",r"""/* ---------- Weapons: cannon and guided missile, with practice targets ---------- */
const ARMS={f35:{gun:220,mis:4,rps:55,mv:1036,kick:.62,muz:[[0,-1.21,-.4]],bay:[[-.65,-1.1,.7],[.65,-1.1,.7]]},sirocco:{gun:400,mis:4,rps:13,mv:900,kick:.5,muz:[[-.36,-.32,-6.8],[.36,-.32,-6.8]],bay:[[-1.45,-.9,-1.8],[1.45,-.9,-1.8]]}};
const WP={gun:0,mis:0,fire:0,acc:0,n:0,door:0,doorT:0,lock:0,tgt:null,q:0,hits:0,flash:0,dry:0,touch:0,pad:0};
const rearm=()=>{WP.gun=ARMS[kind].gun;WP.mis=ARMS[kind].mis};
const smG=new THREE.BufferGeometry(),SMN=1100,smP=new Float32Array(SMN*3).fill(-1e5),smA=new Float32Array(SMN*2),smV=[...Array(SMN)].map(()=>[0,0,0,0,1,1,.6]);let smi=0;
smG.setAttribute('position',new THREE.BufferAttribute(smP,3));smG.setAttribute('aA',new THREE.BufferAttribute(smA,2));
const smM=dMat.clone();smM.uniforms=dMat.uniforms;smM.fragmentShader=dMat.fragmentShader.replace('vec3(.72,.48,.31)','vec3(.74,.73,.72)');const smoke=new THREE.Points(smG,smM);smoke.frustumCulled=false;smoke.renderOrder=14;scene.add(smoke);
const smk=(x,y,z,vx,vy,vz,life,size,a=.6)=>{smP.set([x,y,z],smi*3);smV[smi]=[vx,vy,vz,life,life,size,a];smi=(smi+1)%SMN};
const BN=260,bul=[...Array(BN)].map(()=>({t:0,p:V3(),v:V3(),o:V3(),k:0})),bP=new Float32Array(BN*6),bC=new Float32Array(BN*6),bG=new THREE.BufferGeometry();let bi=0;
bG.setAttribute('position',new THREE.BufferAttribute(bP,3));bG.setAttribute('color',new THREE.BufferAttribute(bC,3));const tracers=new THREE.LineSegments(bG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));tracers.frustumCulled=false;tracers.renderOrder=15;scene.add(tracers);
const blM=()=>new THREE.MeshBasicMaterial({color:new THREE.Color(9,5,2),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}),blasts=[0,1,2,3].map(()=>{const m=noMask(new THREE.Mesh(new THREE.SphereGeometry(1,20,14),blM()));scene.add(m);return{m,t:9,s:1}});let bli=0;
const muzF=noMask(new THREE.Mesh(new THREE.ConeGeometry(.16,1.1,10).rotateX(-PI/2),blM()));scene.add(muzF);
const mMis=mat(0xc9ccce,.45,.2),missiles=[0,1,2,3].map(()=>{const g=new THREE.Group(),b=new THREE.CylinderGeometry(.09,.09,2.9,16);b.rotateX(PI/2);add(g,b,mMis);const n=new THREE.ConeGeometry(.09,.55,16);n.rotateX(-PI/2);add(g,n,mDark,0,0,-1.72);for(let k=0;k<4;k++)for(const[z,h]of[[.1,.24],[1.28,.2]]){const f=add(g,new THREE.BoxGeometry(h,.012,.26),mGun,cos(k*PI/2+PI/4)*(.09+h/2),sin(k*PI/2+PI/4)*(.09+h/2),z);f.rotation.z=k*PI/2+PI/4}
  const f=noMask(add(g,new THREE.ConeGeometry(.1,1.6,12).rotateX(PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(8,4.5,1.6),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}),0,0,2.2));g.visible=false;scene.add(g);return{g,f,on:0,t:0,p:V3(),v:V3(),d:V3(),tg:null}});
// targets: unmanned drones on circuits, and old vehicle hulks marked for practice
const targets=[];{const mO=mat(0xd8641e,.6,.05),mH=mat(0x5d5346,.8,.25),mW=mat(0xd9d5ca,.6,.1);
  for(let i=0;i<5;i++){const g=new THREE.Group(),b=new THREE.CapsuleGeometry(.45,3.6,6,16);b.rotateX(PI/2);add(g,b,mO);plate(g,[[0,-.8],[4.2,1.1],[4.2,1.8],[0,1.2],[-4.2,1.8],[-4.2,1.1]],.09,mW,0,.05,0);plate(g,[[0,1.4],[1.4,2.1],[1.4,2.5],[0,2.2],[-1.4,2.5],[-1.4,2.1]],.06,mO,0,.5,0);const j=new THREE.CylinderGeometry(.24,.2,1.6,14);j.rotateX(PI/2);add(g,j,mDark,0,.62,1);scene.add(g);
    const a=i*2.4+.6,R=1700+i*420;targets.push({g,air:1,name:'Drone '+(i+1),cx:station.x+sin(a)*R,cz:station.z-cos(a)*R,h:260+i*70,r:420+i*60,a:i,p:V3(),v:V3(),hp:5,H:5,dead:0,rad:7})}
  let n=0;for(let k=1;k<900&&n<6;k++){const a=k*2.399,R=900+k*7,x=station.x+sin(a)*R,z=station.z-cos(a)*R,h=hAt(x,z);if(h<3||hypot(...slope(x,z))>.16||at(ROCK,x/CELL|0,z/CELL|0)>.05||targets.some(t=>!t.air&&hypot(t.cx-x,t.cz-z)<420))continue;n++;
    const g=new THREE.Group();add(g,new THREE.BoxGeometry(3.2,1.1,6.4),mH,0,1.2,0);add(g,new THREE.BoxGeometry(2.4,.9,2.6),mH,0,2.1,.3);for(const q of[-1,1]){add(g,new THREE.BoxGeometry(.6,1,6.8),mDark,q*1.7,.55,0);add(g,new THREE.BoxGeometry(.05,.8,2.2),mO,q*1.63,1.35,0)}add(g,new THREE.BoxGeometry(1.8,.04,1.8),mO,0,2.58,.3);g.rotation.y=k;scene.add(g);targets.push({g,air:0,name:'Hulk '+n,cx:x,cz:z,h,p:V3(),v:V3(),hp:9,H:9,dead:0,rad:6})}}
const near3=(o,x,z)=>{o.x=S.p.x+wrap(x-S.p.x);o.z=S.p.z+wrap(z-S.p.z)},fwd=()=>V3(0,0,-1).applyQuaternion(S.q);
function noiseHit(f,g,len,delay=0){if(!au)return;const n=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain(),t=AC.currentTime+delay;n.buffer=au.noise;b.type='lowpass';b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(60,t+len);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+len);n.connect(b).connect(a).connect(au.out);n.start(t,Math.random());n.stop(t+len)}
function gunSound(on){if(!au)return;if(!au.gun){const n=AC.createBufferSource(),b=AC.createBiquadFilter(),m=AC.createGain(),g=AC.createGain(),o=AC.createOscillator(),d=AC.createGain();n.buffer=au.noise;n.loop=true;b.type='lowpass';b.frequency.value=1500;m.gain.value=.5;o.type='square';d.gain.value=.5;o.connect(d).connect(m.gain);g.gain.value=0;n.connect(b).connect(m).connect(g).connect(au.out);n.start();o.start();au.gun={g,o}}au.gun.o.frequency.value=ARMS[kind].rps;au.gun.g.gain.setTargetAtTime(on?1.5:0,AC.currentTime,on?.01:.05)}
function blast(p,s){const b=blasts[bli++%4];b.t=0;b.s=s;b.m.position.copy(p);for(let k=0;k<26;k++)smk(p.x,p.y,p.z,(rnd()-.5)*s*4,rnd()*s*2.6,(rnd()-.5)*s*4,2.5+rnd()*3,s*(1+rnd()*1.6),.75);for(let k=0;k<12;k++){fP.set([p.x,p.y,p.z],fi*3);fV[fi]=[(rnd()-.5)*70,rnd()*45,(rnd()-.5)*70,.8+rnd()*1.2];fi=(fi+1)%FN}const d=p.distanceTo(cam.position);noiseHit(900,min(2.4,500/(d+120)),2.2,d/340)}
function damage(t,n){if(t.dead)return;t.hp-=n;if(t.hp>0)return;t.dead=45;WP.hits++;blast(t.p,t.air?6:8);ping();say(t.name+' destroyed. '+WP.hits+(WP.hits==1?' target':' targets')+' in total');if(WP.tgt==t)WP.tgt=null}
const nextTgt=()=>{const L=targets.filter(t=>!t.dead&&t.ang<.9&&t.d<9000).sort((a,b)=>a.ang-b.ang);if(!L.length)return say('No target ahead');WP.tgt=L[(L.indexOf(WP.tgt)+1)%L.length];WP.lock=0;WP.hold=6};
function launch(){if(!playing||S.dead)return;if(S.landed)return say('Take off before you fire');if(!WP.mis)return say('No missiles left. Land at the station to rearm');if(WP.lock<1||!WP.tgt)return say(WP.tgt?'Hold the target in front until it locks':'No target ahead');if(WP.q)return;const m=missiles.find(m=>!m.on);if(!m)return;WP.q=1;WP.doorT=Q.jet?1.5:.1;WP.pend={m,t:Q.jet?.55:.05,tg:WP.tgt}}
function weaponTick(dt){const A=ARMS[kind],F=fwd(),live=playing&&!S.dead;if(WP.kind!=kind){WP.kind=kind;rearm();WP.tgt=null}
  if(S.dead)rearm();if(S.landed&&onPad()&&(WP.gun<A.gun||WP.mis<A.mis)&&playing){rearm();ping();say('Rearmed: '+A.gun+' rounds and '+A.mis+' missiles')}
  for(const t of targets){if(t.dead){t.dead-=dt;if(t.dead<=0){t.dead=0;t.hp=t.H}}t.g.visible=!t.dead||!t.air;if(t.air){t.a+=75/t.r*dt;const x=t.cx+cos(t.a)*t.r,z=t.cz+sin(t.a)*t.r;near3(t.p,x,z);const gy=max(gAt(x,z),gAt(x-sin(t.a)*250,z+cos(t.a)*250));t.y=t.y===undefined?gy+t.h:lerp(t.y,gy+t.h,1-exp(-dt*.25));t.p.y=t.y;t.v.set(-sin(t.a)*75,0,cos(t.a)*75);t.g.rotation.set(0,Math.atan2(-t.v.x,-t.v.z),0);t.g.rotateZ(-.9*min(1,75*75/t.r/9.8/1.1))}else{near3(t.p,t.cx,t.cz);t.p.y=t.h+1.4}
    t.g.position.copy(t.p);if(!t.air)t.g.position.y-=1.5+(t.dead?.6:0);if(!t.air&&t.dead&&rnd()<dt*9)smk(t.p.x,t.p.y+1,t.p.z,WIND.x*2,5,WIND.z*2,5,5,.5);tv.copy(t.p).sub(S.p);t.d=tv.length();t.ang=Math.acos(clamp(tv.dot(F)/t.d,-1,1))}
  // seeker: picks the target nearest the nose, then needs 1.2 s to lock
  WP.hold=max(0,(WP.hold||0)-dt);let c=WP.tgt;if(c&&(c.dead||c.ang>1||c.d>9500))c=null;if(!WP.hold||!c)for(const t of targets)if(!t.dead&&t.ang<.6&&t.d<9000&&(!c||t.ang<c.ang-.09))c=t;if(c!=WP.tgt){WP.tgt=c;WP.lock=0}
  const was=WP.lock;WP.lock=c&&c.ang<.42&&c.d<8000&&live&&!S.landed?min(1,WP.lock+dt/1.2):max(0,WP.lock-dt*2);if(was<1&&WP.lock==1&&WP.mis)ping();
  // cannon
  const want=live&&!S.landed&&(K.KeyJ||WP.touch||WP.pad),fire=want&&WP.gun>0;if(want&&!WP.gun&&!WP.dry){WP.dry=1;say('Cannon empty. Land at the station to rearm')}if(WP.gun)WP.dry=0;
  if(fire){WP.acc+=dt*A.rps;while(WP.acc>=1&&WP.gun>0){WP.acc--;WP.gun--;const b=bul[bi++%BN],m=A.muz[WP.n++%A.muz.length];b.p.set(...m).applyQuaternion(S.q).add(S.p);b.v.copy(F).multiplyScalar(A.mv).add(tv.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(5)).add(S.v);b.p.addScaledVector(b.v,rnd()*dt);b.t=3;b.k=WP.n%3==0;muzF.position.set(...m).add(tv.set(0,0,-.5)).applyQuaternion(S.q).add(S.p)}S.v.addScaledVector(F,-A.kick*dt)}else WP.acc=min(WP.acc,.99);
  if(WP.on!=!!fire){WP.on=!!fire;gunSound(fire)}muzF.quaternion.copy(S.q);muzF.material.opacity=fire&&rnd()<.75?.9:0;muzF.scale.setScalar(.7+rnd()*.7);if(fire&&rnd()<.4)smk(muzF.position.x,muzF.position.y,muzF.position.z,S.v.x*.8,S.v.y*.8,S.v.z*.8,.5,1,.25);
  bul.forEach((b,i)=>{const j=i*6;if(b.t<=0){bC.fill(0,j,j+6);return}b.t-=dt;b.o.copy(b.p);b.v.multiplyScalar(exp(-.28*dt));b.v.y-=9.8*dt;b.p.addScaledVector(b.v,dt);
    for(const t of targets){if(t.dead)continue;tv.copy(t.p).addScaledVector(t.v,0).sub(b.o);const D=V3().subVectors(b.p,b.o),u=clamp(tv.dot(D)/D.lengthSq());if(D.multiplyScalar(u).sub(tv).length()<t.rad){b.t=0;damage(t,1);smk(t.p.x,t.p.y,t.p.z,0,3,0,.7,2.5,.6);break}}
    if(b.t>0&&b.p.y<gAt(b.p.x,b.p.z)){let lo=b.o.clone(),hi=b.p.clone();for(let k=0;k<6;k++){const m=lo.clone().add(hi).multiplyScalar(.5);m.y<gAt(m.x,m.z)?hi=m:lo=m}b.t=0;for(let k=0;k<2;k++)puff(hi.x,hi.y+.4,hi.z,(rnd()-.5)*3,5+rnd()*7,(rnd()-.5)*3,1.1,2.6)}
    const c=b.t>0?(b.k?1:.14):0;bP.set([b.p.x,b.p.y,b.p.z,b.p.x-b.v.x*.014,b.p.y-b.v.y*.014,b.p.z-b.v.z*.014],j);bC.set([7*c,3.6*c,1.1*c,1.5*c,.4*c,.05*c],j)});bG.attributes.position.needsUpdate=bG.attributes.color.needsUpdate=true;
  // missiles: ejected, then motor, then proportional navigation
  WP.doorT-=dt;WP.door+=((WP.doorT>0&&Q.jet?1:0)-WP.door)*(1-exp(-dt*9));if(WP.pend&&(WP.pend.t-=dt)<=0){const{m,tg}=WP.pend,b=A.bay[WP.mis%2];WP.pend=null;WP.q=0;if(live){WP.mis--;m.on=1;m.t=0;m.tg=tg;m.p.set(...b).applyQuaternion(S.q).add(S.p);m.v.copy(S.v).add(tv.set(0,Q.jet?-8:-2,0).applyQuaternion(S.q));m.d.copy(F);m.g.visible=true;noiseHit(1800,1.3,2.4)}}
  for(const m of missiles){if(!m.on)continue;m.t+=dt;const burn=m.t>.38&&m.t<5,t=m.tg;let sp=m.v.length();
    if(burn)m.v.addScaledVector(m.d,(sp<950?260:20)*dt);else if(m.t>5)m.v.multiplyScalar(exp(-.1*dt));if(m.t<=.38)m.v.y-=9.8*dt;
    if(m.t>.45&&t&&!t.dead){const r=V3().subVectors(t.p,m.p),V=V3().subVectors(t.v,m.v),R2=r.lengthSq(),om=r.clone().cross(V).divideScalar(R2),a=V.clone().cross(om).multiplyScalar(4).negate();a.multiplyScalar(-1);const lim=320,l=a.length();if(l>lim)a.multiplyScalar(lim/l);if(m.t<1.4){const w=r.clone().normalize().multiplyScalar(sp).sub(m.v).multiplyScalar(1.8);a.add(w).clampLength(0,lim)}m.v.addScaledVector(a,dt);
      const tt=clamp(-r.dot(V)/V.lengthSq(),0,dt),miss=r.addScaledVector(V,tt).length();if(miss<t.rad+3){damage(t,99);m.on=0}}
    sp=m.v.length();m.d.lerp(tv.copy(m.v).divideScalar(sp),m.t<.5?0:1-exp(-dt*9)).normalize();const o=m.p.clone();m.p.addScaledVector(m.v,dt);if(burn)for(let k=0;k<4;k++){const u=k/4;smk(lerp(o.x,m.p.x,u)-m.d.x*2,lerp(o.y,m.p.y,u)-m.d.y*2,lerp(o.z,m.p.z,u)-m.d.z*2,rnd()-.5,rnd()-.5,rnd()-.5,2.6,2.3,.5)}
    if(m.on&&(m.p.y<gAt(m.p.x,m.p.z)||m.t>16)){m.on=0;if(m.t<=16){m.p.y+=1;blast(m.p,6)}}m.g.visible=!!m.on;m.g.position.copy(m.p);m.g.quaternion.setFromUnitVectors(V3(0,0,-1),m.d);m.f.visible=burn;m.f.scale.setScalar(.8+rnd()*.5)}
  for(const b of blasts){b.t+=dt;const u=b.t/.5;b.m.visible=u<1;b.m.scale.setScalar(b.s*(.3+1.3*sqrt(min(u,1))));b.m.material.opacity=max(0,1-u)**1.5}
  for(let i=0;i<SMN;i++){const v=smV[i];if(v[3]<=0){smA[i*2]=0;continue}v[3]-=dt;const u=1-v[3]/v[4],d=exp(-dt*1.2);v[0]*=d;v[1]=v[1]*d;v[2]*=d;smP[i*3]+=(v[0]+WIND.x*.3*u)*dt;smP[i*3+1]+=v[1]*dt;smP[i*3+2]+=(v[2]+WIND.z*.3*u)*dt;smA[i*2]=v[6]*(1-u)*min(1,u*12+.3);smA[i*2+1]=v[5]*(.6+2.4*sqrt(u))}smG.attributes.position.needsUpdate=smG.attributes.aA.needsUpdate=true}
function shiftWorld(k,o){for(let i=0;i<SMN;i++)smP[i*3+k]+=o;const c='xyz'[k];for(const b of bul){b.p[c]+=o;b.o[c]+=o}for(const m of missiles)m.p[c]+=o;for(const t of targets)t.p[c]+=o;for(const b of blasts)b.m.position[c]+=o}
function armsHud(g,w,h,pr){const A=ARMS[kind],t=WP.tgt;g.textAlign='center';g.font='600 16px "Saira Semi Condensed",sans-serif';g.fillStyle=WP.gun?'#fff6ea':'#ffb08a';g.fillText('Cannon '+WP.gun,w/2-62,h-24);g.fillStyle=WP.mis?'#fff6ea':'#ffb08a';g.fillText('Missiles '+WP.mis,w/2+62,h-24);if(S.landed||!t)return;
  const q=pr(t.p);if(!q.f)return;const lk=WP.lock==1,c=lk?'#ff8a5c':'#b9f7a8',s=clamp(9000/t.d,13,60);g.strokeStyle=g.fillStyle=c;g.lineWidth=2;g.beginPath();for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(q.x+a*s,q.y+b*s*.55);g.lineTo(q.x+a*s,q.y+b*s);g.lineTo(q.x+a*s*.55,q.y+b*s)}g.stroke();if(WP.lock>0){g.beginPath();g.arc(q.x,q.y,s*1.55,-PI/2,-PI/2+WP.lock*2*PI);g.stroke()}
  g.font='500 14px "Saira Semi Condensed",sans-serif';g.fillText(t.name+'  '+(t.d/1000).toFixed(1)+' km',q.x,q.y+s*1.55+15);if(lk)g.fillText(WP.mis?'Locked':'Locked, no missiles',q.x,q.y-s*1.55-12);
  if(t.d<2200){const T=t.d/A.mv*(1+.14*t.d/A.mv),P=S.p.clone().addScaledVector(fwd(),t.d).addScaledVector(S.v,T).addScaledVector(t.v,-T);P.y-=4.9*T*T;const u=pr(P);if(u.f){const hot=hypot(u.x-q.x,u.y-q.y)<16;g.strokeStyle=g.fillStyle=hot?'#ff8a5c':'#b9f7a8';g.beginPath();g.arc(u.x,u.y,15,0,7);g.stroke();g.beginPath();g.arc(u.x,u.y,2.2,0,7);g.fill()}}g.strokeStyle=g.fillStyle='#fff6ea'}

/* ---------- Time of day ---------- */""")
r("flareTick(dt);mix()}","flareTick(dt);weaponTick(dt);mix()}")
r("for(let i=0;i<FN;i++)fP[i*3+k]+=o}}","for(let i=0;i<FN;i++)fP[i*3+k]+=o;shiftWorld(k,o)}}")
r("  let B=null,bd=1e9;for(const m of masts)","  armsHud(g,w,h,pr);\n  let B=null,bd=1e9;for(const m of masts)")
r("if(e.code=='KeyX')popFlares()","if(e.code=='KeyX')popFlares();if(e.code=='KeyK')launch();if(e.code=='KeyL')nextTgt()")
r("[4,popFlares]]","[4,popFlares],[1,launch],[12,nextTgt]]");r("(g&&g.buttons[1].pressed)?1:0;","(g&&g.buttons[13].pressed)?1:0;WP.pad=g&&g.buttons[11].pressed;")
r("<dt>X</dt><dd>Drop flares</dd>","<dt>J</dt><dd>Hold to fire the cannon</dd>\n<dt>K</dt><dd>Fire a missile at the locked target</dd>\n<dt>L</dt><dd>Next target</dd>\n<dt>X</dt><dd>Drop flares</dd>")
r('<button id="fold">Fold wings</button>','<button id="fold">Fold wings</button><button id="tgun" class="arm">Cannon</button><button id="tmis" class="arm">Missile</button>')
r("#stick i,#pow i{",".arm{position:fixed;right:104px;background:#0d2f3399;border:0;border-radius:6px;padding:0 14px;touch-action:none;min-height:44px}#tgun{bottom:82px}#tmis{bottom:138px}\n#stick i,#pow i{")
r("const swap=()=>","$('tgun').onpointerdown=e=>{WP.touch=1;$('tgun').setPointerCapture(e.pointerId)};$('tgun').onpointerup=$('tgun').onpointercancel=()=>WP.touch=0;$('tmis').onclick=launch;\nconst swap=()=>")
r("window.SW={popFlares,","window.SW={WP,targets,missiles,launch,blasts,")
r("Saltwind is a 3D flight simulator game.","Saltwind is a 3D flight simulator game with a cannon, guided missiles and practice targets.")
open('index.html','w').write(s)
q=open('q1.cjs').read();h=q[q.index('const {S,ST,K}'):q.index('const o={};run(2)')]
eye="const eye=(p,t,f)=>{const c=SW.cam;c.position.copy(p);c.up.set(0,1,0);c.lookAt(t);c.fov=f;c.near=.2;c.updateProjectionMatrix();c.updateMatrixWorld();SW.U.uCam.value.copy(p)};const {WP,targets}=SW;const V=S.p.constructor;const aim=(t,d,up)=>{SW.advance(1/60);const a=t.v.lengthSq()?t.v.clone().normalize():new V(0,0,-1);S.p.copy(t.p).addScaledVector(a,-d);S.p.y+=up;S.v.copy(a).multiplyScalar(t.air?110:140);S.landed=false;S.dead=0;S.mode=0;S.hm=0;S.w.set(0,0,0);const L=t.p.clone().sub(S.p).normalize();S.q.setFromUnitVectors(new V(0,0,-1),L)};"
def T(n,sh): open(n,'w').write("require('./test.cjs')(["+",\n".join("['%s',()=>{%s%s%s}]"%(a,h,eye,b) for a,b in sh)+"]);")
for k in('f35','sirocco'):
  T('w_%s.cjs'%k,[('w1_'+k,"SW.go();SW.setKind('%s');run(.2);const t=targets[1];aim(t,600,0);SW.look.on=true;let n=0;const o={n:targets.length};while(WP.hits<1&&n++<600){const P=t.p.clone().sub(S.p),T=P.length()/950;const L=t.p.clone().addScaledVector(t.v,T).addScaledVector(S.v,-T);L.y+=4.9*T*T;L.sub(S.p).normalize();S.q.setFromUnitVectors(new V(0,0,-1),L);K.KeyJ=1;SW.advance(1/60);if(n==25){break}}return {...o,gun:WP.gun,hp:t.hp,d:t.d,hits:WP.hits}"%k),
  ('w2_'+k,"const t=targets[1];let n=0;while(WP.hits<1&&n++<500){const T=t.p.distanceTo(S.p)/950;const L=t.p.clone().addScaledVector(t.v,T).addScaledVector(S.v,-T);L.y+=4.9*T*T;L.sub(S.p).normalize();S.q.setFromUnitVectors(new V(0,0,-1),L);K.KeyJ=1;SW.advance(1/60)}K.KeyJ=0;run(.12);return{gun:WP.gun,hits:WP.hits,msg:msg()}"),
  ('w3_'+k,"const t=targets[7];aim(t,3500,900);let n=0;while(WP.lock<1&&n++<300){SW.advance(1/60);if(WP.tgt!=t)WP.tgt=t,WP.hold=5}const h0=WP.hits;SW.launch();run(.75);WP._h=h0;eye(new V(-7,-3.5,-3).applyQuaternion(S.q).add(S.p),S.p,50);return{lock:WP.lock,d:t.d,mis:WP.mis,door:WP.door,on:SW.missiles.map(m=>m.on)}"),
  ('w4_'+k,"run(1.6);return{sp:SW.missiles.map(m=>m.v.length()|0)}"),
  ('w5_'+k,"let n=0;while(WP.hits==WP._h&&n++<900)SW.advance(1/60);run(.2);const t=targets[7];const p=t.p.clone();p.x+=40;p.y+=22;p.z+=50;eye(p,t.p,45);return{t:n/60,hits:WP.hits,msg:msg()}"),
  ('w6_'+k,"const t=targets[2];let n=0;aim(t,3000,60);WP.tgt=t;WP.hold=9;while(WP.lock<1&&n++<300)SW.advance(1/60);const h0=WP.hits;SW.launch();n=0;let mn=1e9;while(WP.hits==h0&&n++<900){SW.advance(1/60);for(const m of SW.missiles)if(m.on)mn=Math.min(mn,m.p.distanceTo(t.p))}over(1);K.ArrowDown=1;n=0;const after=WP.mis;while(!S.landed&&n++<900)SW.advance(1/60);run(.2);K.ArrowDown=0;const u=targets[3];const p=u.p.clone();p.x+=9;p.y+=5;p.z+=9;eye(p,u.p,45);return{air:WP.hits-h0,mn,after,rearm:[WP.gun,WP.mis],msg:msg()}")])
