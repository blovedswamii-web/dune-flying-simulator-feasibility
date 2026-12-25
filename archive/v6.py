s=open('index.v5.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    assert s.count(a)==1,(s.count(a),a); i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---------- paint: planar atlas in metres (top half, underside half, side view)
cut("const jetT=canv(","jetT.wrapS",r"""const PM=196,jetT=canv(3072,3072,g=>{const B='#4d4a44',L='#77736a',D='#34322e',tz=z=>(z+7.8)*PM;g.fillStyle=B;g.fillRect(0,0,3072,3072);
  for(let i=0;i<260;i++){const x=rnd()*3072,y=rnd()*3072,q=90+rnd()*260,a=g.createRadialGradient(x,y,0,x,y,q);a.addColorStop(0,rnd()<.5?'rgba(120,114,102,.10)':'rgba(24,23,21,.12)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(x-q,y-q,2*q,2*q)}
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(${rnd()<.5?'170,164,150':'20,20,18'},${rnd()*.06})`;g.fillRect(rnd()*3072,rnd()*3072,rnd()*120,1+rnd()*2)}
  const row=f=>(z,v)=>[tz(z),f(v)],top=row(x=>x*PM),bot=row(x=>1083+x*PM),side=row(y=>2166+(3-y)*PM);
  const line=(P,pts,c,w,close)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='miter';g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...P(...p)));close&&g.closePath();g.stroke()};
  const fill=(P,pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(p=>g.lineTo(...P(...p)));g.fill()};
  const pan=(P,z0,v0,z1,v1,n=4,d=.07,f=0)=>{const p=[];for(let k=0;k<=n;k++)p.push([z0+(k%2?-d:0),v0+(v1-v0)*k/n]);for(let k=n;k>=0;k--)p.push([z1+(k%2?d:0),v0+(v1-v0)*k/n]);if(f)fill(P,p,f);line(P,p,L,13,1);line(P,p,'#59554d',2,1)};
  const clip=(y,h,f)=>{g.save();g.beginPath();g.rect(0,y,3072,h);g.clip();f();g.restore()};
  for(const[P,y]of[[top,0],[bot,1083]])clip(y,1083,()=>{ // wings and tailplanes: light edge treatment, control-surface gaps, rivets
    line(P,[[-1.25,1.7],[1.5,5.45]],L,46);line(P,[[-.72,1.75],[1.9,5.35]],L,9);line(P,[[1.2,5.32],[3.4,5.32]],L,30);line(P,[[4.05,1.75],[3.12,5.4]],L,34);line(P,[[3.0,1.9],[2.68,5.25]],D,6);line(P,[[2.86,1.9],[2.54,5.25]],L,12);
    pan(P,1.75,4.72,2.35,5.12,2,.06);line(P,[[.9,2.2],[1.7,4.6]],D,2);line(P,[[2.0,2.2],[2.2,4.8]],D,2);for(const x of[2.7,3.5,4.3])line(P,[[-.7+(x-1.7)*.7,x],[3,x]],D,2);
    line(P,[[4.72,1.5],[6.3,3.45]],L,30);line(P,[[6.2,3.36],[7.6,3.36]],L,22);line(P,[[7.32,1.5],[7.55,3.4]],L,26)});
  // spine: rows of serrated access panels either side, ribbed engine-bay panels aft
  clip(0,1083,()=>{pan(top,-2.6,.86,-1.5,1.2,3);pan(top,-1.3,.92,.0,1.5,6,.09);pan(top,.25,.86,1.15,1.25,4);pan(top,.35,1.34,1.5,1.75,4);for(let k=0;k<6;k++)pan(top,1.72+k*.44,.34,2.02+k*.44,1.02,4,.04,'#403d38');line(top,[[1.55,.24],[4.4,.24]],L,14);line(top,[[1.55,1.14],[4.4,1.14]],L,14);pan(top,4.65,.1,5.2,.62,4);
    for(const[z,x,w,h]of[[-1.05,.3,.0,.0]])0;fill(top,[[.75,.12],[1.2,.05],[1.32,.2],[.95,.3]],'#aaa598');fill(top,[[2.6,.0],[2.95,.0],[3.05,.15],[2.75,.2]],'#aaa598');
    for(const z of[-7.05]){line(top,Array.from({length:12},(_,k)=>[z+(k%2?.1:0),k*.08]),L,10)}});
  clip(1083,1083,()=>{pan(bot,-2.3,.08,1.7,.88,8,.1);pan(bot,.6,1.05,2.2,1.7,5);pan(bot,-5.4,.0,-3.9,.26,3);pan(bot,2.3,.1,4.3,.7,6);line(bot,Array.from({length:12},(_,k)=>[-7.05+(k%2?.1:0),k*.08]),L,10);for(const z of[-6.2,-3.4,2.0,4.6])line(bot,[[z,0],[z,1.7]],D,2)});
  // side view: darker lower nose, outlined bays, inlet cheek, fins
  clip(2166,906,()=>{fill(side,[[-7.0,-.12],[-3.2,.12],[-3.2,-1],[-7.0,-.6]],'#3d3b37');line(side,[[-7.0,-.12],[-3.2,.12]],L,9);line(side,Array.from({length:10},(_,k)=>[-7.05+(k%2?.1:0),.3-k*.1]),L,10);
    pan(side,-6.5,-.42,-5.9,-.16,2,.06);pan(side,-4.75,-.55,-4.0,-.1,4,.06,'#33312d');pan(side,-2.75,-.45,-2.0,.12,4,.06);pan(side,-1.7,-.45,-.1,.1,6,.08,'#3e3b36');pan(side,.3,-.42,1.5,.08,4,.08);
    line(side,[[2.82,.4],[4.5,3]],L,34);line(side,[[4.5,2.93],[6.1,2.93]],L,26);line(side,[[5.98,.5],[6.05,3]],L,26);line(side,[[5.25,.5],[5.6,2.95]],D,6);line(side,[[5.12,.5],[5.48,2.95]],L,11);pan(side,3.7,.85,4.7,1.15,2,.05);for(const y of[1.3,2,2.5])line(side,[[3.3,y],[5.2,y]],D,2)});
  g.fillStyle='rgba(28,27,25,.75)';for(let z=-6.4;z<5.4;z+=.4)for(let v=.1;v<1.7;v+=.055){g.fillRect(tz(z),v*PM,2.4,2.4);g.fillRect(tz(z),1083+v*PM,2.4,2.4);if(v<1.2)g.fillRect(tz(z),2166+(2.2+v)*PM,2.4,2.4)}});
""")
r("jetT.wrapS=jetT.wrapT=jetW.wrapS=jetW.wrapT=RP;\n","jetT.anisotropy=8;\n")
r("const mJet=mat(0xffffff,.52,.2,{map:jetT}),mJet2=mat(0xffffff,.52,.2,{map:jetW,side:THREE.DoubleSide}),mJetE=mat(0x868d92,.55,.2)","const mJet=mat(0xffffff,.4,.5,{map:jetT,side:THREE.DoubleSide}),mJet2=mJet,mJetE=mat(0x4d4a44,.42,.5)")
r("color:0x5a3d12,roughness:.04,metalness:.4,transparent:true,opacity:.42","color:0x17120a,roughness:.03,metalness:.55,transparent:true,opacity:.68")
# ---------- airframe
cut("const hullJ=add(body3,","pilot(body3,",r"""const hullJ=add(body3,hullGeo([[-7.8,-.1,.012,-.115,.025,-.13,.012,-.145,-.155],[-7.6,-.01,.1,-.03,.16,-.13,.1,-.23,-.25],[-7,.16,.27,.08,.43,-.12,.27,-.41,-.46],[-6.2,.35,.46,.23,.71,-.08,.45,-.55,-.62],[-5.2,.52,.62,.38,.97,-.02,.63,-.66,-.74],[-4.2,.66,.72,.5,1.13,.06,.75,-.74,-.83],[-3.2,.87,.8,.63,1.2,.14,.84,-.81,-.91],[-2.2,1.04,.78,.72,1.16,.18,.84,-.82,-.92],[-1.4,1.0,.6,.7,.9,.2,.6,-.6,-.7]]),mJet);
/* Blended centre body. Half section: top, shoulder, junction, outer top corner | outer bottom corner | inner bottom, keel. */
const BS=[[-3.3,.83,.78,.58,1.1,.32,1.74,.3,1.66,-.5,1.05,-.84,-.88],[-2.2,1.07,.82,.76,1.24,.5,1.84,.33,1.74,-.58,1.1,-.92,-.98],[-.8,1.18,.86,.9,1.34,.62,1.9,.31,1.78,-.6,1.1,-.95,-1.03],[.8,1.16,.86,.92,1.36,.63,1.92,.26,1.76,-.52,1.08,-.9,-1],[2.6,1.04,.78,.84,1.3,.57,1.86,.22,1.6,-.36,1,-.74,-.84],[4.4,.86,.64,.7,1.12,.48,1.74,.2,1.42,-.14,.8,-.5,-.64],[5.7,.68,.5,.55,.88,.38,1.6,.18,1.2,.0,.55,-.36,-.5]];
{const p=[],ix=[],sub=6,n=(BS.length-1)*sub+1,cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  const run=(f,K)=>{const o=p.length/3;for(let i=0;i<n;i++){const a=min(floor(i/sub),BS.length-2),t=i/sub-a,v=BS[0].map((_,k)=>k?cr(BS[max(a-1,0)][k],BS[a][k],BS[a+1][k],BS[min(a+2,BS.length-1)][k],t):lerp(BS[a][0],BS[a+1][0],t)),c=f(v),m=c.length-1;for(let k=0;k<=K;k++){const g=k/K*m,j=min(floor(g),m-1),e=g-j,P=q=>c[clamp(q,0,m)],X=[0,1].map(d=>m<2?lerp(c[0][d],c[1][d],e):cr(P(j-1)[d],P(j)[d],P(j+1)[d],P(j+2)[d],e));p.push(X[0],X[1],v[0]-max(0,abs(X[0])-1.1)*.85*clamp((-1.4-v[0])/1.9))}}
    for(let i=0;i<n-1;i++)for(let k=0;k<K;k++){const a=o+i*(K+1)+k,b=a+K+1;ix.push(a,b,a+1,a+1,b,b+1)}};
  run(v=>[[-v[6],v[7]],[-v[4],v[5]],[-v[2],v[3]],[0,v[1]],[v[2],v[3]],[v[4],v[5]],[v[6],v[7]]],42);run(v=>[[v[6],v[7]],[v[8],v[9]]],6);run(v=>[[-v[8],v[9]],[-v[6],v[7]]],6);run(v=>[[v[8],v[9]],[v[10],v[11]],[0,v[12]],[-v[10],v[11]],[-v[8],v[9]]],28);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();add(body3,g,mJet)}
const glass3=add(body3,loft([[-6.25,.05,.03,.33,2],[-5.6,.4,.36,.38,2],[-4.7,.6,.66,.48,2.1],[-3.8,.63,.74,.58,2.1],[-2.95,.5,.5,.74,2],[-2.2,.28,.2,.9,2]],40),mGold);glass3.castShadow=false;glass3.renderOrder=20;
{const c=[];for(let k=0;k<=24;k++)c.push(V3(cos(k*PI/24)*.625,.56+sin(k*PI/24)*.745,-4.12));add(body3,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),30,.018,6),mDark)} // canopy bow
""")
r("pilot(body3,0,.6,-3.55,","pilot(body3,0,.55,-3.65,")
cut("function nacelle(q){","function foil(a,ca",r"""function nacelle(q){ // dark duct behind the angular lip, and the diverterless bump
  const D=[[-3.3,1.1,.28,1.7,.265,1.62,-.47,1.07,-.8],[-2.2,1.0,.3,1.62,.2,1.54,-.44,.95,-.7],[-.9,.7,.3,1.2,.2,1.15,-.4,.7,-.6]],p=[],ix=[];
  for(const v of D)for(let k=0;k<5;k++){const c=k%4,x=v[1+c*2];p.push(q*x,v[2+c*2],v[0]-(v[0]<-3?max(0,x-1.1)*.85:0)+.01)}for(let i=0;i<2;i++)for(let k=0;k<4;k++){const a=i*5+k,b=a+5;ix.push(a,b,a+1,a+1,b,b+1)}ix.push(10,11,12,10,12,13);
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();add(body3,g,mat(0x1b1b1a,.8,.1,{side:THREE.DoubleSide}));
  const b=add(body3,new THREE.SphereGeometry(1,28,20),mJetE,q*.92,-.16,-3.15);b.scale.set(.4,.42,1.15);
  const t=add(body3,hullGeo([[4.6,.2,.12,.18,.3,.1,.1,.0,-.02],[5.8,.2,.14,.18,.32,.12,.12,.02,0],[7.1,.15,.05,.14,.1,.12,.05,.1,.09]]),mJet,q*1.36,.03,0)}
""")
cut("  foil([q*1.55,.17,-2.6]","  const st=piv(",r"""  foil([q*1.62,.3,-2.75],2.8,[q*2.0,.21,-.82],.85,.022,mJet2); // chine running back into the wing
  foil([q*1.6,.2,-1.05],4.12,[q*5.35,.08,1.5],1.16,.046,mJet2);
  const sl=hinged([q*1.95,.19,-.86],.42,[q*5.33,.08,1.45],.24,.12);sl.children[0].position.z=-.16;jet.slat.push(sl);
  jet.flap.push([hinged([q*1.98,.19,3.0],1.0,[q*5.2,.085,2.64],.5,.06),q]);
""")
r("foil([0,0,-1.35],2.55,[q*1.85,-.02,.1],1.5,.045,mJet2,st)","foil([0,0,-1.4],2.6,[q*1.9,-.02,.2],1.22,.04,mJet2,st)")
r("foil([q*1.3,.5,3.2],2.1,[q*2.13,2.72,4.72],1.02,.05,mJet2);const ru=hinged([q*1.3,.52,5.32],.72,[q*2.12,2.68,5.76],.4,.055)","foil([q*1.22,.42,2.85],2.42,[q*2.2,2.95,4.52],1.06,.045,mJet2);const ru=hinged([q*1.24,.46,5.28],.74,[q*2.19,2.92,5.59],.44,.05)")
r("piv(q*.6,.99,.55)","piv(q*.6,1.05,.55)");r("piv(q*2.02,-.42,1.35)","piv(q*1.74,-.55,1.35)")
r("lamp(body3,q*2.15,2.72,5.3,","lamp(body3,q*2.21,2.97,5.2,");r("strip(body3,q*1.72,1.75,4.6,.5,.08,PI/2,0);","")
r("strip(body3,q*5.28,.1,2.55,.4,.05,PI/2);","")
r("mGlassD,0,-.62,-5.95","mGlassD,0,-.62,-5.95",0)
r("flatShading:true}),0,-.62,-5.95,.1)","flatShading:true}),0,-.7,-5.95,.1)");r("add(body3,k,mJetE,0,-.5,-5.95,.1)","add(body3,k,mJetE,0,-.59,-5.95,.1)")
r("plate(body3,[[-.13,-.62],[.13,-.55],[.13,.55],[-.13,.62]],.012,mJetE,.6,.42,-4.9,0,0,-.72); // refuelling-probe door","{const b=add(body3,new THREE.SphereGeometry(1,28,16),mJetE,-1.42,.5,-1.15);b.scale.set(.2,.17,1.35)} // left shoulder fairing")
# paint projection + decals, after all jet parts exist
r("/* ---------- Aircraft data (SI units)",r"""/* Project the paint onto every painted part, in rest pose, then lay the markings on the skin. */
{body3.updateMatrixWorld(true);const inv=body3.matrixWorld.clone().invert(),M=new THREE.Matrix4(),v=V3(),skin=[];
  body3.traverse(o=>{if(!o.isMesh||o.material!==mJet)return;skin.push(o);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,P=g.attributes.position,uv=new Float32Array(P.count*2);M.multiplyMatrices(inv,o.matrixWorld);const t=[V3(),V3(),V3()],n=V3(),e=V3();
    for(let i=0;i<P.count;i+=3){for(let k=0;k<3;k++)t[k].fromBufferAttribute(P,i+k).applyMatrix4(M);n.copy(t[1]).sub(t[0]).cross(e.copy(t[2]).sub(t[0])).normalize();const m=(t[0].y+t[1].y+t[2].y)/3;let up=n.y;if(o.parent!==body3||abs(up)>.97)up=n.y;
      for(let k=0;k<3;k++){const a=t[k],row=abs(n.y)<.5?2166+(3-a.y)*PM:up>0?abs(a.x)*PM:1083+abs(a.x)*PM;uv[(i+k)*2]=(a.z+7.8)*PM/3072;uv[(i+k)*2+1]=1-row/3072}}
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2));o.geometry=g});
  const decal=(o,d,up,w,h,tex)=>{const c=new THREE.Raycaster(V3(...o),V3(...d)).intersectObjects(skin,false)[0];if(!c)return;const n=c.face.normal.clone().transformDirection(c.object.matrixWorld);if(n.dot(V3(...d))>0)n.negate();const X=V3(...up).cross(n).normalize(),Y=n.clone().cross(X);const m=add(body3,new THREE.PlaneGeometry(w,h),mat(0xffffff,.5,.3,{map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,n));m.position.copy(c.point).addScaledVector(n,.012);m.castShadow=false;m.renderOrder=2};
  const word=(t,c='#a9a498')=>canv(512,256,g=>{g.clearRect(0,0,512,256);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font='700 210px "Saira Condensed",sans-serif';g.fillText(t,256,136)});
  const star=canv(512,256,g=>{const c='#aaa598',d='#3a3833';g.fillStyle=c;g.fillRect(30,92,452,72);g.fillStyle=d;g.fillRect(44,106,424,44);g.fillStyle=c;g.fillRect(44,121,424,14);g.beginPath();g.arc(256,128,104,0,7);g.fill();g.fillStyle=d;g.beginPath();g.arc(256,128,92,0,7);g.fill();g.fillStyle=c;g.beginPath();for(let k=0;k<10;k++){const a=-PI/2+k*PI/5,R=k%2?35:91;g.lineTo(256+cos(a)*R,128+sin(a)*R)}g.fill()});
  const n07=word('07'),code=word('SW');
  decal([-4.1,3,1.9],[0,-1,0],[0,0,-1],1.15,.575,star);decal([4.1,-3,1.9],[0,1,0],[0,0,-1],1.15,.575,star);
  for(const q of[-1,1]){decal([q*6,-.28,-5.45],[-q,0,0],[0,1,0],.52,.26,n07);decal([q*6,2.1,4.75],[-q,0,0],[0,1,0],.95,.475,code);decal([q*6,-.12,-.75],[-q,0,0],[0,1,0],.7,.35,star);
    const f=body3.children.length;decal([q*6,2.62,5.0],[-q,0,0],[0,1,0],.42,.21,n07)}}

/* ---------- Aircraft data (SI units)""")
# ---------- Sirocco: worn metal and a canopy that opens when parked
r("  g.strokeStyle='#3d454d';g.lineWidth=2.5;for(const x of[330","""  for(let i=0;i<900;i++){const x=rnd()*2048,y=rnd()*1024,w=30+rnd()*190;g.fillStyle=`rgba(${rnd()<.6?'92,70,48':'228,226,220'},${rnd()*.13})`;g.fillRect(x,y,w,1+rnd()*5)}
  {const d=g.createLinearGradient(0,512,0,1024);d.addColorStop(0,'rgba(150,108,66,0)');d.addColorStop(.5,'rgba(150,108,66,.34)');d.addColorStop(1,'rgba(150,108,66,0)');g.fillStyle=d;g.fillRect(0,512,2048,512)}
  for(let i=0;i<260;i++){g.fillStyle='rgba(235,234,230,.55)';g.fillRect([330,470,640,820,1000,1180,1340,1500][i%8]+rnd()*14-7,rnd()*1024,2+rnd()*9,1+rnd()*3)}
  g.strokeStyle='#3d454d';g.lineWidth=2.5;for(const x of[330""")
i=s.index("const glass2=add(body2,");s=s[:i]+"const canP=new THREE.Group();canP.position.set(0,.8,.3);body2.add(canP);const canG=new THREE.Group();canG.position.set(0,-.8,-.3);canP.add(canG);\n"+s[i:].replace("const glass2=add(body2,","const glass2=add(canG,",1)
i=s.index("// armoured canopy frame");j=s.index("pilot(body2,",i);s=s[:i]+s[i:j].replace("tube(body2,","tube(canG,")+s[j:]
r("  tur.rotation.y=","  canP.rotation.x+=((S.landed&&playing&&view!=1?.62:0)-canP.rotation.x)*(1-exp(-dt*1.6));tur.rotation.y=")
open('index.html','w').write(s)
