import re
s=open('index.v8.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ================= Sirocco: seamless hull, one-piece glass
cut("const hull2T=canv(","const wingT=canv(",r"""const hull2T=canv(2048,1024,g=>{const q=g.createLinearGradient(0,0,2048,0);q.addColorStop(0,'#59626b');q.addColorStop(.1,'#99a1a8');q.addColorStop(.26,'#ccd0d4');q.addColorStop(1,'#bcc2c7');g.fillStyle=q;g.fillRect(0,0,2048,1024);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'70,78,88'},${rnd()*.035})`;g.fillRect(rnd()*2048,rnd()*1024,120+rnd()*500,1)}
  const seam=(x,b)=>{g.strokeStyle='rgba(58,66,74,.55)';g.lineWidth=1.6;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+b,170,x+b,340,x,512);g.bezierCurveTo(x+b,680,x+b,850,x,1024);g.stroke()};for(const[x,b]of[[430,60],[900,40],[1420,-50],[1800,-70]])seam(x,b);
  g.strokeStyle='#b9683a';g.lineWidth=5;for(const y of[36,476,548,988]){g.beginPath();g.moveTo(330,y);g.bezierCurveTo(900,y+(y%512<256?16:-16),1500,y,2048,y);g.stroke()}
  g.fillStyle='#3b444c';g.textAlign='center';g.font='600 40px "Saira Condensed",sans-serif';for(const y of[640,925])g.fillText('S-12',1290,y)});
""")
cut("const hullS=add(body2,","pilot(body2,",r"""const mSil=mat(0xc3c8cc,.24,.86),hullS=add(body2,hullGeo([[-7,-.03,.05,-.035,.1,-.05,.05,-.08,-.09],[-6.4,.11,.28,.075,.56,-.04,.28,-.19,-.21],[-5.2,.34,.68,.26,1.24,-.02,.68,-.4,-.43],[-3.6,.57,1.02,.45,1.9,.01,1.12,-.55,-.6],[-1.6,.82,1.25,.65,2.28,.06,1.4,-.62,-.68],[.4,.87,1.2,.7,2.2,.1,1.32,-.58,-.64],[2.4,.72,.92,.58,1.62,.15,.98,-.4,-.45],[4.2,.5,.55,.41,.95,.19,.5,-.12,-.16],[5.6,.3,.16,.27,.34,.21,.16,.12,.1]]),mHull2);
const mGlass2=new THREE.MeshPhysicalMaterial({color:0x0a1216,roughness:.02,metalness:.35,transparent:true,opacity:.58,clearcoat:1,clearcoatRoughness:.02,iridescence:.7,iridescenceIOR:1.5,depthWrite:false});
const canP=new THREE.Group();canP.position.set(0,.8,.9);body2.add(canP);const canG=new THREE.Group();canG.position.set(0,-.8,-.9);canP.add(canG);
const glass2=add(canG,loft([[-5.7,.05,.03,.2,2],[-4.9,.54,.36,.3,2],[-3.8,.9,.72,.42,2],[-2.5,1.0,.9,.54,2],[-1.1,.82,.72,.64,2],[.2,.46,.38,.72,2],[1.2,.08,.06,.8,2]],56),mGlass2);glass2.castShadow=false;glass2.renderOrder=20; // one seamless teardrop, no frame
""")
cut("add(tur,new THREE.SphereGeometry(.29","const rams=[]","""add(tur,new THREE.SphereGeometry(.3,32,22),mGlassD,0,-.12,0);const lensM=new THREE.MeshBasicMaterial({color:new THREE.Color(.5,.1,.04)});add(tur,new THREE.SphereGeometry(.06,16,12),lensM,0,-.14,-.262);
""")
cut("  const sh=add(body2,hullGeo([[-2.2,","  lamp(body2,q*2.28,.1,-.2",r"""  // everything is a soft, blended form: shoulder, inlet, exhaust, pod
  add(body2,hullGeo([[-2.8,.02,.05,.01,.1,0,.05,-.02,-.03],[-1.7,.27,.3,.21,.52,0,.32,-.2,-.24],[-.4,.38,.36,.3,.64,0,.38,-.26,-.3],[1.1,.26,.28,.2,.48,0,.3,-.18,-.22],[2.8,.02,.05,.015,.1,0,.05,-.02,-.03]]),mSil,q*1.72,.5,0).rotation.z=-q*.08;
  const jn=add(body2,new THREE.SphereGeometry(1,28,20),mGlassD,q*2.1,.52,-.5);jn.scale.set(.3,.27,.62);
  const it=add(body2,new THREE.SphereGeometry(1,28,18),mGlassD,q*1.38,.3,-3.35);it.scale.set(.22,.13,.95);it.rotation.y=q*.3;
  add(body2,loft([[2,.05,.04,.5,2],[2.8,.27,.17,.46,2],[3.8,.33,.2,.38,2],[4.7,.27,.13,.32,2]],36),mSil,q*.72,0,0);const ex=noMask(add(body2,new THREE.CircleGeometry(1,28),mHot,q*.72,.32,4.68));ex.scale.set(.23,.1,1);
  const py=add(body2,new THREE.SphereGeometry(1,20,16),mSil,q*1.45,-.62,-.5);py.scale.set(.07,.3,.75);const pc=new THREE.CapsuleGeometry(.27,1.9,14,28);pc.rotateX(PI/2);add(body2,pc,mSil,q*1.45,-.92,-.5);const pn2=new THREE.SphereGeometry(.262,24,16);add(body2,pn2,mGlassD,q*1.45,-.92,-1.5);
""")
r("flush(body2,hullS,q,.07,-5.0,.8,.07)","flush(body2,hullS,q,.05,-4.3,1.5,.03);flush(body2,hullS,q,.16,3.1,1.3,.03)")
cut("  for(const[z,o]of[[1.5,.62],[-2.35,.62]])","  return rd});","")
r(".55,[q*.85,1.72,.17],.32,.05,mGun,rd)",".55,[q*.85,1.72,.17],.32,.05,mSil,rd)")
r("add(body2,new THREE.BoxGeometry(.2,.22,.9),mGun,q*.38,-.27,-4.7)}","{const b=add(body2,new THREE.SphereGeometry(1,22,16),mSil,q*.36,-.3,-4.7);b.scale.set(.14,.13,.85)}}")
r("-1.05,.45),.12,mGun);tube(g","-1.05,.45),.12,mSil);tube(g");r("const d=add(g,new THREE.BoxGeometry(.05,.8,.62),mGun,x*.28+o*.16+(o?0:.2),-.5,.2);d.rotation.z=o*.35;return g","const d=add(g,new THREE.SphereGeometry(1,22,16),mSil,x*.28+o*.16,-.45,.22);d.scale.set(.09,.5,.3);d.rotation.z=o*.35;return g")
r("the Sirocco, an armoured silver ornithopter","the Sirocco, a smooth silver ornithopter",2)
# ================= dry world, city site, mining fields
r("h=lerp(h,-10+pn(u,v,32,18)*5,lake);","h=lerp(h,3.4+pn(u,v,32,18)*1.6,lake);");r("  out[0]=h;out[1]=m;\n}","  out[0]=max(h,1.5);out[1]=m;\n}")
r("['Brine shore',(h,r,g)=>h>1&&h<7&&g<.25]","['Salt pan',(h,r,g)=>h>1&&h<7&&g<.25]");r("canyons and turquoise brine lakes under a ringed planet","canyons and white salt pans under a ringed planet, with a round walled city to fly through and land in, and giant mining dredges")
r("towns=[],groves=[],solids=[],station=","towns=[],groves=[],solids=[],fields=[],city={x:0,z:0,y:0,name:'Meridane'},plan=[],station=")
r("  // Towns stand on level ground","""  // Meridane needs a wide, rock-free floor; the dredges need open sand
  const flat=(R0,R1,x,z,y,k)=>{const n=R1/CELL|0,ti=x/CELL|0,tj=z/CELL|0;for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){const i=((tj+b)&N-1)*N+((ti+a)&N-1),f=ss(R0,R1,hypot(a,b)*CELL);H[i]=lerp(lerp(H[i],y,k),H[i],f);ROCK[i]*=f}};
  const site=(R,ok)=>{let bs=1e9,o=null;for(let n=0;n<7000;n++){const x=rnd()*P,z=rnd()*P;if(!ok(x,z))continue;let lo=1e9,hi=-1e9,rk=0,sm=0;for(let a=0;a<27;a++){const d=R*(.35+.325*(a%3)),X=x+cos(a*.7)*d,Z=z+sin(a*.7)*d,i=(floor(Z/CELL)&N-1)*N+(floor(X/CELL)&N-1),h=H[i];lo=min(lo,h);hi=max(hi,h);sm+=h;rk+=ROCK[i]>.05}const c=hi-lo+rk*30;if(c<bs){bs=c;o={x,z,y:sm/27}}}return o};
  const sd0=(x,z)=>hypot(wrap(x-station.x),wrap(z-station.z));Object.assign(city,site(1000,(x,z)=>sd0(x,z)>2300&&sd0(x,z)<4200));city.x=Math.round(city.x/CELL)*CELL;city.z=Math.round(city.z/CELL)*CELL;flat(690,1180,city.x,city.z,city.y,1);
  for(let n=0;n<2;n++){const f=site(520,(x,z)=>{const c=hypot(wrap(x-city.x),wrap(z-city.z));return c>1900&&c<(n?7000:3600)&&sd0(x,z)>1200&&far(fields,x,z,3000)});if(f){fields.push(f);flat(430,760,f.x,f.z,f.y,.86)}}
  cityPlan();const nearBig=(x,z)=>hypot(wrap(x-city.x),wrap(z-city.z))<1500||!far(fields,x,z,950);
  // Towns stand on level ground""")
r("  const sd0=","  const sd0=",1)
r("async function buildWorld(){\n","""/* Meridane, a round city: four gate arches, avenues on the axes, towers falling away from a central plaza */
function cityPlan(){let sd=91;const q=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  for(let k=0;k<2600&&plan.length<330;k++){const R=158+q()*418,a=q()*2*PI,x=cos(a)*R,z=sin(a)*R,w=9+q()*13,f=(R-158)/418,t=q(),ty=t<.5?0:t<.78?1:2;if(min(abs(x),abs(z))<44+w||abs(R-338)<17+w||R>572-w||plan.some(b=>hypot(b.x-x,b.z-z)<(b.w+w)*1.06))continue;
    plan.push({x,z,w,ty,a:q()*PI,c:q(),h:ty==2?w*(.9+q()*.5):(lerp(150,34,f**.8))*(.55+q()*.75)*(ty?.62:1)})}
  const S=(x,z,r,y,b)=>solids.push({x:city.x+x,z:city.z+z,r,y:city.y+y,b:b===undefined?undefined:city.y+b,m:'You hit a building in Meridane'});
  for(const b of plan)S(b.x,b.z,b.w,b.h+3);
  for(let k=0;k<280;k++){const a=k*PI/140,x=cos(a)*600,z=sin(a)*600;if(min(abs(x),abs(z))>54)S(x,z,8,46)}
  for(let g=0;g<4;g++){const c=[1,0,-1,0][g],d=[0,1,0,-1][g];for(const R of[262,430])for(let k=-5;k<=5;k++)S(c*R+d*k*9,d*R+c*k*9,5.5,90,78);
    for(let k=0;k<=24;k++){const t=k/24*PI,u=cos(t)*60,y=sin(t)*122;S(c*600-d*u,d*600+c*u,8,y+9,y-9)}
    const e=PI/4+g*PI/2;for(let k=0;k<=16;k++){const t=k/16,R=lerp(124,30,t**.7);S(cos(e)*R,sin(e)*R,5.5,t*262+11,t*262-11)}}
  for(let k=0;k<14;k++)S(cos(k*.449)*30,sin(k*.449)*30,6,270,252);S(0,0,4,336,268)}
async function buildWorld(){
""")
r("const x=rnd()*P,z=rnd()*P,h=hAt(x,z);if(h<8||at(ROCK","const x=rnd()*P,z=rnd()*P,h=hAt(x,z);if(h<8||nearBig(x,z)||at(ROCK")
r("if(h<14||at(ROCK","if(h<14||nearBig(x,z)||at(ROCK");r("if(h<4||r>.02||!far(towns","if(h<4||r>.02||nearBig(x,z)||!far(towns")
r("if(!far(masts,x,z,2300)||","if(!far(masts,x,z,2300)||nearBig(x,z)||")
r("  CAST.set(H);","  CAST.set(H);\n  for(const b of plan){const n=b.w*.72/CELL|0;for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const k=(((city.z+b.z)/CELL+j|0)&N-1)*N+(((city.x+b.x)/CELL+i|0)&N-1);CAST[k]=max(CAST[k],city.y+b.h)}}")
r("clamp(H[j*N+i],-30,60)","clamp(H[j*N+i],-30,1000)")
# man-made walls read their shadow a little way out from the surface
r("float g=texture2D(uD,(vW.xz/${CELL}.+.5)/TN).r*51.;float lh=texture2D(uN,(vW.xz/${CELL}.+.5)/TN).w;","vec2 sp=(vW.xz+(ROCKY==1?vec2(0.):normalize(n.xz+1e-5)*15.*smoothstep(.1,.5,length(n.xz))))/${CELL}.+.5;float g=texture2D(uD,sp/TN).r*51.;float lh=texture2D(uN,sp/TN).w;")
# pads
r("return d<35?station.y+1.7:gAt(x,z)}","return d<35?station.y+1.7:hypot(wrap(x-city.x),wrap(z-city.z))<64?city.y+1.7:gAt(x,z)}")
r("const onPad=()=>hypot(wrap(S.p.x-station.x),wrap(S.p.z-station.z))<36;","const onPad=()=>hypot(wrap(S.p.x-station.x),wrap(S.p.z-station.z))<36||hypot(wrap(S.p.x-city.x),wrap(S.p.z-city.z))<64;")
r("if(hypot(wrap(S.p.x-station.x),wrap(S.p.z-station.z))<36)n.set(0,1,0)","if(onPad())n.set(0,1,0)")
r("Land at the station to rearm","Land at the station or in Meridane to rearm",2)
r("if(S.p.y<o.y&&hypot(","if(S.p.y<o.y&&(o.b===undefined||S.p.y>o.b)&&hypot(")
r("  for(const L of[towns,groves])for(const o of L)if(!o.seen","""  if(!city.seen&&playing&&hypot(wrap(S.p.x-city.x),wrap(S.p.z-city.z))<1300){city.seen=true;say('Meridane. Fly in through a gate and land on the plaza')}
  for(const L of[towns,groves])for(const o of L)if(!o.seen""")
r("if(h<3||hypot(...slope(x,z))>.16","if(h<3||hypot(wrap(x-city.x),wrap(z-city.z))<900||hypot(...slope(x,z))>.16")
# ================= geometry
r("  // town: tall slotted wind towers",r"""  buildCity(plain,C,{teal,dk,bone});buildDredge(plain,C,{teal,dk,bone});
  // town: tall slotted wind towers""")
r("/* ---------- Aircraft ---------- */",r"""function buildCity(plain,C,{teal,dk,bone}){const G=[],rose=[.60,.44,.34],sand=[.70,.57,.45],pale=[.76,.69,.60],cop=[.50,.25,.13],win=[2.9,1.95,1.3];let sd=5;const q=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const put=(g,col)=>{G.push(paint(g,...col));return g},box=(w,h,d,x,y,z,a,col)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateY(a);g.translate(x,y+h/2,z);put(g,col)},cyl=(a,b,h,x,y,z,col,n=14)=>G.push(C(a,b,h,x,y,z,col,n));
  const lathe=(P,x,z,col,n=16)=>{const g=new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(...p)),n);g.translate(x,0,z);put(g,col)};
  for(const b of plan){const{x,z,w,h}=b,col=b.c<.4?rose:b.c<.75?sand:pale;
    if(b.ty==0){lathe([[w,-3],[w*.86,h*.12],[w*.60,h*.5],[w*.52,h*.78],[w*.72,h*.9],[w*.66,h*.93]],x,z,col);lathe([[w*.66,h*.93],[w*.42,h*.965],[w*.08,h],[.01,h+1]],x,z,b.c<.5?teal:cop);cyl(.18,.3,10+q()*14,x,h,z,dk,5);
      for(let k=0;k<5;k++){const a=b.a+k*PI*.4;for(let j=0;j<3;j++){if(q()<.35)continue;const y=h*(.16+j*.2),rr=w*lerp(.84,.53,(y/h-.12)/.66);box(.5,h*.11,1.3,x+cos(a)*rr,y,z-sin(a)*rr,a,win)}}
      for(let k=0;k<4;k++){const a=b.a+k*PI/2+.4,g=new THREE.BoxGeometry(1.4,h*.72,w*.16);g.translate(w*.72,h*.36,0);g.rotateY(a);g.translate(x,0,z);put(g,col)}}
    else if(b.ty==1){let y=-2,R=w;const n=3+(b.c*3|0);for(let k=0;k<n;k++){const e=(h+2)/n*(1.25-k*.5/n);cyl(R*.97,R,e,x,y,z,col,18);cyl(R*1.05,R*1.05,1,x,y+e-1,z,k%2?teal:pale,18);for(let j=0;j<7;j++)if(q()<.6){const a=q()*6.28;box(.5,2.2,1.5,x+cos(a)*R*.975,y+e*.4,z-sin(a)*R*.975,a,win)}y+=e;R*=.8}const g=new THREE.SphereGeometry(R*.95,18,8,0,2*PI,0,PI/2);g.translate(x,y,z);put(g,cop)}
    else{const g=new THREE.SphereGeometry(w,26,10,0,2*PI,0,PI/2);g.scale(1,h/w*.8,1);g.translate(x,h*.2,z);put(g,b.c<.5?teal:pale);cyl(w*1.02,w*1.06,h*.24+2,x,-2,z,col,26);for(let k=0;k<8;k++){const a=k*PI/4;box(1.6,h*.42+2,2,x+cos(a)*w*1.02,-1,z-sin(a)*w*1.02,a,sand)}}}
  // the wall leans inward and carries a lit walkway
  for(let k=0;k<96;k++){const a=(k+.5)*PI/48,x=cos(a)*600,z=sin(a)*600;if(min(abs(x),abs(z))<62)continue;const g=new THREE.BoxGeometry(13,48,40.5);g.rotateZ(.1);g.translate(600,20,0);g.rotateY(-a);put(g,k%2?rose:sand);const t=new THREE.BoxGeometry(17,3,40.5);t.translate(597,44,0);t.rotateY(-a);put(t,teal);if(k%3==0){const f=new THREE.CylinderGeometry(5,9,66,8);f.translate(602,30,0);f.rotateY(-a);put(f,pale);const l=new THREE.BoxGeometry(2,4,2);l.translate(602,65,0);l.rotateY(-a);put(l,win)}}
  class Gate extends THREE.Curve{getPoint(t,o=V3()){const a=PI*t;return o.set(0,sin(a)*122-6*(1-sin(a)),cos(a)*60)}}
  for(let g=0;g<4;g++){const rot=-g*PI/2,T=(m,col)=>{m.rotateY(rot);put(m,col)};
    const a=new THREE.TubeGeometry(new Gate(),40,8,10);a.scale(1.5,1,1);a.translate(600,0,0);T(a,pale);const i2=new THREE.TubeGeometry(new Gate(),40,1,6);i2.scale(1,.925,.86);i2.translate(588,0,0);T(i2,win);
    for(const R of[262,430]){const b=new THREE.BoxGeometry(9,4,100);b.translate(R,84,0);T(b,sand);const u=new THREE.TorusGeometry(46,2.4,8,24,PI);u.rotateY(PI/2);u.scale(1,.32,1);u.translate(R,68,0);T(u,cop);for(const q1 of[-1,1]){const p=new THREE.CylinderGeometry(4,6.5,96,10);p.translate(R,45,q1*51);T(p,pale);const l=new THREE.BoxGeometry(.6,.6,96);l.translate(R+q1*4.6,86.6,0);T(l,win)}}
    for(let k=0;k<14;k++)for(const q1 of[-1,1]){const l=new THREE.CylinderGeometry(.22,.4,7,6);l.translate(90+k*36,3.4,q1*32);T(l,dk);const e=new THREE.SphereGeometry(.75,8,6);e.translate(90+k*36,7.4,q1*32);T(e,win)}
    // plaza legs: four ribs rise from between the avenues to a high ring
    class Leg extends THREE.Curve{getPoint(t,o=V3()){const R=lerp(124,30,t**.7),e=PI/4;return o.set(cos(e)*R,t*262-4,sin(e)*R)}}const lg=new THREE.TubeGeometry(new Leg(),30,5,10);T(lg,pale);const li=new THREE.TubeGeometry(new Leg(),30,.7,5);li.scale(.955,1,.955);T(li,win)}
  const rg=new THREE.TorusGeometry(30,5,12,48);rg.rotateX(PI/2);rg.translate(0,260,0);put(rg,teal);const r2=new THREE.TorusGeometry(24.8,.7,6,48);r2.rotateX(PI/2);r2.translate(0,257,0);put(r2,win);
  for(let k=0;k<3;k++){const g=new THREE.CylinderGeometry(.5,.5,30,6);g.rotateZ(PI/2);g.translate(15,262,0);g.rotateY(k*2.094);put(g,dk)}cyl(.6,3.4,72,0,262,0,pale,10);{const g=new THREE.SphereGeometry(2.4,14,10);g.translate(0,335,0);put(g,[1.5,9,8])}
  // plaza
  cyl(64,68,3,0,-1.4,0,[.44,.37,.32],64);cyl(55,55,.12,0,1.6,0,[.17,.15,.14],64);{const g=new THREE.RingGeometry(40,41.6,72);g.rotateX(-PI/2);g.translate(0,1.8,0);put(g,[.8,.76,.66]);const p=new THREE.RingGeometry(13,14.4,56);p.rotateX(-PI/2);p.translate(0,1.8,0);put(p,[.8,.76,.66])}
  for(const w of[-1,1])box(1.6,.05,15,w*3.2,1.76,0,w*.45,[.8,.76,.66]);for(let k=0;k<24;k++)cyl(.4,.5,.9,cos(k*PI/12)*60,1.6,sin(k*PI/12)*60,k%2?[8,4,1.6]:[1.5,7,6.5],6);
  inst(merge(G),plain,[city])}
/* ---------- Fulgur dredge: a hull slung between two open wheels, 64 m tall. It digs up lightning glass. ---------- */
const dredges=[];let drW,drB,drD,drShadow;
function buildDredge(plain,C,{teal,dk,bone}){const och=[.44,.21,.10],rust=[.27,.13,.08],gls=[.12,.55,.48],win=[2.9,1.95,1.3];
  const pt=(G,g,c)=>G.push(paint(g,...c)),W=[],B=[],D=[];
  for(const x of[-3,3]){const t=new THREE.TorusGeometry(30,1.7,10,64);t.rotateY(PI/2);t.translate(x,0,0);pt(W,t,dk)}
  for(let k=0;k<30;k++){const a=k*PI/15,g=new THREE.BoxGeometry(9,2.6,1);g.translate(0,31,0);g.rotateX(a);pt(W,g,rust)}
  for(let k=0;k<12;k++)for(const x of[-1,1]){const g=new THREE.CylinderGeometry(.5,.9,28,7);g.translate(0,15,0);g.rotateZ(-x*.09);g.rotateX(k*PI/6+(x>0?.26:0));pt(W,g,och)}
  {const h=new THREE.CylinderGeometry(4.6,4.6,9,20);h.rotateZ(PI/2);pt(W,h,teal)}
  const L=(S,col,n=28)=>pt(B,loft(S,n),col);
  L([[-46,9,4,40,2.6],[-34,15,9,41,2.8],[-10,18,12.5,40,3],[20,18,12,41,3],[42,14,9,42,2.8],[56,7,5,43,2.4]],och);L([[-40,8,2.5,28.5,2.6],[-20,12,4,27,2.8],[24,12,4,27.5,2.8],[46,7,2.5,31,2.4]],dk);
  L([[-52,5,2.6,48,2.2],[-44,8,4.6,50,2.4],[-32,8.4,4.8,51,2.4],[-24,5,2.6,50,2.2]],bone);for(let k=-3;k<=3;k++){const g=new THREE.BoxGeometry(1.7,1.8,.5);g.translate(k*2.2,50.4,-47.6+abs(k)*.85);pt(B,g,win)}
  for(const z of[-10,8,26]){const g=new THREE.SphereGeometry(8.4,26,14,0,2*PI,0,PI/2);g.scale(1,1.25,1);g.translate(0,51,z);pt(B,g,gls);const r1=new THREE.TorusGeometry(8.6,.7,8,30);r1.rotateX(PI/2);r1.translate(0,51.4,z);pt(B,r1,teal);const e=new THREE.TorusGeometry(8.75,.22,6,30);e.rotateX(PI/2);e.translate(0,53.4,z);pt(B,e,[1.4,5.5,5])}
  {const g=new THREE.CylinderGeometry(3,3,54,14);g.rotateZ(PI/2);g.translate(0,32,0);pt(B,g,dk)}
  const bar=(a,b,r0,r1,c,n=8)=>{const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r1,r0,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.clone().normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());pt(B,g,c)};
  for(const q of[-1,1]){bar(V3(q*11,40,-38),V3(q*21,11,-92),2.6,1.8,och);bar(V3(q*9,30,-34),V3(q*21,11,-92),1.5,1.2,dk);bar(V3(q*8,52,-30),V3(q*18,20,-78),.4,.4,dk,5);for(let k=1;k<6;k++){const t=k/6;bar(V3(q*lerp(11,21,t),lerp(40,11,t),lerp(-38,-92,t)),V3(q*lerp(9,21,t),lerp(30,11,t),lerp(-34,-92,t)),.5,.5,rust,5)}
    // tail wheels
    const t=new THREE.TorusGeometry(10.5,2.2,10,36);t.rotateY(PI/2);t.translate(q*13,12.7,62);pt(B,t,dk);for(let k=0;k<6;k++){const g=new THREE.CylinderGeometry(.5,.5,20,6);g.rotateX(k*PI/6);g.translate(q*13,12.7,62);pt(B,g,och)}bar(V3(q*10,38,40),V3(q*13,12.7,62),1.6,1.6,rust);
    for(let k=0;k<9;k++){const g=new THREE.BoxGeometry(.5,1.2,1.8);g.translate(q*18.1,43+(k%2)*2.6,-20+k*6);pt(B,g,win)}}
  bar(V3(0,30,-34),V3(0,14,-84),4,3,rust,6);bar(V3(0,45,50),V3(0,62,96),4.2,3,och,12);bar(V3(0,62,96),V3(0,50,104),3.2,3.8,dk,12);bar(V3(0,56,20),V3(0,96,20),.8,.3,dk,6);{const g=new THREE.SphereGeometry(.9,10,8);g.translate(0,96.5,20);pt(B,g,[9,1.4,.6])}
  {const h=new THREE.CylinderGeometry(7.5,7.5,42,24);h.rotateZ(PI/2);pt(D,h,rust);for(let k=0;k<12;k++)for(let j=0;j<7;j++){const g=new THREE.ConeGeometry(1.3,4.6,5);g.translate(-18+j*6,9.2,0);g.rotateX(k*PI/6+j*.24);pt(D,g,dk)}}
  for(const f of fields)dredges.push({f,a:rnd()*6,x:0,y:0,z:0,p:0,s:[]});if(!dredges.length)return;const I=n=>Array.from({length:n},()=>({x:0,y:0,z:0}));
  drB=inst(merge(B),plain,I(dredges.length));drW=inst(merge(W),plain,I(dredges.length*2));drD=inst(merge(D),plain,I(dredges.length));
  for(const d of dredges)for(const[x,z,r,b,t]of[[0,-20,20,16,60],[0,15,20,16,62],[0,46,14,14,58],[-27,0,18,-5,64],[27,0,18,-5,64],[0,-66,16,8,42],[0,-90,20,-5,20],[0,76,7,40,64],[0,98,6,42,66],[0,62,16,-5,26]]){const o={x:0,z:0,r,y:0,m:'You hit the dredge',L:[x,z,b,t]};d.s.push(o);solids.push(o)}
  // spoil: heaps of pale broken glass outside the track
  const g=new THREE.ConeGeometry(1,1,9,3),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<.49)p.setXYZ(i,p.getX(i)*(1+.22*sin(i*7.1)),p.getY(i),p.getZ(i)*(1+.22*cos(i*5.3)));g.computeVertexNormals();g.translate(0,.4,0);paint(g,.36,.50,.44);const H1=[];for(const f of fields)for(let k=0;k<26;k++){const a=k*.2417+rnd()*.1,R=395+rnd()*34,x=f.x+cos(a)*R,z=f.z+sin(a)*R,q=9+rnd()*9;H1.push({x,z,y:hAt(x,z)-1,s:q*1.5,sy:.6,a:rnd()*6})}inst(g,plain,H1);
  // soft moving shadow, draped on the sand
  drShadow=dredges.map(()=>{const g=new THREE.PlaneGeometry(1,1,14,14),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x1a0c06,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,alphaMap:canv(128,128,c=>{c.fillStyle='#000';c.fillRect(0,0,128,128);c.filter='blur(5px)';c.fillStyle='#fff';c.fillRect(38,30,52,60);c.fillRect(26,40,12,34);c.fillRect(90,40,12,34);c.fillRect(44,14,8,30);c.fillRect(76,14,8,30);c.fillRect(38,12,52,8);c.fillRect(60,88,8,26)})}));m.frustumCulled=false;m.renderOrder=8;scene.add(m);return m})}
const dM=new THREE.Matrix4(),dM2=new THREE.Matrix4(),dE=new THREE.Euler(0,0,0,'YXZ'),dQ=new THREE.Quaternion();
function dredgeTick(dt){dredges.forEach((d,i)=>{const R=345,v=3.4;d.a+=v/R*dt;d.p+=v*dt;const x=d.f.x+cos(d.a)*R,z=d.f.z+sin(d.a)*R,yaw=-d.a+PI,fx=-sin(yaw),fz=-cos(yaw),X=cos(yaw),Z=-sin(yaw);
  const hl=hAt(x-X*27,z-Z*27),hr=hAt(x+X*27,z+Z*27),hb=hAt(x-fx*62,z-fz*62),k=dt?1-exp(-dt*.8):1,ty=(hl+hr)/2-1,tp=Math.atan((ty+1-hb)/62),tr=Math.atan((hr-hl)/54);if(d.y){d.y+=(ty-d.y)*k;d.pi+=(tp-d.pi)*k;d.ro+=(tr-d.ro)*k}else{d.y=ty;d.pi=tp;d.ro=tr}d.x=x;d.z=z;
  dQ.setFromEuler(dE.set(d.pi,yaw,d.ro));dM.compose(V3(x,d.y,z),dQ,V3(1,1,1));drB.setMatrixAt(i,dM);for(const q of[0,1]){dM2.makeRotationX(-d.p/31).setPosition(q?27:-27,31,0).premultiply(dM);drW.setMatrixAt(i*2+q,dM2)}dM2.makeRotationX(-U.uTime.value*1.1).setPosition(0,10,-92).premultiply(dM);drD.setMatrixAt(i,dM2);
  for(const o of d.s){const[lx,lz,b,t]=o.L;o.x=x+X*lx-fx*lz;o.z=z+Z*lx-fz*lz;o.b=d.y+b;o.y=d.y+t}
  const cx=cam.position.x,cz=cam.position.z,wx=cx+wrap(x-cx),wz=cz+wrap(z-cz),D=hypot(wx-cx,wz-cz),m=drShadow[i],s=U.uSun.value;m.visible=D<3200&&ST.near<.5;
  if(m.visible){const o=min(110,34/max(s.y,.12)),h=hypot(s.x,s.z)||1,A=m.geometry.attributes.position,sx=-s.x/h*o,sz=-s.z/h*o;for(let j=0;j<=14;j++)for(let e=0;e<=14;e++){const a=(e/14-.5)*150,b=(j/14-.5)*250,px=wx+X*a-fx*b+sx,pz=wz+Z*a-fz*b+sz;A.setXYZ(j*15+e,px,hAt(px,pz)+.7,pz)}A.needsUpdate=true}
  if(D<2300&&dt){d.k=(d.k||0)+dt*34;while(d.k>1){d.k--;const q=rnd(),n=ci++%CN,tail=q<.4,lx=tail?(rnd()-.5)*4:(rnd()-.5)*(q<.8?44:60),lz=tail?104:q<.8?-94:rnd()*20-10,ly=tail?48:3,l=tail?3.2:4+rnd()*3;cP.set([wx+X*lx-fx*lz,d.y+ly,wz+Z*lx-fz*lz],n*3);cV[n]=tail?[WIND.x*4,-11,WIND.z*4,l,l,6]:[WIND.x*5+(rnd()-.5)*5,4+rnd()*5,WIND.z*5+(rnd()-.5)*5,l,l,13+rnd()*10]}}
  if(!d.seen&&playing&&hypot(wrap(S.p.x-x),wrap(S.p.z-z))<900){d.seen=true;say('Fulgur dredge: it digs lightning glass out of the sand')}});if(drB)for(const m of[drB,drW,drD])m.instanceMatrix.needsUpdate=true}
function placesHud(g,w,h,pr){const L=[{x:city.x,y:city.y+345,z:city.z,n:'Meridane',m:900}];let b=null,bd=1e9;for(const d of dredges){const D=hypot(wrap(d.x-S.p.x),wrap(d.z-S.p.z));if(D<bd){bd=D;b=d}}if(b)L.push({x:b.x,y:b.y+110,z:b.z,n:'Dredge',m:500});
  for(const p of L){const x=S.p.x+wrap(p.x-S.p.x),z=S.p.z+wrap(p.z-S.p.z),D=hypot(x-S.p.x,z-S.p.z);if(D<p.m)continue;const q=pr(V3(x,p.y,z)),e=46;let X=q.f?q.x:w-q.x,off=!q.f||X<e||X>w-e;if(!q.f)X=X<w/2?e:w-e;X=clamp(X,e,w-e);const y=clamp(q.f?q.y:h*.52,100,h-150);g.fillStyle=g.strokeStyle='#ffcf8f';g.beginPath();g.rect(X-5,y-5,10,10);off?g.fill():g.stroke();g.textAlign=X>w-120?'right':X<120?'left':'center';g.fillText(p.n+'  '+(D/1000).toFixed(1)+' km',X,y-18)}g.fillStyle=g.strokeStyle='#fff6ea';g.textAlign='center'}

/* ---------- Aircraft ---------- */""")
r("weaponTick(dt);sandTick(dt);mix()}","weaponTick(dt);sandTick(dt);dredgeTick(dt);mix()}")
r("  armsHud(g,w,h,pr);","  armsHud(g,w,h,pr);placesHud(g,w,h,pr);")
r("g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(x-7,y-7,14,14)}","g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(x-7,y-7,14,14)}{const[x,y]=pt(city.x,city.z);g.strokeStyle='#ffcf8f';g.lineWidth=4;g.beginPath();g.arc(x,y,600/D*296,0,7);g.stroke()}")
r("Find the eight weather masts, or just fly.","Fly through the city of Meridane, visit the giant dredges, find the eight weather masts, or just fly.")
r("window.SW={popFlares,","window.SW={city,dredges,plan,popFlares,")
open('index.html','w').write(s)
q=open('q1.cjs').read();h=q[q.index('const {S,ST,K}'):q.index('const o={};run(2)')]
h+="const V=S.p.constructor,C=SW.city;const eye=(x,y,z,tx,ty,tz,f=55)=>{const c=SW.cam;c.position.set(x,y,z);c.up.set(0,1,0);c.lookAt(tx,ty,tz);c.fov=f;c.near=1;c.updateProjectionMatrix();c.updateMatrixWorld();SW.U.uCam.value.copy(c.position)};const put=(x,y,z,yaw,v=80)=>{S.p.set(x,y,z);S.q.setFromAxisAngle(new V(0,1,0),yaw);S.v.set(0,0,-v).applyQuaternion(S.q);S.mode=0;S.hm=0;S.landed=false;S.dead=0;S.hold=null;S.w.set(0,0,0)};"
def T(n,sh): open(n,'w').write("require('./test.cjs')(["+",\n".join("['%s',()=>{%s%s}]"%(a,h,b) for a,b in sh)+"]);")
T('c1.cjs',[('c_info',"SW.go();SW.setKind('sirocco');run(.1);let mn=1e9;for(let x=0;x<16384;x+=48)for(let z=0;z<16384;z+=48)mn=Math.min(mn,SW.hAt(x,z));put(C.x+700,C.y+420,C.z+1150,.55);run(.2);eye(C.x+650,C.y+330,C.z+1050,C.x,C.y+60,C.z);return{mn,city:[C.x,C.y|0,C.z],st:SW.station,plan:SW.plan.length,dr:SW.dredges.map(d=>[d.x|0,d.y|0,d.z|0]),towns:SW.towns.length,masts:SW.masts.map(m=>m.name).join(),solids:SW.solids.length}"),
('c_gate',"put(C.x,C.y+45,C.z+820,0);run(.5);return st()"),
('c_ave',"run(3.2);return st()"),
('c_thru',"const o=[];for(let i=0;i<16;i++){run(1);o.push([(S.p.z-C.z)|0,(S.p.x-C.x)|0,S.agl|0,S.dead?msg():0])}eye(C.x+20,C.y+9,C.z+215,C.x,C.y+60,C.z);return o"),
('c_land',"const o={};S.p.set(C.x+6,C.y+45,C.z+8);S.v.set(0,0,0);S.q.set(0,0,0,1);S.w.set(0,0,0);S.dead=0;S.landed=false;S.mode=1;S.hm=1;SW.WP.gun=10;K.ArrowDown=1;let n=0;while(!S.landed&&!S.dead&&n++<2600)SW.advance(1/60);K.ArrowDown=0;o.t=n/60;run(3);o.s=st();o.gun=SW.WP.gun;o.dy=S.p.y-C.y;eye(C.x+24,C.y+7,C.z+30,C.x-10,C.y+26,C.z-30,62);return o"),
('c_up',"K.ArrowUp=1;run(5);K.ArrowUp=0;SW.landMode();run(9);return st()")])
T('c2.cjs',[('d_far',"SW.go();const d=SW.dredges[0];SW.setKind('sirocco');put(d.x+500,d.y+260,d.z+300,.9);run(5);eye(d.x+150,d.y+45,d.z+130,d.x,d.y+34,d.z);return{d:SW.dredges.map(q=>[q.pi,q.ro])}"),
('d_side',"const d=SW.dredges[0];const c=Math.cos(d.a),s=Math.sin(d.a);eye(d.x+c*210,d.y+22,d.z+s*210,d.x,d.y+38,d.z,50)"),
('d_sun',"SW.setTime(1);const d=SW.dredges[0];put(d.x+500,d.y+260,d.z+300,.9);run(4);eye(d.x-90,d.y+12,d.z+170,d.x,d.y+40,d.z,60)"),
('c_sunset',"put(C.x-420,C.y+300,C.z+1100,-.4);run(.2);eye(C.x-520,C.y+190,C.z+760,C.x,C.y+90,C.z)")])
