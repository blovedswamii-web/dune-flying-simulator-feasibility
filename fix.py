s=open('index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b)
r("const A=62+60*clamp(pn(u,v,8,10)*1.3,-.7,1);","const A=104+62*clamp(pn(u,v,8,10)*1.3,-.8,1);")
r("saw(26*u+11*v+w1)","saw(18*u+7*v+w1*.8)")
r("saw(12*u-21*v+pn","saw(9*u-15*v+pn")
r("const med=11*","const med=9*")
r("let m=ss(.17,.27,rn);","let m=ss(.25,.34,rn);")
r("const s=hi-lo+(lo<3?500:0)+(wet?0:25)","let rk=0;for(let a=0;a<16;a++)for(const d of[90,170,250])rk+=at(ROCK,i+cos(a/8*PI)*d|0,j+sin(a/8*PI)*d|0)>.1;const s=hi-lo+(lo<3?500:0)+(wet?0:25)+rk*4")
r("r==0&&h>150","r==0&&h>125")
r("rock=smoothstep(.02,.2,t.z)*smoothstep(.42,.75,sl+(q3.r-.5)*.35+(q2.g-.5)*.3)","rock=smoothstep(.02,.2,t.z)*smoothstep(.6,.85,sl+(q3.r-.5)*.25+(q2.g-.5)*.2)")
r("float y=w.y+t*26.+","float y=w.y+t*9.+")
r("b=t*2.2+f*.5+s2*1.3;","b=t*2.4+f*.5+s2*.35;")
r("{n:'Late afternoon',el:17,az:-38,ex:1}","{n:'Late afternoon',el:19,az:10,ex:.72}")
r("{n:'Sunset',el:4.2,az:-46,ex:1.75}","{n:'Sunset',el:5,az:52,ex:1.05}")
r("ex:.92}","ex:.66}");r("ex:.72}]","ex:.52}]")
r("c=aces(c*ex*1.5);","c=aces(c*ex*1.5);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.14);c=max(c,0.);")
r("*.018;gl","*.010;gl")
r("PL=V3(.62,.36,-.70)","PL=V3(.62,.31,-.70)")
# cockpit
i=s.index("const cock=new THREE.Group()");j=s.index("const maskCam=")
s=s[:i]+"""const cock=new THREE.Group();body.add(cock);const dash=add(cock,new THREE.PlaneGeometry(.96,.3),new THREE.MeshBasicMaterial({map:dashT,color:0xbbbbbb}),0,.94,-3.5,-.3);dash.castShadow=false;
const mPad=mat(0x1d2222,.9,.05);add(cock,loft([[-4.2,.34,.03,.92,3],[-3.75,.56,.05,1.09,3],[-3.42,.58,.035,1.12,3]],24),mPad);add(cock,new THREE.BoxGeometry(1.1,.42,.06),mPad,0,.93,-3.56,-.3);
add(cock,new THREE.BoxGeometry(1.5,.05,2.4),mPad,0,.87,-2.5);for(const x of[-.6,.6])add(cock,new THREE.BoxGeometry(.22,.2,1.7),mPad,x,.9,-2.6);
tube(cock,V3(0,.9,-3),V3(0,1.04,-3.08),.016,mSteel);add(cock,new THREE.BoxGeometry(.2,.03,.03),mDark,0,1.04,-3.08);
for(const x of[-1,1])tube(cock,V3(x*.47,1.0,-4.4),V3(x*.52,1.44,-2.5),.024,mDark);
"""+s[j:]
r("cam.position.set(0,1.13,-2.72)","cam.position.set(0,1.31,-2.62)")
r("glass.visible=view!=1;cock.visible=true;","glass.visible=view!=1||!playing;")
r("look.x,0)));fov=74","look.x,0,'YXZ')));fov=74") if "look.x,0)));fov=74" in s else None
open('index.html','w').write(s)
