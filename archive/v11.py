s=open('index.v10.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
# wind-aligned halls, towers, terraces
r("w,h,ty,a:-th,c:q()});","w,h,ty,a:ty==0||ty==2||ty==3?Math.atan2(WIND.z,-WIND.x):-th,c:q()});")
r("  const fit=(x,z,w,k)=>","  for(let g=0;g<4;g++)for(const[R,o]of[[300,.62],[395,-.42],[405,.33],[535,.16]])add(R,PI/4+g*PI/2+o,R>500?17:21,9,5);\n  const fit=(x,z,w,k)=>")
# natural reef on the windward side, open where the avenues leave
r("  cityPlan();const nearBig","""  {const n=1500/CELL|0,ti=city.x/CELL|0,tj=city.z/CELL|0;for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){const x=a*CELL,z=b*CELL,R=hypot(x,z);if(R<820||R>1480)continue;const i=((tj+b)&N-1)*N+((ti+a)&N-1),u=((ti+a)&N-1)/N,v=((tj+b)&N-1)/N,c=-(x*WIND.x+z*WIND.z)/(R*hypot(WIND.x,WIND.z));
    const e=ss(.12,.5,c+pn(u,v,64,41)*.16)*ss(75,170,min(abs(x),abs(z))+pn(u,v,128,42)*26),q0=R+pn(u,v,64,43)*62+pn(u,v,256,44)*20,f=ss(905,960,q0)*ss(1420,1130,q0)*e,hh=f*(92+pn(u,v,64,45)*42+pn(u,v,256,46)*13),st=16,tr=(floor(hh/st)+ss(.45,.95,hh/st%1))*st;if(hh>1){H[i]+=lerp(hh,tr,.75);ROCK[i]=max(ROCK[i],ss(.1,.3,f))}}}
  cityPlan();const nearBig""")
# geometry
r("P=(g,c)=>{g.rotateY(b.a);","sk=b.ty==3?-w*.2/h:0,P=(g,c)=>{if(sk){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+sk*max(p.getY(i),0));g.computeVertexNormals()}g.rotateY(b.a);")
r("    if(b.ty==0){ // wind-catcher","""    if(b.ty<4){const L=hypot(WIND.x,WIND.z),g=new THREE.SphereGeometry(1,14,6,0,2*PI,0,PI/2),k=w*(b.ty==1?.5:.62);g.scale(w*(.5+b.c*.35),w*(.16+b.c*.16),w*.78);g.rotateY(Math.atan2(WIND.z,-WIND.x));g.translate(x-WIND.x/L*k,-.4,z-WIND.z/L*k);put(g,[.56,.36,.23])} // sand drift on the windward side
    if(b.ty==5){ // walled garden: trees and a shade frame hidden behind thick walls
      const e=w*.7;for(const u of[-1,1]){P(tb(1.7,e,1.1,e,h+2,u*e,-2),col);P(tb(e,1.7,e,1.1,h+2,0,-2,u*e),col);P(tb(1.4,e+1,1.4,e+1,.7,u*e,h),lime);P(tb(e+1,1.4,e+1,1.4,.7,0,h,u*e),lime)}
      P(tb(e,e,e,e,.3,0,0),[.16,.12,.07]);for(let k=0;k<13;k++){const u=(q()-.5)*1.6*e,v=(q()-.5)*1.6*e,H=5+q()*6.5,R=2.3+q()*2.2;P(tb(.3,.3,.16,.16,H,u,0,v),[.16,.10,.06]);for(let j=0;j<3;j++){const g=new THREE.IcosahedronGeometry(R*(.95-j*.2),1);g.scale(1,.5,1);g.translate(u+(q()-.5)*R,H+j*R*.45,v+(q()-.5)*R);P(g,[.075+q()*.03,.12+q()*.045,.045])}}
      for(let k=-3;k<=3;k++)P(tb(.28,e,.28,e,.5,k*e*.12-e*.5,h+.8),umb);P(tb(e*.16,e*.16,e*.1,e*.1,h*2.1,e*.62,-1,e*.62),lime);continue}
    if(b.ty==0){ // wind-catcher""")
r("if(q()<.22){const g=tb(e*.8,.06","if(q()<.36){const g=tb(e*.8,.06")
# dust that runs through the streets and over the wall
r("  for(let i=0;i<CN;i++){const v=cV[i];if(v[3]<=0)","""  {const dx=wrap(city.x-cx),dz=wrap(city.z-cz);if(hypot(dx,dz)<1700){city.k=(city.k||0)+dt*75;while(city.k>1){city.k--;const a=rnd()*6.283,R=sqrt(rnd())*640,wl=rnd()<.25,X=wl?cos(a)*600:cos(a)*R,Z=wl?sin(a)*600:sin(a)*R,i=ci++%CN,x=cx+dx+X,z=cz+dz+Z,w=6+rnd()*7,l=4+rnd()*3;cP.set([x,city.y+(wl?51:2+rnd()*7),z],i*3);cV[i]=[WIND.x*w,wl?.5:1.4+rnd()*1.4,WIND.z*w,l,l,15+rnd()*17]}}}
  for(let i=0;i<CN;i++){const v=cV[i];if(v[3]<=0)""")
open('index.html','w').write(s)
import re
c=open('c4.cjs').read();i=c.index("const {S,ST,K}");h=c[i:c.index("SW.go();")]
def T(n,L): open(n,'w').write("require('./test.cjs')(["+",\n".join("['%s',()=>{%s%s}]"%(a,h,b) for a,b in L)+"]);")
T('c6.cjs',[('g_reef',"SW.go();SW.setKind('sirocco');put(C.x+700,C.y+420,C.z+1150,.55);run(.2);const c=SW.cam;eye(C.x-700,C.y+520,C.z+1500,C.x,C.y+20,C.z,58)"),
('g_gard',"const b=SW.plan.filter(p=>p.ty==5)[5],L=Math.hypot(b.x,b.z);eye(C.x+b.x*(1-55/L)+18,C.y+44,C.z+b.z*(1-55/L),C.x+b.x,C.y+5,C.z+b.z,60)"),
('g_hall',"const b=SW.plan.filter(p=>p.ty==3)[2];eye(C.x+b.x*.45+60,C.y+30,C.z+b.z*.45,C.x+b.x,C.y+62,C.z+b.z,65)"),
('g_side',"const a=2.3;eye(C.x+Math.cos(a)*1500,C.y+190,C.z+Math.sin(a)*1500,C.x,C.y+60,C.z,45)")])
