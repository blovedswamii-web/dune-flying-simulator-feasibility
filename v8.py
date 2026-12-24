s=open('index.v7.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
# ---------- terrain: higher dunes, star dunes, taller cliffs, lone buttes, fewer lakes
r("lake=ss(.2,.36,ln)","lake=ss(.33,.47,ln)")
r("const A=104+62*clamp(","const A=138+80*clamp(")
r("let h=34+mac*46+big+med+sm;","""let h=38+mac*62+big+med+sm;
  const sa=ss(.02,.4,pn(u,v,4,31)-max(rn,0)*.6);if(sa>0){const q=max(0,1-abs(pn(u,v,8,32)+.32*pn(u,v,16,33)+.05*pn(u,v,64,34))*3.1);h+=sa*150*q*sqrt(q)} // star dunes: long, winding arms""")
r("const top=215+120*pn(u,v,8,24)+34*er+16*e2;","const top=300+170*pn(u,v,8,24)+38*er+18*e2;")
r("  out[0]=h;out[1]=m;","""  if(m<.02&&lake<.01){const b=pn(u,v,32,35)*.85+pn(u,v,64,36)*.28,f=ss(.47,.54,b)*ss(-.12,.1,rn);if(f>0){const st=f*3,si=floor(st);h=lerp(h,h*.4+120+110*pn(u,v,16,37)+20*pn(u,v,128,23),(si+ss(.2,.7,st-si))/3);m=max(m,f)}} // lone buttes
  out[0]=h;out[1]=m;""")
r("arches=[],masts=[],station=","arches=[],masts=[],towns=[],groves=[],solids=[],station=")
r("  // Rock arches stand on sand","""  // Towns stand on level ground in the shelter of rock; glass groves stand out in the dunes
  const names=['Karrun','Osmet','Vel Tessa','Ondry'];for(const lim of[45,80,140])for(let n=0;n<9000&&towns.length<4;n++){const x=rnd()*P,z=rnd()*P,h=hAt(x,z);if(h<8||at(ROCK,x/CELL|0,z/CELL|0)>.01||!far(towns,x,z,3400)||hypot(wrap(x-station.x),wrap(z-station.z))<(towns.length?2600:1500)||(!towns.length&&hypot(wrap(x-station.x),wrap(z-station.z))>3600))continue;
    let lo=1e9,hi=-1e9,rk=0;for(let a=0;a<10;a++){const X=x+cos(a*PI/5)*190,Z=z+sin(a*PI/5)*190,q=hAt(X,Z);lo=min(lo,q);hi=max(hi,q);rk+=at(ROCK,(x+cos(a*PI/5)*520)/CELL|0,(z+sin(a*PI/5)*520)/CELL|0)>.4;if(at(ROCK,X/CELL|0,Z/CELL|0)>.05||q<4)hi=1e9}
    if(hi-lo>lim||rk<1)continue;towns.push({x,z,y:(lo+hi)/2,a:rnd()*6,name:names[towns.length]})}
  for(const T of towns){const ti=T.x/CELL|0,tj=T.z/CELL|0;for(let b=-46;b<=46;b++)for(let a=-46;a<=46;a++){const k=((tj+b)&N-1)*N+((ti+a)&N-1);H[k]=lerp(T.y,H[k],ss(165,360,hypot(a,b)*CELL))}}
  for(let n=0;n<40000&&groves.length<16;n++){const x=rnd()*P,z=rnd()*P,h=hAt(x,z);if(h<14||at(ROCK,x/CELL|0,z/CELL|0)>0||hypot(...slope(x,z))>.4||!far(groves,x,z,1500)||!far(towns,x,z,900)||hypot(wrap(x-station.x),wrap(z-station.z))<(groves.length?800:600))continue;groves.push({x,z,name:'Glass grove'})}
  // Rock arches stand on sand""")
r("if(h<4||r>.02||!far(arches,x,z,2600)","if(h<4||r>.02||!far(towns,x,z,700)||!far(arches,x,z,2600)")
# ---------- ground look: bleached crests, darker iron streaks, glass near groves
r("  float cr=smoothstep(10.,1.,","""  float hi=smoothstep(90.,300.,vW.y);sand=mix(sand,vec3(.80,.56,.36),hi*.4);
  float iron=smoothstep(.52,.74,texture2D(uNoise,vec2(dot(p,WD)/3100.,dot(p,vec2(-WD.y,WD.x))/520.)).r)*(1.-smoothstep(.1,.34,sl));sand=mix(sand,vec3(.40,.215,.15),iron*.5);
  float cr=smoothstep(10.,1.,""")
r("st=smoothstep(.27,.46,st)","st=smoothstep(.23,.42,st)")
# ---------- towns and groves
r("  const S=[C(34,37,3,0,-1.4,0,","""  // town: tall slotted wind towers around half-buried cistern domes, joined by curved walls
  const och=[.56,.40,.27],pale=[.70,.60,.47],T=[],tw0=[];let sd=11;const q=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const box=(w,h,d,x,y,z,a,col)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateY(a);g.translate(x,y+h/2,z);T.push(paint(g,...col))};
  for(let k=0;k<34;k++){const a=k*2.4+q(),R=14+sqrt(k/34)*125,x=cos(a)*R,z=sin(a)*R,h=(16+q()*30)*(1.25-R/190)+(k<3?26:0),w=4.5+q()*4,rot=q()*PI;if(tw0.some(t=>hypot(t.x-x,t.z-z)<t.w+w+3))continue;tw0.push({x,z,w,h:h+6});
    const g=new THREE.CylinderGeometry(w*.62,w,h,6);g.translate(x,h/2-2,z);T.push(paint(g,...(q()<.5?och:pale)));
    for(let j=0;j<4;j++){const b=rot+j*PI/2;box(w*.16,h*.34,w*.55,x+cos(b)*w*.62,h*.6,z-sin(b)*w*.62,b,dk)}
    const cap=new THREE.CylinderGeometry(w*.86,w*.66,1.6,6);cap.translate(x,h-1.4,z);T.push(paint(cap,...teal));
    if(k%2){const f=new THREE.CylinderGeometry(w*1.0,w*.1,4.2,3,1,true);f.rotateY(rot);f.translate(x,h+1.6,z);T.push(paint(f,...pale))}
    for(let j=0;j<5;j++){const b=q()*6.3,y=2+q()*h*.5,rr=lerp(w,w*.62,y/h)*.93;box(.35,1.1,.8,x+cos(b)*rr,y,z-sin(b)*rr,b,q()<.7?[2.9,1.95,1.3]:dk)}
    C(.12,.12,7+q()*6,x,h,z,dk,4)}
  for(let k=0;k<11;k++){const a=k*.571+.3,R=62+(k%3)*30,rr=9+q()*9,x=cos(a)*R,z=sin(a)*R;if(tw0.some(t=>hypot(t.x-x,t.z-z)<t.w+rr))continue;const g=new THREE.SphereGeometry(rr,28,10,0,2*PI,0,PI/2);g.scale(1,.55,1);g.translate(x,-.5,z);T.push(paint(g,...pale),C(rr*1.02,rr*1.06,2.2,x,-.6,z,teal,28))}
  for(const R of[52,98,146])for(let k=0;k<40;k++){if((k*7+R)%11<3)continue;const a=k*PI/20;box(R*.16,R>120?7:3.5,1.6,cos(a)*R,-1,sin(a)*R,PI/2-a,och)}
  inst(merge(T),plain,towns);for(const t of towns)for(const b of tw0){const c=cos(t.a),s=sin(t.a);solids.push({x:t.x+b.x*c+b.z*s,z:t.z-b.x*s+b.z*c,y:t.y+b.h,r:b.w+1.5,m:'You hit a wind tower'})}
  // glass groves: fused, branching spires left by lightning
  const sp=[],br=(x,y,z,dx,dz,h,r0,lv)=>{const g=new THREE.CylinderGeometry(r0*.12,r0,h,6,7),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/h+.5;p.setXYZ(i,p.getX(i)+dx*t*t*h+sin(t*9+x*3+h)*r0*.55,p.getY(i)+h/2,p.getZ(i)+dz*t*t*h+cos(t*8+z*3+h)*r0*.55)}g.computeVertexNormals();g.translate(x,y,z);sp.push(paint(g,.045,.075,.062));
    const X=x+dx*h,Z=z+dz*h;const e=new THREE.SphereGeometry(r0*.2,5,4);e.translate(X+sin(9+x*3+h)*r0*.55,y+h,Z+cos(8+z*3+h)*r0*.55);sp.push(paint(e,1.5,1.9,1.7));
    if(lv)for(let k=0;k<3;k++){const t=.35+k*.17,a=q()*6.3;br(x+dx*t*t*h,y+h*t,z+dz*t*t*h,cos(a)*.75,sin(a)*.75,h*(.42-k*.07),r0*(1-t)*.75,0)}};
  br(0,-3,0,.12,.06,46,2.4,1);const spG=merge(sp),L=[];
  for(const g of groves){const n=7+(rnd()*9|0);for(let k=0;k<n;k++){const a=k*2.4+rnd(),R=k?18+sqrt(k)*30*(.7+rnd()*.6):0,x=g.x+cos(a)*R,z=g.z+sin(a)*R,y=hAt(x,z),sc=k?.35+rnd()*.85:1.7;L.push({x,z,y,s:sc,a:rnd()*6,rx:(rnd()-.5)*.25,rz:(rnd()-.5)*.25});solids.push({x,z,y:y+44*sc,r:2.2*sc+1.5,m:'You hit a glass spire'})}g.y=hAt(g.x,g.z)}
  inst(spG,plain,L);
  const S=[C(34,37,3,0,-1.4,0,""")
r("    C(.12,.12,7+q()*6,x,h,z,dk,4)}","    T.push(C(.12,.12,7+q()*6,x,h,z,dk,4))}")
r("  // keep coordinates small: the world repeats","""  for(const o of solids)if(S.p.y<o.y&&hypot(wrap(S.p.x-o.x),wrap(S.p.z-o.z))<o.r+1.5)return crash(o.m);
  for(const L of[towns,groves])for(const o of L)if(!o.seen&&playing&&hypot(wrap(S.p.x-o.x),wrap(S.p.z-o.z))<650&&S.p.y-o.y<600){o.seen=true;say(L==towns?o.name+', a wind-tower town':'Glass grove: spires made by lightning')}
  // keep coordinates small: the world repeats""")
# ---------- blowing sand and dust devils
r("/* ---------- Time of day ---------- */",r"""/* ---------- Sand off the dune crests, and dust devils ---------- */
const CN=1500,cP=new Float32Array(CN*3).fill(-1e5),cA=new Float32Array(CN*2),cV=[...Array(CN)].map(()=>[0,0,0,0,1,1]);let ci=0;
const cG=new THREE.BufferGeometry();cG.setAttribute('position',new THREE.BufferAttribute(cP,3));cG.setAttribute('aA',new THREE.BufferAttribute(cA,2));const sheets=new THREE.Points(cG,dMat);sheets.frustumCulled=false;sheets.renderOrder=11;scene.add(sheets);
const crests=[...Array(80)].map(()=>({on:0,x:0,y:0,z:0,k:0}));
const DVN=190,devils=[0,1,2].map(i=>({x:0,z:0,H:0,t:i*9,life:0,a:0})),vP=new Float32Array(DVN*9).fill(-1e5),vA=new Float32Array(DVN*6),vR=[...Array(DVN*3)].map(()=>[rnd(),rnd(),rnd()]),vG=new THREE.BufferGeometry();
vG.setAttribute('position',new THREE.BufferAttribute(vP,3));vG.setAttribute('aA',new THREE.BufferAttribute(vA,2));const whirl=new THREE.Points(vG,dMat);whirl.frustumCulled=false;whirl.renderOrder=11;scene.add(whirl);
function sandTick(dt){const cx=cam.position.x,cz=cam.position.z,T=U.uTime.value;
  for(const c of crests){const dx=wrap(c.x-cx),dz=wrap(c.z-cz),d=hypot(dx,dz);if(!c.on||d>2100){c.on=0;for(let n=0;n<3;n++){const a=rnd()*6.3,R=60+rnd()**.7*1900,x=cx+cos(a)*R,z=cz+sin(a)*R;if(at(ROCK,floor(x/CELL),floor(z/CELL))>.05)continue;const h=hAt(x,z);if(h<55)continue;const b=hAt(x+WIND.x*18,z+WIND.z*18),u=hAt(x-WIND.x*18,z-WIND.z*18);if(h-b>5.5&&h-u<5&&h>u-1){Object.assign(c,{on:1,x,y:h,z,k:rnd()});break}}continue}
    const gust=.35+.65*ss(-.2,.8,sin(T*.6+c.x*.004+c.z*.003));c.k+=dt*4.2*gust;while(c.k>1){c.k--;const o=(rnd()-.5)*34,i=ci++%CN,x=cx+dx-WIND.z*o,z=cz+dz+WIND.x*o;cP.set([x,max(gAt(x,z),c.y-5)+1.5,z],i*3);const w=11+rnd()*9,l=2.6+rnd()*2.4;cV[i]=[WIND.x*w,1.6+rnd()*1.6,WIND.z*w,l,l,9+rnd()*10]}}
  for(let i=0;i<CN;i++){const v=cV[i];if(v[3]<=0){cA[i*2]=0;continue}v[3]-=dt;const u=1-v[3]/v[4];v[1]-=dt*1.1;cP[i*3]+=v[0]*dt;cP[i*3+1]+=v[1]*dt;cP[i*3+2]+=v[2]*dt;const D=hypot(cP[i*3]-cx,cP[i*3+2]-cz);cA[i*2]=.3*min(1,u*7)*(1-u)*ss(15,70,D)*ss(2300,1500,D);cA[i*2+1]=v[5]*(1+2.4*u)}
  devils.forEach((d,j)=>{d.t-=dt;d.life-=dt;if(d.life<=0){if(d.t<=0||hypot(wrap(d.x-cx),wrap(d.z-cz))>5000){for(let n=0;n<8;n++){const a=rnd()*6.3,R=700+rnd()*1900,x=cx+cos(a)*R,z=cz+sin(a)*R,h=hAt(x,z);if(h>6&&at(ROCK,floor(x/CELL),floor(z/CELL))<.02&&hypot(...slope(x,z,24))<.22&&hypot(wrap(x-station.x),wrap(z-station.z))>500){Object.assign(d,{x,z,H:170+rnd()*190,L:50+rnd()*40,life:0,a:rnd()*6});d.life=d.L;break}}}if(d.life<=0){d.t=max(d.t,2);vA.fill(0,j*DVN*2,(j+1)*DVN*2);return}d.t=14+rnd()*20+d.life}
    d.a+=dt*.3;d.x+=(WIND.x*6+cos(d.a)*5)*dt;d.z+=(WIND.z*6+sin(d.a*1.3)*5)*dt;const X=cx+wrap(d.x-cx),Z=cz+wrap(d.z-cz),g=gAt(X,Z),f=min(1,d.life/8,(d.L-d.life)/8);d.y=g;
    for(let i=0;i<DVN;i++){const q=vR[j*DVN+i],y=(q[0]+T*(.05+.05*q[1]))%1,rr=(3+20*y**1.4)*(.55+.6*q[2]),a=q[1]*6.3+T*7/(1+rr*.12)+y*7,k=(j*DVN+i),h=y*d.H*f;vP[k*3]=X+cos(a)*rr+WIND.x*y*y*46+sin(T*.7+y*5)*9*y;vP[k*3+1]=g+h+1;vP[k*3+2]=Z+sin(a)*rr+WIND.z*y*y*46+cos(T*.6+y*4)*9*y;vA[k*2]=f*.42*min(1,y*14)*(1-y)**.7;vA[k*2+1]=6+22*y}
    const e=hypot(wrap(S.p.x-d.x),wrap(S.p.z-d.z)),n=f*ss(75,15,e)*(S.p.y<g+d.H?1:0);if(n>0&&!S.landed&&playing){S.v.y+=9*n*dt;S.w.z+=(calm?.2:.9)*n*sin(T*5)*dt;S.w.y+=.5*n*dt}});
  for(const a of[cG,vG])a.attributes.position.needsUpdate=a.attributes.aA.needsUpdate=true}

/* ---------- Time of day ---------- */""")
r("weaponTick(dt);mix()}","weaponTick(dt);sandTick(dt);mix()}")
r("function shiftWorld(k,o){","function shiftWorld(k,o){for(let i=0;i<CN;i++)cP[i*3+k]+=o;")
r("if(s.st)Object.assign(ST,s.st)}","if(s.st)Object.assign(ST,s.st);S.p.y=max(S.p.y,gAt(S.p.x,S.p.z)+(S.landed?0:60))}")
r("Object.assign(ST,s.st);","Object.assign(ST,s.st);",1)
# heat shimmer
i=s.index("finM=post(");j=s.index("`",s.index("`",i)+1);f=s[i:j]
assert f.count("texture2D(t,vU).rgb")==1,f
f=f.replace("void main(){","uniform vec3 heat;void main(){",1).replace("texture2D(t,vU).rgb","texture2D(t,hv).rgb")
k=f.index("void main(){")+len("void main(){")
f=f[:k]+"float hb=vU.y-heat.x-(vU.x-.5)*heat.y,ha=heat.z*exp(-hb*hb*420.);vec2 hv=vU+vec2(sin(vU.y*410.+heat.x*90.+tm*8.98)*.55+sin(vU.y*170.-tm*5.386+vU.x*23.),sin(vU.x*120.+tm*6.283+vU.y*260.))*vec2(.0011,.0007)*ha;"+f[k:]
s=s[:i]+f+s[j:]
r("f.tm.value=U.uTime.value%7;","f.tm.value=U.uTime.value%7;{const d=cam.getWorldDirection(V3()),h=V3(d.x,0,d.z).normalize().multiplyScalar(9e3).add(cam.position).project(cam),r=V3(1,0,0).applyQuaternion(cam.quaternion);f.heat.value.set(h.y*.5+.5,-r.y*cam.aspect/max(.2,hypot(r.x,r.z)),abs(d.y)>.9||calm?0:ss(.05,.35,U.uSun.value.y)*ss(1100,150,S.agl)*(1-ST.near))}")
r("window.SW={popFlares,","window.SW={popFlares,towns,groves,devils,crests,solids,")
r('mk({t:null,b:null,s:V3(),ex:1,tm:0,asp:1})','mk({t:null,b:null,s:V3(),ex:1,tm:0,asp:1,heat:V3()})')
open('index.html','w').write(s)
