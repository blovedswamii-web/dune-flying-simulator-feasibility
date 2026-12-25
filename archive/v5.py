s=open('index.v4.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---------- shared parts
r("const body2=new THREE.Group();craft.add(body2);",r"""const body2=new THREE.Group();craft.add(body2);
/* Hard-chined hull. Section: [z, topY, shoulderX, shoulderY, chineX, chineY, lowerX, lowerY, bottomY]. The chine stays a crisp edge. */
function hullGeo(S,flat=0){const p=[],u=[],ix=[],sub=flat?1:5,n=(S.length-1)*sub+1,K=flat?4:20,cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  const sec=f=>{const i=min(floor(f),S.length-2),t=f-i;return S[0].map((_,k)=>flat||!k?lerp(S[i][k],S[i+1][k],t):cr(S[max(i-1,0)][k],S[i][k],S[i+1][k],S[min(i+2,S.length-1)][k],t))};
  for(const lo of[0,1]){const base=p.length/3;for(let i=0;i<n;i++){const q=sec(i/sub),c=lo?[[q[4],q[5]],[q[6],q[7]],[0,q[8]],[-q[6],q[7]],[-q[4],q[5]]]:[[-q[4],q[5]],[-q[2],q[3]],[0,q[1]],[q[2],q[3]],[q[4],q[5]]];
    for(let k=0;k<=K;k++){const g=k/K*4,a=min(floor(g),3),t=g-a,P=m=>c[clamp(m,0,4)];for(const d of[0,1])p.push(flat?lerp(c[a][d],c[a+1][d],t):cr(P(a-1)[d],P(a)[d],P(a+1)[d],P(a+2)[d],t));p.push(q[0]);u.push((q[0]-S[0][0])/(S[S.length-1][0]-S[0][0]),(k/K+lo)/2)}}
    for(let i=0;i<n-1;i++)for(let k=0;k<K;k++){const a=base+i*(K+1)+k,b=a+K+1;ix.push(a,b,a+1,a+1,b,b+1)}}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);if(flat)g=g.toNonIndexed();g.computeVertexNormals();return g}
const plate=(par,pts,d,m,x,y,z,rx=0,ry=0,rz=0)=>{const h=new THREE.Shape(pts.map(q=>new THREE.Vector2(...q))),g=new THREE.ExtrudeGeometry(h,{depth:d,bevelEnabled:false});g.rotateX(PI/2);return add(par,g,m,x,y,z,rx,ry,rz)}; // drawn in x,z and laid flat
const NAV=[],noMask=o=>(o.layers.set(1),o.castShadow=false,o);
const lamp=(par,x,y,z,c,mode=0,r=.055)=>{const m=noMask(add(par,new THREE.SphereGeometry(r,10,8),new THREE.MeshBasicMaterial({color:0}),x,y,z));NAV.push({m,c:new THREE.Color(...c),mode})};
const strip=(par,x,y,z,w,h,ry,rz=0)=>{const m=noMask(add(par,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide}),x,y,z,0,ry,rz));NAV.push({m,c:new THREE.Color(.35,.75,.32),mode:2})};
const pilots=[],pilot=(par,x,y,z,suit,hel)=>{const g=new THREE.Group();g.position.set(x,y,z);par.add(g);pilots.push(g);const M=mat(suit,.85,.05),D=mat(0x15171a,.8,.1);
  add(g,new THREE.BoxGeometry(.5,.95,.13),D,0,.08,.28,-.2);add(g,new THREE.BoxGeometry(.3,.26,.1),D,0,.62,.33,-.2);add(g,new THREE.CapsuleGeometry(.18,.3,6,14),M,0,.08,.08,-.12).scale.set(1.15,1,.8);
  for(const q of[-1,1]){tube(g,V3(q*.24,.24,.06),V3(q*.27,-.02,-.16),.06,M);tube(g,V3(q*.27,-.02,-.16),V3(q*.12,-.05,-.4),.05,M);tube(g,V3(q*.1,.3,-.06),V3(q*.13,-.1,-.08),.025,D)}
  add(g,new THREE.SphereGeometry(.155,22,16),mat(hel,.35,.1),0,.47,.02).scale.set(1,1.08,1.12);add(g,new THREE.SphereGeometry(.15,20,12,0,2*PI,.9,1.05),new THREE.MeshPhysicalMaterial({color:0x0a0a0c,roughness:.05,metalness:.6,clearcoat:1}),0,.46,-.022,-.45).scale.set(1,1,1.1);add(g,new THREE.CylinderGeometry(.06,.07,.1,12),D,0,.38,-.14,1.2)};""")
# ---------- Sirocco, military version
cut("const hull2T=canv(","const wingT=canv(",r"""const saw=(g,x,y0,y1,a=16,st=32)=>{g.beginPath();g.moveTo(x,y0);for(let y=y0,k=0;y<=y1;y+=st,k++)g.lineTo(x+(k%2?a:0),y);g.stroke()};
const hazard=(g,x,y,w,h)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#d08a2e';g.fillRect(x,y,w,h);g.fillStyle='#17191c';for(let i=-h;i<w+h;i+=36){g.beginPath();g.moveTo(x+i,y+h);g.lineTo(x+i+18,y+h);g.lineTo(x+i+18+h,y);g.lineTo(x+i+h,y);g.fill()}g.restore()};
const hull2T=canv(2048,1024,g=>{g.fillStyle='#c6cace';g.fillRect(0,0,2048,1024);
  for(let i=0;i<6500;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'60,68,78'},${rnd()*.085})`;g.fillRect(rnd()*2048,rnd()*1024,40+rnd()*380,1)}
  const pan=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};const gm='#4b5259';
  g.fillStyle=gm;g.beginPath();g.moveTo(0,512);g.lineTo(250,512);g.lineTo(330,700);g.lineTo(300,768);g.lineTo(330,836);g.lineTo(250,1024);g.lineTo(0,1024);g.fill();pan(0,0,300,512,gm);
  for(const q of[-1,1]){pan(820,768+q*205-26,520,52,gm);pan(1500,768+q*110-52,240,104,gm);hazard(g,820,768+q*168-9,300,18)}
  pan(1180,150,360,212,gm);pan(560,206,420,100,'#8f969d');
  for(const q of[-1,1])for(let k=0;k<7;k++){pan(1530+k*28,768+q*110-38,14,76,'#1b1e22')}
  g.strokeStyle='#3d454d';g.lineWidth=2.5;for(const x of[330,470,640,820,1000,1180,1340,1500,1740,1880])saw(g,x,0,1024,x%4?14:0);
  for(const y of[60,140,256,372,452,560,650,768,886,976]){g.beginPath();g.moveTo(250,y);g.lineTo(2000,y);g.stroke()}
  g.fillStyle='#2f363d';for(let x=270;x<2000;x+=22)for(const y of[66,146,378,458,566,656,880,970])g.fillRect(x,y,3,3);
  g.fillStyle='#b9683a';pan(1385,512,16,512,'#b9683a');pan(1385,0,16,512,'#b9683a');
  g.fillStyle='#20262c';g.textAlign='center';g.font='600 82px "Saira Condensed",sans-serif';for(const y of[628,962])g.fillText('S-12',1260,y);
  g.font='600 22px "Saira Condensed",sans-serif';for(const[t,x,y]of[['NO STEP',900,640],['NO STEP',900,910],['WING SWEEP: KEEP CLEAR',985,585],['WING SWEEP: KEEP CLEAR',985,968],['RESCUE',560,700],['GROUND HERE',700,440],['HYD 3000 PSI',1100,440],['LIFT POINT',1650,60]])g.fillText(t,x,y)});
""")
cut("const wingT=canv(","const mHull2=",r"""const wingT=canv(1024,512,g=>{const q=g.createLinearGradient(0,0,1024,0);q.addColorStop(0,'#2b3036');q.addColorStop(.6,'#474e56');q.addColorStop(1,'#6a727b');g.fillStyle=q;g.fillRect(0,0,1024,512);
  for(let y=0;y<512;y+=8)for(let x=(y/8%2)*8;x<1024;x+=16){g.fillStyle='rgba(255,255,255,.035)';g.fillRect(x,y,8,8)}
  g.strokeStyle='#15181c';g.lineWidth=2;for(const y of[120,205,290,375,450]){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y+18);g.stroke()}
  for(let k=1;k<10;k++){const c=(w,s)=>{g.lineWidth=w;g.strokeStyle=s;g.beginPath();g.moveTo(k*72-30,46);g.quadraticCurveTo(k*88,230,k*104+6,512);g.stroke()};c(12-k*.5,'#14171b');c(5-k*.25,'#b9683a')}
  g.fillStyle='#b9683a';g.fillRect(0,498,1024,14);g.fillStyle='#aeb4ba';g.fillRect(930,60,26,430);g.fillStyle='#c9ced3';g.fillRect(0,0,1024,44);g.fillStyle='#d5dade';g.font='600 60px "Saira Condensed",sans-serif';g.fillText('S-12',500,170)});
""")
r("mHull2=mat(0xffffff,.27,.88,","mHull2=mat(0xffffff,.3,.82,")
r("mBlue=mat(0x14233f,.42,.6)","mGun=mat(0x4a5158,.42,.8)")
i=s.index("add(body2,loft([[-6.4");j=s.index("const glass2=");s=s[:i]+r"""add(body2,hullGeo([[-6.9,-.02,.04,-.03,.12,-.06,.05,-.1,-.1],[-5.9,.2,.5,.12,1.05,-.04,.5,-.26,-.28],[-4.4,.44,.85,.34,1.75,-.02,1.0,-.46,-.48],[-2.4,.72,1.15,.6,2.2,.02,1.35,-.58,-.62],[-.2,.82,1.3,.72,2.3,.08,1.4,-.6,-.64],[2,.74,1.0,.66,1.75,.14,1.1,-.46,-.5],[4,.54,.6,.48,1.05,.2,.6,-.16,-.2],[5.4,.4,.3,.34,.55,.22,.3,.06,.03]],1),mHull2);
"""+s[j:]
r("],34),mGlass);glass2","],8),mGlass2);glass2")
r("const glass2=add(","const mGlass2=new THREE.MeshPhysicalMaterial({color:0x2a1c08,roughness:.05,metalness:.4,transparent:true,opacity:.6,clearcoat:1,depthWrite:false,flatShading:true});\nconst glass2=add(")
cut("for(const[z,w,h,y]of[[-1.95,1.05","/* One sail:",r"""// armoured canopy frame: hoops on the glass facets, spine and side rails
const cf=[[-4.5,.74,.44,.42],[-3.3,1.04,.86,.56],[-2,1.04,.92,.6],[-.8,.74,.6,.68],[.3,.25,.2,.8]];
for(let a=0;a<=4;a++){const P=cf.map(([z,w,h,y])=>V3(cos(a*PI/4)*w*1.01,y+sin(a*PI/4)*h*1.01,z));for(let i=0;i<4;i++)if(a!=2||i>1)tube(body2,P[i],P[i+1],.035,mGun)}
for(const i of[0,1,2,3]){const[z,w,h,y]=cf[i];for(let a=0;a<4;a++)tube(body2,V3(cos(a*PI/4)*w*1.01,y+sin(a*PI/4)*h*1.01,z),V3(cos((a+1)*PI/4)*w*1.01,y+sin((a+1)*PI/4)*h*1.01,z),i==1?.05:.035,mGun)}
pilot(body2,0,.78,-2.35,0x3f4a3c,0x6b7278);
const tur=new THREE.Group();tur.position.set(0,-.5,-4.75);body2.add(tur);add(body2,new THREE.CylinderGeometry(.3,.36,.2,20),mGun,0,-.44,-4.75); // sensor turret, turns with your view
add(tur,new THREE.SphereGeometry(.29,24,18),mGun,0,-.16,0);const lensM=new THREE.MeshPhysicalMaterial({color:0x2a0d2c,roughness:.03,metalness:.7,clearcoat:1});add(tur,new THREE.CylinderGeometry(.12,.12,.06,20),lensM,-.07,-.14,-.265,PI/2);add(tur,new THREE.CylinderGeometry(.055,.055,.06,16),lensM,.12,-.1,-.26,PI/2);add(tur,new THREE.BoxGeometry(.62,.1,.14),mDark,0,-.16,0);
tube(body2,V3(.32,0,-6.1),V3(.32,.02,-7.9),.022,mSteel);tube(body2,V3(.32,.02,-7.9),V3(.32,.02,-8.15),.01,mDark);
for(const[x,y,z,h]of[[0,.8,1.2,.34],[0,.68,2.6,.26],[.3,-.62,.3,.24]])plate(body2,[[-.02,0],[.02,0],[.02,.36],[-.02,.36]],h,mGun,x,y>0?y+h:y,z);
const rams=[],fins=[-1,1].map(q=>{
  const sh=add(body2,hullGeo([[-2.2,.03,.06,.02,.12,0,.05,-.03,-.04],[-1.35,.36,.3,.3,.58,0,.36,-.26,-.3],[.35,.4,.32,.33,.6,0,.36,-.26,-.3],[1.9,.05,.08,.04,.14,0,.06,-.03,-.04]],1),mGun,q*1.75,.5,0);sh.rotation.z=-q*.08;
  for(const z of[-1.12,.12]){const t=add(body2,new THREE.TorusGeometry(.4,.045,8,28),mSteel,q*2.08,.52,z,0,PI/2);t.scale.set(.9,.72,1)}
  for(let k=0;k<4;k++)add(body2,new THREE.BoxGeometry(.09,.05,.34),mSteel,q*1.75,.93,-1+k*.44);
  // intake with splitter and vanes
  add(body2,new THREE.BoxGeometry(.62,.3,1.3),mGun,q*1.5,.28,-3.25,.06,q*.2);add(body2,new THREE.PlaneGeometry(.54,.23),mat(0x050607,1,0),q*1.375,.245,-3.9,0,PI+q*.2);for(let k=-2;k<=2;k++)add(body2,new THREE.BoxGeometry(.02,.24,.1),mSteel,q*1.375+k*.1,.25,-3.9,0,q*.2);
  // louvred exhaust
  add(body2,new THREE.BoxGeometry(.8,.26,1.1),mGun,q*.78,.3,4.05,.07);noMask(add(body2,new THREE.PlaneGeometry(.66,.17),mHot,q*.78,.262,4.612));for(let k=-1;k<=1;k++)add(body2,new THREE.BoxGeometry(.7,.022,.2),mDark,q*.78,.262+k*.06,4.63,.25);
  // pylon and seven-cell pod
  add(body2,new THREE.BoxGeometry(.1,.3,1.1),mGun,q*1.45,-.55,-.5);const c=new THREE.CylinderGeometry(.27,.27,2.1,18);c.rotateX(PI/2);add(body2,c,mGun,q*1.45,-.9,-.6);const e=new THREE.ConeGeometry(.27,.55,18);e.rotateX(PI/2);add(body2,e,mDark,q*1.45,-.9,.72);for(let k=0;k<7;k++){const a=k*PI/3,R=k<6?.165:0,h=new THREE.CylinderGeometry(.062,.062,.05,12);h.rotateX(PI/2);add(body2,h,mat(0x060708,1,0),q*1.45+cos(a)*R,-.9+sin(a)*R,-1.64)}
  for(let k=0;k<8;k++)add(body2,new THREE.BoxGeometry(.09,.09,.03),mDark,q*(1.12+.12*(k%4)),.3+.13*(k>>2),2.35,0,q*.5);
  lamp(body2,q*2.28,.1,-.2,q<0?[6,.3,.2]:[.2,5,1]);strip(body2,q*1.66,.2,-4.05,.75,.07,q*1.18);
  const g=new THREE.Group();g.position.set(q*.62,.4,2.9);body2.add(g);const F=[[0,0,0],1.9,[q*.85,1.75,1.2],.85];foil(...F,.05,mFin,g);lamp(g,q*.87,1.8,1.6,[4,3.6,3.2],1,.04);
  const rd=new THREE.Group();rd.position.set(0,0,1.92);g.add(rd);foil([0,.02,0],.55,[q*.85,1.72,.17],.32,.05,mGun,rd);rd.ax=V3(q*.85,1.72,.17).normalize();
  for(const[z,o]of[[1.5,.62],[-2.35,.62]]){const sl=add(body2,new THREE.CylinderGeometry(.075,.075,1,14),mGun),rod=add(body2,new THREE.CylinderGeometry(.036,.036,1,12),mSteel);add(body2,new THREE.SphereGeometry(.12,14,10),mDark,q*1.35,o,z);rams.push({q,sl,rod,a:V3(q*1.35,o,z)})}
  return rd});
lamp(body2,0,-.66,.6,[7,.5,.3],1,.07);
/* One sail:""")
r("const legs2=[[-1.3,1],[1.3,1],[0,-3.5]].map(([x,z])=>{","const legs2=[[-1.3,1],[1.3,1],[0,-3.5]].map(([x,z])=>{const o=x?Math.sign(x):0;")
r("tube(g,V3(),V3(x*.45,-1.05,.45),.085,mCop);tube(g,V3(x*.45,-1.05,.45),V3(x*.5,-2,0),.065,mSteel);add(g,new THREE.CylinderGeometry(.34,.42,.09,20),mDark,x*.5,-2.02,0);return g","""tube(g,V3(),V3(x*.45,-1.05,.45),.12,mGun);tube(g,V3(x*.45,-1.05,.45),V3(x*.5,-1.55,.21),.095,mGun);tube(g,V3(x*.5,-1.55,.21),V3(x*.52,-1.98,0),.055,mSteel);tube(g,V3(x*.1,-.1,-.5),V3(x*.42,-1.0,.36),.04,mSteel);tube(g,V3(x*.45+.14,-1.0,.5),V3(x*.5+.12,-1.9,.1),.018,mDark);
  add(g,new THREE.SphereGeometry(.13,14,10),mDark,x*.45,-1.05,.45);for(const[a,l]of[[0,.62],[.5,.5],[-.5,.5],[PI,.4]]){const t=add(g,new THREE.BoxGeometry(.13,.07,l),mDark,x*.52-sin(a)*l*.42,-2.015,-cos(a)*l*.42);t.rotation.y=a}const d=add(g,new THREE.BoxGeometry(.05,.8,.62),mGun,x*.28+o*.16+(o?0:.2),-.5,.2);d.rotation.z=o*.35;return g""")
# ---------- F-35B in detail
i=s.index("/* ---------- F-35B: lift fan");j=s.index("/* ---------- Aircraft data (SI units)");f35=r"""/* ---------- F-35B: 15.6 m long, 10.7 m span; lift fan, three-bearing nozzle, roll posts, full moving surfaces ---------- */
const body3=new THREE.Group();craft.add(body3);
const jetT=canv(2048,1024,g=>{g.fillStyle='#7c8287';g.fillRect(0,0,2048,1024);for(let i=0;i<4200;i++){g.fillStyle=`rgba(${rnd()<.5?'196,202,206':'44,48,52'},${rnd()*.055})`;g.fillRect(rnd()*2048,rnd()*1024,rnd()*150,1+rnd()*4)}
  g.fillStyle='#696f74';saw(g,0,0,1024);g.fillRect(0,0,118,1024);
  const L='#a4abb0',D='#565c61';g.lineCap='round';g.strokeStyle=L;g.lineWidth=8;for(const x of[118,420,640,1010,1330,1610,1850])saw(g,x,0,1024,20,34);
  g.lineWidth=6;for(const y of[512+92,512+420,92,420]){g.beginPath();g.moveTo(118,y);g.lineTo(420,y);g.lineTo(440,y+(y%512<256?14:-14));g.lineTo(1850,y+(y%512<256?14:-14));g.stroke()}
  g.strokeStyle=D;g.lineWidth=2;for(const x of[250,530,760,890,1150,1240,1450,1530,1720,1950]){g.beginPath();g.moveTo(x,0);g.lineTo(x,1024);g.stroke()}for(const y of[180,256,332,512+180,512+332]){g.beginPath();g.moveTo(118,y);g.lineTo(2048,y);g.stroke()}
  g.fillStyle='#4a5055';for(const x of[250,530,760,890,1150,1450,1720])for(let y=6;y<1024;y+=20)g.fillRect(x+6,y,2.5,2.5);
  // zig-zag access panels, bay doors below
  const zz=(x,y,w,h)=>{g.strokeStyle=L;g.lineWidth=6;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);for(let k=0;k<=4;k++)g.lineTo(x+w+(k%2?16:0),y+h*k/4);g.lineTo(x,y+h);for(let k=4;k>=0;k--)g.lineTo(x-(k%2?16:0),y+h*k/4);g.stroke()};
  zz(930,120,430,120);zz(930,272,430,120);zz(300,200,130,112);zz(560,560,90,60);zz(560,912,90,60);zz(1380,600,180,90);zz(1380,846,180,90);
  g.fillStyle='#4b5156';g.textAlign='center';g.font='600 60px "Saira Condensed",sans-serif';g.fillText('07',360,592);g.fillText('07',360,980);
  g.font='600 17px "Saira Condensed",sans-serif';for(const[t,x,y]of[['RESCUE',330,640],['DANGER',470,590],['EJECTION SEAT',470,610],['NO STEP',1100,640],['NO STEP',1100,890],['LIFT FAN',860,560],['KEEP CLEAR',860,580],['JET INTAKE',480,470],['GROUND',900,60],['FUEL',1500,470]])g.fillText(t,x,y);
  g.strokeStyle='#4b5156';g.lineWidth=2;g.strokeRect(436,572,70,46)});
const jetW=canv(1024,1024,g=>{g.fillStyle='#7c8287';g.fillRect(0,0,1024,1024);for(let i=0;i<2400;i++){g.fillStyle=`rgba(${rnd()<.5?'196,202,206':'44,48,52'},${rnd()*.06})`;g.fillRect(rnd()*1024,rnd()*1024,rnd()*110,1+rnd()*4)}
  g.fillStyle='#969da2';g.fillRect(0,0,58,1024);g.fillRect(974,0,50,1024);g.fillRect(0,0,1024,30);g.strokeStyle='#a4abb0';g.lineWidth=7;saw(g,210,0,1024,16,34);saw(g,700,0,1024,16,34);for(const y of[330,680]){g.beginPath();g.moveTo(58,y);for(let k=0;k<9;k++)g.lineTo(58+k*115,y+(k%2?16:0));g.stroke()}
  g.strokeStyle='#565c61';g.lineWidth=2;for(const x of[380,540,850]){g.beginPath();g.moveTo(x,30);g.lineTo(x,1024);g.stroke()}for(const y of[170,500,850]){g.beginPath();g.moveTo(58,y);g.lineTo(974,y);g.stroke()}g.fillStyle='#4a5055';for(let y=40;y<1010;y+=20)for(const x of[386,546,856])g.fillRect(x,y,3,3)});
jetT.wrapS=jetT.wrapT=jetW.wrapS=jetW.wrapT=RP;
const mJet=mat(0xffffff,.52,.2,{map:jetT}),mJet2=mat(0xffffff,.52,.2,{map:jetW,side:THREE.DoubleSide}),mJetE=mat(0x868d92,.55,.2),mBlk=mat(0x060708,1,0,{side:THREE.DoubleSide}),mGold=new THREE.MeshPhysicalMaterial({color:0x5a3d12,roughness:.04,metalness:.4,transparent:true,opacity:.42,clearcoat:1,depthWrite:false});
add(body3,hullGeo([[-7.8,-.13,.012,-.14,.03,-.15,.012,-.16,-.17],[-7,.1,.2,.04,.37,-.15,.2,-.34,-.38],[-6,.33,.42,.2,.72,-.13,.42,-.5,-.57],[-5,.48,.62,.31,.97,-.1,.62,-.62,-.7],[-4,.6,.78,.4,1.13,-.06,.78,-.72,-.8],[-3,.8,.85,.5,1.2,0,.9,-.82,-.9],[-2,1.08,.8,.74,1.3,.05,1.0,-.88,-.97],[-.6,1.18,.88,.82,1.4,.1,1.1,-.9,-1.0],[1.2,1.1,.88,.76,1.4,.12,1.05,-.85,-.95],[3.2,.94,.75,.7,1.3,.12,.9,-.72,-.82],[4.8,.78,.58,.62,1.05,.1,.72,-.56,-.64],[5.7,.66,.46,.52,.7,.06,.46,-.46,-.55]]),mJet);
const glass3=add(body3,loft([[-6.05,.05,.03,.35,2],[-5.4,.4,.32,.42,2],[-4.4,.58,.68,.54,2.1],[-3.4,.6,.68,.66,2.1],[-2.5,.46,.4,.78,2],[-2,.3,.24,.86,2]],40),mGold);glass3.castShadow=false;glass3.renderOrder=20;
{const c=[];for(let k=0;k<=24;k++)c.push(V3(cos(k*PI/24)*.605,.61+sin(k*PI/24)*.7,-4.02));add(body3,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),30,.026,6),mJetE)} // canopy bow
pilot(body3,0,.6,-3.55,0x4c5344,0x24272a);
// nacelles with real, open, forward-swept inlets and boundary-layer bumps
function nacelle(q){const S=[[-4.15,1.4,.37,-.1,.6],[-3.5,1.44,.46,-.08,.7],[-1.9,1.5,.55,-.05,.76],[.4,1.5,.62,-.01,.72],[3,1.42,.6,.06,.56],[5,1.38,.44,.11,.34],[6.95,1.46,.16,.14,.1]],SG=36,build=(L,k0,dz,m,sc)=>{const p=[],u=[],ix=[],n=L.length*4-3;for(let i=0;i<n;i++){const f=i/4,a=min(floor(f),L.length-2),t=ss(0,1,f-a)*.4+(f-a)*.6,v=L[a].map((x,j)=>lerp(x,L[a+1][j],t));for(let k=0;k<=SG;k++){const b=k/SG*2*PI,c=cos(b),d=sin(b),e=2/3.2,X=Math.sign(c)*abs(c)**e,Y=Math.sign(d)*abs(d)**e,fr=clamp(1-(v[0]+4.15)/2.2);p.push(q*(v[1]+X*v[2]*sc),v[3]+Y*v[4]*sc,v[0]+dz+fr*(X*.3-Y*.34));u.push(.23+(v[0]+4.15)*.064,k/SG)}}
    for(let i=0;i<n-1;i++)for(let k=0;k<SG;k++){const a=i*(SG+1)+k,b=a+SG+1;q>0?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return add(body3,g,m)};
  build(S,0,0,mJet,1);build([[-4.15,1.4,.37,-.1,.6],[-3.4,1.36,.36,-.08,.58],[-2.2,1.2,.3,-.05,.45]],0,.015,mat(0x33383c,.7,.1,{side:THREE.DoubleSide}),.93);add(body3,new THREE.CircleGeometry(.5,20),mBlk,q*1.2,-.05,-2.25,0,PI);
  const b=add(body3,new THREE.SphereGeometry(1,24,18),mJetE,q*1.02,-.04,-3.95);b.scale.set(.2,.44,.95)}
function foil(a,ca,b,cb,th,m,par=body3){ // tapered wing panel; a, b = leading-edge points, ca, cb = chords
  const p=[],u=[],ix=[],A=6,B=20;for(let i=0;i<=A;i++){const t=i/A,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t),z=lerp(a[2],b[2],t),c=lerp(ca,cb,t),h=th*c;for(let k=0;k<=B;k++){const g=k/B*2*PI,cc=(1-cos(g))/2,s=sin(g),pf=h*1.35*(sqrt(cc)*.9-cc*.25-.65*cc**3)*(s<0?-1:1),V=abs(b[1]-a[1])>1;p.push(x+(V?pf:0),y+(V?0:pf),z+cc*c);u.push(cc,1-t)}}
  for(let i=0;i<A;i++)for(let k=0;k<B;k++){const q=i*(B+1)+k,w=q+B+1;ix.push(q,w,q+1,q+1,w,w+1)}for(const i of[0,A])for(let k=1;k<B-1;k++)ix.push(i*(B+1),i*(B+1)+k,i*(B+1)+k+1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return add(par,g,m)}
const piv=(x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);body3.add(g);return g};
const hinged=(a,ca,b,cb,th,m=mJet2)=>{const g=piv(...a),d=b.map((v,i)=>v-a[i]);foil([0,0,0],ca,d,cb,th,m,g);g.ax=V3(...d).normalize();if(g.ax.x<0&&abs(d[1])<1)g.ax.negate();return g}; // turns about its true, swept hinge line
const jet={flap:[],slat:[],stab:[],rud:[],door:[],vap:[],gd:[],aux:[],post:[]};
for(const q of[-1,1]){nacelle(q);
  foil([q*1.55,.17,-2.6],2.4,[q*1.98,.14,-.55],1.2,.04,mJet2); // wing-root strake
  foil([q*1.75,.14,-.45],3.45,[q*5.35,.06,1.95],.92,.062,mJet2);
  const sl=hinged([q*1.95,.135,-.36],.42,[q*5.33,.06,1.93],.24,.16);sl.children[0].position.z=-.3;jet.slat.push(sl);
  jet.flap.push([hinged([q*1.98,.135,2.94],1.12,[q*5.2,.062,2.87],.46,.07),q]);
  const st=piv(q*1.5,.12,6.1);foil([0,0,-1.35],2.55,[q*1.85,-.02,.1],1.5,.045,mJet2,st);jet.stab.push([st,q]);
  foil([q*1.3,.5,3.2],2.1,[q*2.13,2.72,4.72],1.02,.05,mJet2);const ru=hinged([q*1.3,.52,5.32],.72,[q*2.12,2.68,5.76],.4,.055);jet.rud.push(ru);
  for(const t of[0,1]){const d=piv(q*(t?.4:.56),t?-.58:-.97,t?5.0:-1.3);plate(d,t?[[-q*.36,-.7],[0,-.62],[0,.62],[-q*.36,.7]]:[[-q*.5,-.8],[-q*.25,-.68],[0,-.8],[0,.72],[-q*.25,.84],[-q*.5,.72]],.035,mJetE,0,0,0);jet.door.push([d,q])}
  const ax=piv(q*.6,1.02,.55);plate(ax,[[-q*.54,-.55],[0,-.5],[0,.5],[-q*.54,.55]],.03,mJetE,0,.1,0,0,0,0);jet.aux.push([ax,q]); // auxiliary inlet doors
  const rp=add(body3,new THREE.CylinderGeometry(.17,.14,.12,18),mBlk,q*2.9,-.02,1.75);const rg=noMask(add(body3,new THREE.CircleGeometry(.13,16),new THREE.MeshBasicMaterial({color:0}),q*2.9,-.085,1.75,PI/2));jet.post.push(rg);
  // main-gear doors
  const gd=piv(q*2.02,-.42,1.35);plate(gd,[[-q*.62,-.75],[-q*.3,-.66],[0,-.78],[0,.7],[-q*.3,.82],[-q*.62,.7]],.03,mJetE,0,-.03,0);jet.gd.push([gd,q]);const nd=piv(q*.24,-.76,-4.6);plate(nd,[[-q*.23,-.7],[0,-.62],[0,.62],[-q*.23,.7]],.025,mJetE,0,.02,0);jet.gd.push([nd,q]);
  // distributed-aperture windows, lights, static wicks
  for(const[x,y,z,ry]of[[.78,.12,-5.55,q*1.05],[1.1,-.42,-4.35,q*1.3]]){const w=add(body3,new THREE.CircleGeometry(.1,6),mGlassD,q*x,y,z,0,ry);w.position.x+=q*.02;add(body3,new THREE.RingGeometry(.1,.135,6),mJetE,q*x+q*.021,y,z,0,ry)}
  lamp(body3,q*5.36,.06,2.2,q<0?[6,.3,.2]:[.2,5,1]);lamp(body3,q*2.15,2.72,5.3,[4,3.6,3.2],1,.04);strip(body3,q*.72,.09,-5.7,.62,.06,q*1.22);strip(body3,q*1.72,1.75,4.6,.5,.08,PI/2,0);strip(body3,q*5.28,.1,2.55,.4,.05,PI/2);
  for(let k=0;k<3;k++)tube(body3,V3(q*(4.1+k*.45),.08,3.4-k*.03),V3(q*(4.1+k*.45),.07,3.62-k*.03),.006,mDark);
  const vp=noMask(add(body3,new THREE.PlaneGeometry(3.4,2.6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,alphaMap:canv(128,128,g=>{const a=g.createRadialGradient(64,64,4,64,64,62);a.addColorStop(0,'#fff');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,128,128)})}),q*2.9,.42,1.0,-PI/2));vp.renderOrder=18;jet.vap.push(vp)}
{const g=new THREE.CylinderGeometry(.21,.09,.24,6);g.scale(1,1,1.7);add(body3,g,new THREE.MeshPhysicalMaterial({color:0x1a1030,roughness:.04,metalness:.75,clearcoat:1,flatShading:true}),0,-.62,-5.95,.1);const k=new THREE.CylinderGeometry(.235,.22,.05,6);k.scale(1,1,1.7);add(body3,k,mJetE,0,-.5,-5.95,.1)} // faceted targeting window
plate(body3,[[-.13,-.62],[.13,-.55],[.13,.55],[-.13,.62]],.012,mJetE,.6,.42,-4.9,0,0,-.72); // refuelling-probe door
for(const[x,y,z]of[[0,1.24,.95],[0,-1.0,-2.6]])plate(body3,[[-.015,-.16],[.015,-.16],[.015,.16],[-.015,.16]],.2,mJetE,x,y>0?y+.12:y,z);
const fanDoor=piv(0,1.2,-.3);plate(fanDoor,[[-.6,-1.62],[-.3,-1.8],[0,-1.66],[.3,-1.8],[.6,-1.62],[.74,-.9],[.7,0],[.35,.1],[0,0],[-.35,.1],[-.7,0],[-.74,-.9]],.05,mJetE,0,.04,0);for(const x of[-.35,.35])tube(fanDoor,V3(x,-.03,-1.5),V3(x,-.03,-.1),.03,mDark);
const fan=piv(0,1.19,-1.2);add(fan,new THREE.CylinderGeometry(.62,.6,.05,36),mBlk);add(fan,new THREE.TorusGeometry(.62,.035,8,40),mSteel,0,.03,0,PI/2);add(fan,new THREE.SphereGeometry(.15,18,10),mSteel,0,.05,0).scale.y=.7;const fanB=new THREE.Group();fan.add(fanB);for(let k=0;k<24;k++){const b=add(fanB,new THREE.BoxGeometry(.46,.012,.1),mSteel,cos(k*PI/12)*.37,.05,-sin(k*PI/12)*.37);b.rotation.set(0,k*PI/12,0);b.rotateX(.65)}
// three-bearing swivel nozzle: each ring turns a share of the 95 degrees
const nm=mat(0x5c564f,.4,.85,{side:THREE.DoubleSide}),noz=piv(0,.06,5.45);noz.seg=[];{let par=noz;for(let k=0;k<3;k++){const g=new THREE.Group();g.position.z=k?.36:0;par.add(g);const c=new THREE.CylinderGeometry(.56-.02*k,.58-.02*k,.44,30,1,true);c.rotateX(PI/2);c.translate(0,0,.16);add(g,c,k%2?mat(0x47433e,.45,.8,{side:THREE.DoubleSide}):nm);add(g,new THREE.TorusGeometry(.57-.02*k,.022,8,36),mSteel);add(g,new THREE.SphereGeometry(.53,20,14),mDark).scale.z=.5;noz.seg.push(g);par=g}
  const tip=new THREE.Group();tip.position.z=.36;par.add(tip);noz.tip=tip;for(let k=0;k<15;k++){const a=k*2*PI/15,h=new THREE.Shape();h.moveTo(-.125,0);h.lineTo(.125,0);h.lineTo(.1,.62);h.lineTo(0,.8);h.lineTo(-.1,.62);const g=new THREE.ExtrudeGeometry(h,{depth:.025,bevelEnabled:false});g.rotateX(PI/2);const pt=new THREE.Group();pt.rotation.z=a;tip.add(pt);const b=add(pt,g,k%2?nm:mat(0x6b645b,.42,.8,{side:THREE.DoubleSide}),0,.54,0,.13);b.petal=1}}
const hotM=new THREE.MeshBasicMaterial({color:new THREE.Color(3,.8,.25)});noMask(add(noz.tip,new THREE.CircleGeometry(.46,24),hotM,0,0,.12));for(let k=0;k<12;k++)add(noz.tip,new THREE.BoxGeometry(.03,.4,.05),mDark,cos(k*PI/6)*.24,sin(k*PI/6)*.24,.15,0,0,k*PI/6+PI/2);
const abG=new THREE.CylinderGeometry(.03,.4,4.6,20,8,true);abG.rotateX(PI/2);abG.translate(0,0,2.9);const abM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{a:{value:0},t:U.uTime},vertexShader:'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float a,t;varying float z;void main(){float u=(z-.6)/4.6;float d=.55+.45*sin(u*34.-t*3.);gl_FragColor=vec4(mix(vec3(1.2,1.6,4.),vec3(5.,1.7,.5),smoothstep(0.,.7,u))*d,a*(1.-u)*.75);}'});const flame=noMask(add(noz.tip,abG,abM));flame.renderOrder=17;
const mTyre=mat(0x17181a,.92,.03),wheel=(g,x,y,z,r,w)=>{const c=new THREE.TorusGeometry(r-w*.42,w*.45,12,30);c.rotateY(PI/2);add(g,c,mTyre,x,y,z);const h=new THREE.CylinderGeometry(r*.62,r*.62,w*.7,22);h.rotateZ(PI/2);add(g,h,mSteel,x,y,z);for(let k=0;k<6;k++){const b=new THREE.CylinderGeometry(.03,.03,w*.78,8);b.rotateZ(PI/2);add(g,b,mDark,x,y+cos(k*PI/3)*r*.38,z+sin(k*PI/3)*r*.38)}};
const mLeg=mat(0xd9dcdc,.4,.3),legs3=[[-1.75,1.5],[1.75,1.5],[0,-4.6]].map(([x,z],i)=>{const g=piv(x,-.45,z),o=Math.sign(x),nose=i==2;
  tube(g,V3(),V3(o*.1,-.82,0),.1,mLeg);tube(g,V3(o*.1,-.8,0),V3(o*.12,-1.34,0),.06,mSteel);tube(g,V3(0,-.05,nose?.95:-.95),V3(o*.08,-.72,0),.05,mLeg);tube(g,V3(o*.1,-.72,.1),V3(o*.1,-1.0,.26),.028,mLeg);tube(g,V3(o*.1,-1.0,.26),V3(o*.12,-1.28,.08),.028,mLeg);tube(g,V3(o*.1+.1,-.1,.05),V3(o*.12+.08,-1.2,.05),.012,mDark);
  if(nose){for(const q of[-1,1])wheel(g,q*.17,-1.44,0,.31,.19);noMask(add(g,new THREE.SphereGeometry(.075,12,10),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.8,4.3)}),.0,-.72,-.13));add(g,new THREE.CylinderGeometry(.1,.08,.1,14),mDark,0,-.72,-.08,PI/2)}else{wheel(g,o*.3,-1.33,0,.42,.27);add(g,new THREE.CylinderGeometry(.2,.2,.1,18),mDark,o*.14,-1.33,0,0,0,PI/2)}return g});

"""
s=s[:i]+f35+s[j:]
# foil/piv are now used by the Sirocco too: hoist (function foil is hoisted); early materials
r("const mHull2=","const mFin=mat(0xc6cace,.32,.8,{side:THREE.DoubleSide}),mGlassD=new THREE.MeshPhysicalMaterial({color:0x120a18,roughness:.05,metalness:.7,clearcoat:1});\nconst mHull2=")
# nav lights / masks / cockpit
r("const maskCam=","cam.layers.enable(1);const maskCam=")
r("Q.glass.visible=view!=1||!playing;","Q.glass.visible=view!=1||!playing;pilots.forEach(p=>p.visible=Q.glass.visible);")
r("[Q.jet?['Mach'","[Q.jet?['Mach'") 
r("  if(Q.jet&&!S.landed&&S.v.length()<120&&!S.mode)","  dash.scale.set(Q.jet?1.42:1,Q.jet?1.12:1,1);sideP.forEach(m=>m.visible=!Q.jet);\n  if(Q.jet&&!S.landed&&S.v.length()<120&&!S.mode)")
r("function instruments(hd){const g=dg;","""const mapC=document.createElement('canvas');mapC.width=mapC.height=40;const mg=mapC.getContext('2d');
function panorama(hd){const g=dg,W=1024,a=hd*PI/180,c=cos(a),s=sin(a),T=(t,x,y,f=26,col='#d6ffe6',al='left')=>{g.font=`600 ${f}px "Saira Condensed",sans-serif`;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y)};
  g.fillStyle='#06100d';g.fillRect(0,0,W,320);const im=mg.createImageData(40,40),D=5200; // left: moving map from the real terrain, heading up
  for(let j=0;j<40;j++)for(let i=0;i<40;i++){const r=(i-19.5)/20*D/2,f=(27-j)/20*D/2,h=at(H,(S.p.x+r*c+f*s)/CELL|0,(S.p.z+r*s-f*c)/CELL|0),k=(j*40+i)*4,q=clamp(h/300),dg2=h>S.p.y-30;im.data.set(h<0?[14,92,98,255]:dg2?[190,52,34,255]:[24+q*120,62+q*96,40+q*50,255],k)}
  mg.putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(mapC,12,12,296,296);g.save();g.beginPath();g.rect(12,12,296,296);g.clip();const pt=(x,z)=>{const dx=wrap(x-S.p.x),dz=wrap(z-S.p.z);return[160+(dx*c+dz*s)/D*2*148,212-(dx*s-dz*c)/D*2*148]};
  for(const m of masts){const[x,y]=pt(m.x,m.z);g.fillStyle=m.found?'#6d8':'#7ff3ff';g.beginPath();g.moveTo(x,y-9);g.lineTo(x+7,y);g.lineTo(x,y+9);g.lineTo(x-7,y);g.fill()}{const[x,y]=pt(station.x,station.z);g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(x-7,y-7,14,14)}if(ST.i>.1){const[x,y]=pt(ST.x,ST.z);g.strokeStyle='#ffb070';g.lineWidth=4;g.beginPath();g.arc(x,y,ST.r/D*296,0,7);g.stroke()}
  g.fillStyle='#fff';g.beginPath();g.moveTo(160,198);g.lineTo(170,226);g.lineTo(160,219);g.lineTo(150,226);g.fill();g.restore();
  eul.setFromQuaternion(S.q);g.save();g.beginPath();g.rect(324,12,376,296);g.clip();g.translate(512,160);g.rotate(eul.z);const y0=eul.x*430;g.fillStyle='#1d5f88';g.fillRect(-400,-900,800,1800);g.fillStyle='#6d4a2b';g.fillRect(-400,y0,800,900);g.strokeStyle=g.fillStyle='#fff';g.lineWidth=2.5;for(let p=-80;p<=80;p+=10){const y=y0-p*7.5,w=p?(p%20?38:62):190;g.beginPath();g.moveTo(-w,y);g.lineTo(w,y);g.stroke();if(p&&p%20==0)T(abs(p),w+8,y+8,22,'#fff')}g.restore();
  g.strokeStyle='#ffd34d';g.lineWidth=5;g.beginPath();g.moveTo(432,160);g.lineTo(482,160);g.lineTo(497,174);g.moveTo(592,160);g.lineTo(542,160);g.lineTo(527,174);g.stroke();g.fillStyle='#06100dcc';g.fillRect(328,136,92,46);g.fillRect(604,136,92,46);T(Math.round(S.v.length()*3.6),374,170,34,'#fff','center');T(Math.round(S.p.y),650,170,34,'#fff','center');T(String(Math.round(hd)%360).padStart(3,'0'),512,42,30,'#fff','center');
  const th=S.mode?S.eff:S.effC,bar=(y,l,v,f,col='#58e08a')=>{T(l,718,y,24,'#9fc9b2');T(v,1008,y,28,'#fff','right');g.fillStyle='#17332a';g.fillRect(718,y+8,290,9);g.fillStyle=col;g.fillRect(718,y+8,290*clamp(f),9)};
  bar(44,'Thrust',Math.round(th*100)+'%',th/1.5,S.ab>.1?'#ff9a3c':'#58e08a');bar(96,'Mach',(S.ias/340).toFixed(2),S.ias/370);bar(148,'Load',S.g.toFixed(1)+' g',S.g/7,S.g>6.3?'#ff5a3c':'#58e08a');bar(200,'Angle of attack',(S.alpha*57.3).toFixed(0)+'°',max(0,S.alpha*57.3)/30);
  const tg=(x,y,w,l,on)=>{g.fillStyle=on?'#1f8f55':'#122a22';g.fillRect(x,y,w,34);T(l,x+w/2,y+25,21,on?'#fff':'#5d8572','center')};tg(718,234,140,'Lift fan',S.hm>.9);tg(868,234,140,'Gear down',S.gear>.9);tg(718,274,140,'Afterburner',S.ab>.1);tg(868,274,140,'Speed brake',S.brake>.2);dashT.needsUpdate=true}
function instruments(hd){if(Q.jet)return panorama(hd);const g=dg;""")
# ---------- movement of the new parts
r("body2.position.y=.012*cos(2*(S.phase||0))*a}","""body2.position.y=.012*cos(2*(S.phase||0))*a;
  tur.rotation.y=playing?look.x:.5*sin(U.uTime.value*.4);const b0=(NS+1)*(NC+1)+(HS+1)*(HC+1),A3=V3(),B3=V3(),DD=V3(),UP=V3(0,1,0);
  rams.forEach((m,i)=>{const pa=sails[m.q>0?1:0][0].geometry.attributes.position.array,k=(b0+3*(NR+1)+(i%2?2:5))*3;B3.set(pa[k]+m.q*1.75,pa[k+1]+.52,pa[k+2]-.5);DD.copy(B3).sub(m.a);const l=DD.length();DD.divideScalar(l);
    m.sl.quaternion.setFromUnitVectors(UP,DD);m.rod.quaternion.copy(m.sl.quaternion);const sl=min(.8,l*.6);m.sl.scale.y=sl;m.sl.position.copy(m.a).addScaledVector(DD,sl/2);m.rod.scale.y=l;m.rod.position.copy(m.a).addScaledVector(DD,l/2)})}""")
r("fins.forEach(g=>{g.rotation.x=-clamp(I.pitch*.3,-.3,.3);g.rotation.y=clamp(-I.yaw*.4,-.4,.4)});","fins.forEach((g,i)=>g.quaternion.setFromAxisAngle(g.ax,clamp(-I.yaw*.45+(i?1:-1)*I.pitch*.3,-.5,.5)));")
cut("  jet.flap.forEach(","  abM.uniforms.a.value",r"""  const T=U.uTime.value,bz=calm?0:.012*ss(60,160,S.ias)+.02*ss(.15,.35,S.alpha),fl=k=>bz*sin(T*47+k*2),ro=(g,x)=>g.quaternion.setFromAxisAngle(g.ax,x);
  jet.slat.forEach((g,i)=>ro(g,-(.42*ss(.05,.26,S.alpha)+.3*h)*1));
  jet.flap.forEach(([f,q],i)=>ro(f,.62*h+.2*S.gear*(1-h)+.12*ss(.08,.3,S.alpha)-js.p*.22-js.r*q*.8+(i?-1:1)*0-S.brake*.35+fl(i)));
  jet.stab.forEach(([f,q],i)=>f.rotation.x=js.p*-.8-js.r*q*.45-.1*h+fl(i+3));jet.rud.forEach((f,i)=>ro(f,js.y+(i?1:-1)*S.brake*.45+fl(i+5)*.5));
  const nzl=v*(1.62-clamp(S.af*Q.vec/G,-.25,.45));noz.seg.forEach(g=>{g.rotation.x=nzl/3;g.rotation.y=js.y*.12*v});noz.tip.children.forEach(p=>p.children.forEach?.(b=>{if(b.petal)b.rotation.x=.27-.2*S.ab-.08*h}));
  fanDoor.rotation.x=-.035+h*1.2;fan.visible=S.hm>.02;fanB.rotation.y-=dt*(10+S.eff*46)*v;jet.door.forEach(([d,q])=>d.rotation.z=q*h*1.5);jet.aux.forEach(([d,q])=>d.rotation.z=-q*h*1.25);jet.gd.forEach(([d,q])=>d.rotation.z=q*ss(.05,.6,S.gear)*1.5);jet.post.forEach(m=>m.material.color.setRGB(1.6*v,.6*v,.25*v));
""")
r("const lit=S.p.y-SH[","""for(const n of NAV){const t=U.uTime.value%1.4,k=n.mode==1?(t<.06||(t>.16&&t<.22)?2.2:.05):n.mode==2?ss(.4,.1,U.uSun.value.y)*.9+.12:1;n.m.material.color.copy(n.c).multiplyScalar(k)}
  const lit=S.p.y-SH[""")
# ---------- flares
r("/* ---------- Time of day ---------- */","""/* ---------- Flares ---------- */
const FN=48,fP=new Float32Array(FN*3).fill(-1e5),fA=new Float32Array(FN),fV=[...Array(FN)].map(()=>[0,0,0,0]);let fi=0,fq=0,fT2=0;
const fGeo=new THREE.BufferGeometry();fGeo.setAttribute('position',new THREE.BufferAttribute(fP,3));fGeo.setAttribute('a',new THREE.BufferAttribute(fA,1));
const flares=new THREE.Points(fGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uPx:dMat.uniforms.uPx},vertexShader:'attribute float a;uniform float uPx;varying float v;void main(){v=a;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(3.6*uPx/max(-m.z,1.),260.);}',fragmentShader:'varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(14.,7.5,2.8)*(exp(-r*r*70.)*3.+.10*exp(-r*r*9.))*v*step(r,1.),1.);}'}));flares.frustumCulled=false;flares.renderOrder=16;scene.add(flares);
const popFlares=()=>{if(playing&&!S.landed&&!S.dead&&fq<1)fq=16};
function flareTick(dt){fT2-=dt;while(fq>0&&fT2<=0){fT2+=.09;fq--;const q=fq%2?1:-1,o=V3(q*1.2,-.4,2.4).applyQuaternion(S.q).add(S.p),v=V3(q*(13+rnd()*7),-7-rnd()*5,6).applyQuaternion(S.q).add(S.v);fP.set([o.x,o.y,o.z],fi*3);fV[fi]=[v.x,v.y,v.z,3.6+rnd()];fi=(fi+1)%FN}if(fT2<0)fT2=0;
  for(let i=0;i<FN;i++){const v=fV[i];if(v[3]<=0){fA[i]=0;continue}v[3]-=dt;const d=exp(-dt*.95);v[0]*=d;v[1]=v[1]*d-9*dt;v[2]*=d;for(let c=0;c<3;c++)fP[i*3+c]+=v[c]*dt;if(fP[i*3+1]<gAt(fP[i*3],fP[i*3+2])+.3)v[3]=min(v[3],.3);fA[i]=min(1,v[3]*1.6)*(.85+.15*sin(U.uTime.value*50+i*9))}
  fGeo.attributes.position.needsUpdate=fGeo.attributes.a.needsUpdate=true}

/* ---------- Time of day ---------- */""")
r("camera(dt);stormTick(dt);mix()}","camera(dt);stormTick(dt);flareTick(dt);mix()}")
r("dP[i*3+k]+=o}}\n}","dP[i*3+k]+=o;for(let i=0;i<FN;i++)fP[i*3+k]+=o}}\n}")
r("if(e.code=='KeyG')landMode()","if(e.code=='KeyG')landMode();if(e.code=='KeyX')popFlares()")
r("[5,landMode]]","[5,landMode],[4,popFlares]]")
r("<dt>C</dt><dd>Change aircraft</dd>","<dt>C</dt><dd>Change aircraft</dd>\n<dt>X</dt><dd>Drop flares</dd>")
r("in the Sirocco, a silver ornithopter with sail wings, or in an F-35B jet.","in the Sirocco, an armoured silver ornithopter with sail wings, or in an F-35B jet.")
r("a silver sail-winged ornithopter,","an armoured silver ornithopter with sail wings,")
r("window.SW={landMode,","window.SW={popFlares,look2:null,jet,noz,landMode,")
open('index.html','w').write(s)
