s=open('index.v9.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---- plan: monuments, wind towers, tower houses, terraces, then a fabric of low houses
cut("  for(let k=0;k<2600&&plan.length<330;k++)","  const S=(x,z,r,y,b)","""  const add=(R,th,w,h,ty)=>plan.push({x:cos(th)*R,z:sin(th)*R,w,h,ty,a:-th,c:q()});
  for(let g=0;g<4;g++){const e=PI/4+g*PI/2;add(215,e-.36,33,118+g*9,3);add(215,e+.36,33,158-g*8,3);add(478,e,42,112+g*7,3);
    for(const u of[-78,78])for(const R of[592,612]){const c=[1,0,-1,0][g],d=[0,1,0,-1][g];plan.push({x:c*R-d*u,z:d*R+c*u,w:19,h:150,ty:9,a:0,c:0})}}
  const fit=(x,z,w,k)=>plan.every(b=>hypot(b.x-x,b.z-z)>(b.w+w)*k);
  for(let k=0,n=0;k<5000&&n<270;k++){const R=158+q()*412,th=q()*2*PI,x=cos(th)*R,z=sin(th)*R,w=9+q()*13,f=(R-158)/412,t=q(),ty=t<.36?0:t<.74?1:2;if(min(abs(x),abs(z))<44+w||abs(R-338)<15+w||R>574-w||!fit(x,z,w,1))continue;
    add(R,th,w,ty==2?w*(1+q()*.7):lerp(128,34,f**.7)*(.5+q()*.7)*(ty?.7:1),ty);n++}
  for(let k=0,n=0;k<12000&&n<760;k++){const R=150+q()*430,th=q()*2*PI,x=cos(th)*R,z=sin(th)*R,w=5+q()*4.5;if(min(abs(x),abs(z))<38+w||abs(R-338)<9+w||R>584-w||!fit(x,z,w,.9))continue;add(R,th,w,5+q()*q()*13,4);n++}
""")
r("if(min(abs(x),abs(z))>54)S(x,z,8,46)}","if(min(abs(x),abs(z))>66)S(x,z,10,52)}")
r("    for(let k=0;k<=24;k++){const t=k/24*PI,u=cos(t)*60,y=sin(t)*122;S(c*600-d*u,d*600+c*u,8,y+9,y-9)}\n","    for(let k=-4;k<=4;k++)for(const R of[590,612])S(c*R-d*k*14,d*R+c*k*14,10,141,115);\n")
r("CAST[k]=max(CAST[k],city.y+b.h)}}","CAST[k]=max(CAST[k],city.y+b.h)}}\n  for(let a=0;a<720;a++){const x=cos(a*PI/360)*600,z=sin(a*PI/360)*600;if(min(abs(x),abs(z))<66)continue;const k=((city.z+z)/CELL+.5&N-1)*N+((city.x+x)/CELL+.5&N-1);CAST[k]=max(CAST[k],city.y+50)}")
# ---- weathered earth and cast-stone surface
r("const objMat=rk=>","const objMat=(rk,ct=0)=>");r("defines:{ROCKY:rk}","defines:{ROCKY:rk,CITY:ct}")
r("}else a*=.8+.35*nz(vW.xz+vW.y,16.).r;","""}else a*=.8+.35*nz(vW.xz+vW.y,16.).r;
 float occ=1.;if(CITY==1){float up=vW.y-texture2D(uN,(vW.xz/${CELL}.+.5)/TN).w,wl=1.-smoothstep(.4,.8,abs(n.y)),u=abs(n.x)>abs(n.z)?vW.z:vW.x,d=length(uCam-vW);
  float ln=smoothstep(.09,.0,abs(fract(up/3.4)-.5)-.0)*(1.-smoothstep(250.,900.,d)),bd=nz(vec2(u*3.,up*.12),9.).r,st=nz(vec2(u*1.3,up*.07),23.).r,bl=nz(vec2(u,up),61.).r;
  a*=mix(1.,(1.-.26*ln)*(.84+.32*bd)*(.72+.56*st),wl);a*=.78+.44*bl;a=mix(a,vec3(.52,.32,.185),.55*(1.-smoothstep(0.,16.,up+bl*8.))+.4*(1.-wl)*step(0.,n.y));occ=mix(.42,1.,smoothstep(0.,46.,up));}""")
r("amb(n)*3.14)/3.14;c+=skyL(reflect(-V,n),3.)*.04*(1.-float(ROCKY))","amb(n)*3.14*occ)/3.14;c+=skyL(reflect(-V,n),3.)*.04*(1.-float(ROCKY))*(1.-.8*float(CITY))")
# ---- geometry
cut("function buildCity(","/* ---------- Fulgur dredge: a hull",r"""function buildCity(plain,C,{dk}){const G=[],umb=[.34,.215,.14],och=[.45,.30,.19],lime=[.66,.54,.41],drk=[.045,.032,.026],win=[2.5,1.75,1.25],cloth=[[.34,.07,.04],[.06,.09,.17],[.50,.27,.08]];let sd=5;const q=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const put=(g,col)=>{G.push(paint(g,...col));return g},cyl=(a,b,h,x,y,z,col,n=14)=>G.push(C(a,b,h,x,y,z,col,n)),flat=g=>{g=g.toNonIndexed();g.computeVertexNormals();return g};
  // battered block: half sizes at the base and the top; sl tilts the roof
  const tb=(x0,z0,x1,z1,h,x=0,y=0,z=0,sl=0)=>{const g=new THREE.BoxGeometry(2,h,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)>0,X=p.getX(i),Z=p.getZ(i);p.setXYZ(i,x+X*(t?x1:x0),y+(t?h+sl*X:0),z+Z*(t?z1:z0))}return flat(g)};
  for(const b of plan){const{x,z,w,h}=b;if(b.ty==9)continue;const col=umb.map((v,i)=>lerp(v,och[i],b.c)),P=(g,c)=>{g.rotateY(b.a);g.translate(x,0,z);put(g,c)};
    if(b.ty==0){ // wind-catcher tower: battered shaft, slotted head
      const s=w*.68,t=s*.74,H=h*.8;P(tb(s,s,t,t,H+3,0,-3),col);
      for(const v of[0,1])for(const o of[-.42,0,.42]){const A=[s+(o?.9:.12),s*(o?.07:.13),t+(o?.9:.12),t*(o?.07:.13)],y0=h*.1,L=H-y0;P(v?tb(A[0],A[1],A[2],A[3],L,0,y0,o*s*.8):tb(A[1],A[0],A[3],A[2],L,o*s*.8,y0,0),o?col:drk)}
      P(tb(t*1.12,t*1.12,t*1.12,t*1.12,2,0,H),lime);P(tb(t*.72,t*.72,t*.72,t*.72,h*.17,0,H+2),drk);
      for(let k=-2;k<=2;k++){P(tb(t*.07,t*1.02,t*.07,t*1.02,h*.17,k*t*.46,H+2),col);P(tb(t*1.02,t*.07,t*1.02,t*.07,h*.17,0,H+2,k*t*.46),col)}
      P(tb(t*1.12,t*1.12,t*1.04,t*1.04,3,0,H+2+h*.17),lime);if(q()<.12)P(tb(s+.2,.5,s*.97+.2,.5,2.4,0,h*.07),win)}
    else if(b.ty==1){ // tower houses that share walls, lime on the upper floors
      const n=2+(b.c*2.9|0);for(let k=0;k<n;k++){const hx=w*(.62-.07*k),hz=w*.62/n*1.12,oz=(k-(n-1)/2)*w*1.24/n,H=h*(k==(b.c*7|0)%n?1:.55+q()*.35),c2=col.map(v=>v*(.86+q()*.28)),e=.86;
        P(tb(hx,hz,hx*e,hz*e,H+3,0,-3,oz),c2);P(tb(hx*(e+.02)+.15,hz*(e+.02)+.15,hx*e+.15,hz*e+.15,H*.13,0,H*.875,oz),lime);
        const F=min(8,H/6.5|0);for(let f=1;f<F;f++){const y=f*H/F,m=lerp(1,e,y/H);for(const o of[-.55,0,.55]){if(q()<.2)continue;const lit=q()<.07;P(tb(.55,hz*m+.2,.55,hz*m+.2,2.1,o*hx,y,oz),lit?win:drk)}P(tb(hx*m+.2,.5,hx*m+.2,.5,2.1,0,y,oz),drk)}}}
    else if(b.ty==2){ // terraces around a dark court, with a deep shaded front
      P(tb(w*.7,w*.7,w*.66,w*.66,h*.42+3,0,-3),col);P(tb(w*.52,w*.6,w*.49,w*.57,h*.34,-w*.12,h*.42),col);P(tb(w*.3,w*.42,w*.28,w*.4,h*.24,-w*.26,h*.76),lime);P(tb(w*.12,w*.3,w*.12,w*.3,.3,w*.53,h*.42),drk);
      P(tb(.4,w*.52,.4,w*.52,h*.26,w*.69,h*.06),drk);for(let k=-3;k<=3;k++)P(tb(1.3,.7,.9,.6,h*.34,w*.7,0,k*w*.16),lime);
      if(b.c<.4){const g=new THREE.SphereGeometry(w*.24,20,8,0,2*PI,0,PI/2);g.scale(1,.7,1);g.translate(w*.14,h*.76,0);P(g,lime)}}
    else if(b.ty==3){ // monument: slanted slab with deep bays, one light slit and a lower shoulder
      const X=w*.62,Z=w*.74,x1=X*.6,z1=Z*.8,sl=h*.09;P(tb(X,Z,x1,z1,h+4,0,-4,0,sl),col);P(tb(X*1.12,Z*.42,X*.86,Z*.36,h*.62,0,-2,0),umb);
      for(let k=-3;k<=3;k++){if(!k)continue;const o=k*Z*.27;P(tb(X+2.4,1.5,x1+2.2,1.1,h*.93,0,-2,o),col);P(tb(X+.25,2.2,x1+.25,1.8,h*.72,0,h*.1,o+Math.sign(k)*Z*-.13),drk)}
      for(const k of[-.55,0,.55])P(tb(1.6,Z+.3,1.2,z1+.3,h*.7,k*X,h*.12,0),drk);P(tb(X*1.12+.3,.9,X*.86+.3,.7,h*.5,0,h*.06),win);
      P(tb(X*.95,Z*1.02,X*.9,Z*.98,h*.1,0,0),umb);P(tb(X*1.3,Z*.95,X*1.24,Z*.9,h*.16+2,0,-2),och);P(tb(x1+1,z1+1,x1+1,z1+1,3,0,h-1,0,sl),lime)}
    else{ // low houses, some with cloth shades
      const e=w*.68,f=w*(.5+b.c*.2);P(tb(e,f,e*.95,f*.95,h+2,0,-2),col);P(tb(e*.95+.25,f*.95+.25,e*.95+.25,f*.95+.25,.8,0,h-.3),b.c<.3?lime:och);P(tb(e*.8,f*.8,e*.8,f*.8,.12,0,h+.45),umb);
      P(tb(.6,f+.12,.6,f+.12,2.3,(b.c-.5)*e,1),q()<.12?win:drk);if(b.c>.55)P(tb(e*.42,f*.5,e*.4,f*.47,3,-e*.35,h),col);
      if(q()<.22){const g=tb(e*.8,.06,e*.8,.06,3.6,0,0);g.rotateX(1.25);g.translate(0,h*.75,f+1);P(g,cloth[q()*3|0])}}}
  // battered curtain wall with buttresses and arrow-thin shafts
  for(let k=0;k<96;k++){const a=(k+.5)*PI/48,x=cos(a)*600,z=sin(a)*600;if(min(abs(x),abs(z))<78)continue;const W=(g,c)=>{g.translate(600,0,0);g.rotateY(-a);put(g,c)};
    W(tb(13,20.4,7,20,54,0,-4),umb);W(tb(8,20.3,8,20.2,3,0,49),och);W(tb(15,3.2,8,2.4,58,0,-4,-10),och);W(tb(15,3.2,8,2.4,58,0,-4,10),och);W(tb(13.3,.8,8.3,.8,34,0,8),drk);if(k%4==0)W(tb(16,9,10,7,72,0,-4),umb)}
  for(let g=0;g<4;g++){const rot=-g*PI/2,T=(m,col)=>{m.rotateY(rot);put(m,col)};
    // gate: two split pylons and a deep lintel
    for(const u of[-1,1]){T(tb(25,19,15,13,154,602,-4,u*78),umb);for(const o of[-.55,.55])T(tb(27,3,17,2.2,150,602,-4,u*(78+o*19)),och);T(tb(25.3,1.6,15.6,1.1,112,602,16,u*78),drk);T(tb(17,15,17,15,4,602,149,u*78),lime)}
    T(tb(13,68,15,68,22,602,117),och);T(tb(15.6,66,15.8,66,1,602,125),win);for(let k=-6;k<=6;k++)T(tb(15,1.2,17,1.2,19,602,118,k*9.5),umb);
    for(const R of[262,430]){T(tb(6,52,7,52,12,R,78),och);T(tb(6.5,50,6.5,50,.6,R,83),win);for(const u of[-1,1]){T(tb(9,6.5,5,4.5,98,R,-3,u*51),umb);T(tb(9.2,.7,5.2,.7,70,R,8,u*51),drk)}}
    T(tb(256,30,256,30,.5,330,0),[.33,.215,.14]);for(let k=0;k<14;k++)for(const u of[-1,1]){T(tb(.9,.9,.45,.45,7,90+k*36,0,u*32),dk);T(tb(.5,.5,.5,.5,.9,90+k*36,7,u*32),win)}
    // plaza: four blade ribs rise to a high ring
    class Leg extends THREE.Curve{getPoint(t,o=V3()){const R=lerp(124,30,t**.7),e=PI/4;return o.set(cos(e)*R,t*262-4,sin(e)*R)}}T(flat(new THREE.TubeGeometry(new Leg(),30,6,4)),och);const li=new THREE.TubeGeometry(new Leg(),30,.6,5);li.scale(.945,1,.945);T(li,win)}
  const rg=new THREE.TorusGeometry(30,6,4,40);rg.rotateX(PI/2);rg.translate(0,260,0);put(flat(rg),lime);const r2=new THREE.TorusGeometry(24.2,.6,6,48);r2.rotateX(PI/2);r2.translate(0,257,0);put(r2,win);
  for(let k=0;k<3;k++){const g=new THREE.CylinderGeometry(.5,.5,30,6);g.rotateZ(PI/2);g.translate(15,262,0);g.rotateY(k*2.094);put(g,dk)}cyl(.6,3.4,72,0,262,0,och,6);
  cyl(64,68,3,0,-1.4,0,[.40,.29,.21],64);cyl(55,55,.12,0,1.6,0,[.17,.13,.10],64);{const g=new THREE.RingGeometry(40,41.6,72);g.rotateX(-PI/2);g.translate(0,1.8,0);put(g,[.8,.72,.6]);const p=new THREE.RingGeometry(13,14.4,56);p.rotateX(-PI/2);p.translate(0,1.8,0);put(p,[.8,.72,.6])}
  for(const v of[-1,1]){const g=new THREE.BoxGeometry(1.6,.05,15);g.rotateY(v*.45);g.translate(v*3.2,1.79,0);put(g,[.8,.72,.6])}for(let k=0;k<24;k++)cyl(.4,.5,.9,cos(k*PI/12)*60,1.6,sin(k*PI/12)*60,[6,3.2,1.4],6);
  inst(merge(G),objMat(0,1),[city])}
""")
open('index.html','w').write(s)
c=open('c1.cjs').read();i=c.index("const {S,ST,K}");h=c[i:c.index("SW.go();")]
def T(n,L): open(n,'w').write("require('./test.cjs')(["+",\n".join("['%s',()=>{%s%s}]"%(a,h,b) for a,b in L)+"]);")
T('c4.cjs',[('e_aer',"SW.go();SW.setKind('sirocco');put(C.x+700,C.y+420,C.z+1150,.55);run(.2);eye(C.x+430,C.y+260,C.z+820,C.x,C.y+50,C.z);return{n:SW.plan.length}"),
('e_roof',"eye(C.x+330,C.y+95,C.z+300,C.x+60,C.y+60,C.z+20,60)"),
('e_street',"eye(C.x+20,C.y+6,C.z+470,C.x-15,C.y+50,C.z+100,65)")])
T('c5.cjs',[('e_ring',"SW.go();SW.setKind('sirocco');put(C.x+700,C.y+420,C.z+1150,.55);run(.2);const a=.62;eye(C.x+338*Math.cos(a),C.y+14,C.z+338*Math.sin(a),C.x+338*Math.cos(a+.6),C.y+34,C.z+338*Math.sin(a+.6),65)"),
('e_dusk',"SW.setTime(1);put(C.x+700,C.y+420,C.z+1150,.55);run(.2);eye(C.x-330,C.y+130,C.z+760,C.x,C.y+80,C.z,50)"),
('e_gate',"eye(C.x+60,C.y+20,C.z+800,C.x,C.y+75,C.z+500,60)")])
