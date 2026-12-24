import re
s=open('index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("pilots.forEach(p=>p.visible=Q.glass.visible);","cock.visible=!Q.glass.visible;pilots.forEach(p=>p.visible=Q.glass.visible);")
r("add(g,new THREE.CylinderGeometry(.06,.07,.1,12),D,0,.38,-.14,1.2)};","""add(g,new THREE.CylinderGeometry(.06,.07,.1,12),D,0,.38,-.14,1.2);add(g,new THREE.BoxGeometry(.62,.1,.42),D,0,.04,-.82,.12);add(g,new THREE.BoxGeometry(.5,.2,.04),D,0,-.05,-.62,-.3)};
/* Lay a light strip flush on a hull: cast a ray inward at (y, z), then match the surface. */
const flush=(par,hull,q,y,z,w,h)=>{hull.updateMatrixWorld(true);const hit=(yy,zz)=>new THREE.Raycaster(V3(q*6,yy,zz),V3(-q,0,0)).intersectObject(hull,false)[0]?.point,a=hit(y,z-w/2),b=hit(y,z+w/2),c=hit(y+.05,z);if(!a||!b||!c)return;
  const m=a.clone().add(b).multiplyScalar(.5),X=b.sub(a).normalize(),n=X.clone().cross(c.sub(m)).normalize();if(n.x*q<0)n.negate();const Y=n.clone().cross(X);strip(par,0,0,0,w,h,0);const o=NAV[NAV.length-1].m;o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,n));o.position.copy(m).addScaledVector(n,.02)};""")
r("add(body2,hullGeo([[-6.9","const hullS=add(body2,hullGeo([[-6.9")
r("strip(body2,q*1.66,.2,-4.05,.75,.07,q*1.18);","flush(body2,hullS,q,.07,-5.0,.8,.07);")
r("add(body3,hullGeo([[-7.8","const hullJ=add(body3,hullGeo([[-7.8")
r("strip(body3,q*.72,.09,-5.7,.62,.06,q*1.22);","flush(body3,hullJ,q,.0,-5.55,.62,.06);")
r("mJetE,q*1.02,-.04,-3.95);b.scale.set(.2,.44,.95)","mJetE,q*.93,-.06,-3.6);b.scale.set(.25,.33,1.2)")
r("new THREE.CatmullRomCurve3(c),30,.026,6)","new THREE.CatmullRomCurve3(c),30,.015,6)")
i=s.index("plate(fanDoor,");j=s.index("for(const x of[-.35,.35])tube(fanDoor");s=s[:i]+"""{const p=[],ix=[],A=24,B=10;for(let i=0;i<=B;i++)for(let k=0;k<=A;k++){const v=i/B,u=k/A*2-1,x=u*(.6+.13*sin(v*PI)),zz=abs((abs(u)*2)%1-.5)*.26;p.push(x,.035-.42*x*x,-v*(1.68+zz)+(1-v)*zz*.5)}for(let i=0;i<B;i++)for(let k=0;k<A;k++){const a=i*(A+1)+k,b=a+A+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();add(fanDoor,g,mat(0x868d92,.55,.2,{side:THREE.DoubleSide}))}
"""+s[j:]
r("V3(x,-.03,-1.5),V3(x,-.03,-.1)","V3(x,-.08,-1.5),V3(x,-.08,-.1)")
r("fanDoor.rotation.x=-.035+h*1.2","fanDoor.rotation.x=-.075+h*1.25")
r("d.rotation.z=-q*h*1.25","d.rotation.z=-q*(.27+h)")
r("const ax=piv(q*.6,1.02,.55)","const ax=piv(q*.6,.99,.55)");r(",.03,mJetE,0,.1,0,0,0,0)",",.03,mJetE,0,.03,0)")
r("""g.font='600 60px "Saira Condensed",sans-serif';g.fillText('S-12',500,170)""","")
r("dash.scale.set(Q.jet?1.42:1,Q.jet?1.12:1,1);","dash.scale.set(Q.jet?1.36:1,1,1);dash.position.y=Q.jet?1.025:.985;")
open('index.html','w').write(s)
