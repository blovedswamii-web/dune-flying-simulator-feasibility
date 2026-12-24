s=open('index.html').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("  const pw=(slow?0:clamp(S.pow+","""  // terrain look-ahead: the flight-path angle that clears the ground over the next 12 s
  {let n=-1;const vh=hypot(S.v.x,S.v.z),sp=max(vh,28),e=V3(0,0,-1).applyQuaternion(S.q),l=hypot(e.x,e.z)||1,dx=vh>12?S.v.x/vh:e.x/l,dz=vh>12?S.v.z/vh:e.z/l,cl=S.mode?20:Q.jet?38:24;if(A&&!S.landed)for(const t of[1,2,3.5,5.5,8,12]){const d=sp*t,g=gAt(S.p.x+dx*d,S.p.z+dz*d)+min(cl,cl*t*.4);n=max(n,(g-S.p.y)/d)}S.tfa=Math.atan(n)}
  const climb=A&&!S.mode&&abs(I.pitch)<.05?clamp(S.tfa,0,.42):0;
  const pw=(slow?0:clamp(S.pow+climb*1.5+""")
r("else if(S.hold!==null)wp+=clamp((S.hold-ga)*1.5,-.4,.4)","else if(S.hold!==null)wp+=clamp((max(S.hold,climb>0?climb+.03:-9)-ga)*(climb>0?2.6:1.5),-.4,climb>0?.7:.4)")
r("tf=dep?(S.agl<9?0:Q.vout+22):","tf=dep?(S.agl<9?0:lerp(Q.vout+22,7,ss(.1,.3,S.tfa))):")
r("vt=dep?(S.agl<70?4.5:2.5)","vt=dep?(S.agl<70||S.tfa>.04?4.5+(Q.jet?0:clamp(S.tfa,0,.3)*22):2.5)")
r("*(1.-smoothstep(200.,2600.,D))*(1.-cr);","*(1.-smoothstep(200.,2600.,D))*(1.-cr)*smoothstep(.02,.3,dot(n0,uSun))*lit;")
r("/3.14,st*.4);","/3.14,st*.26);")
r("cA[i*2]=.3*min","cA[i*2]=.52*min"); r("l,l,9+rnd()*10]","l,l,12+rnd()*13]")
r("const DVN=190","const DVN=330"); r("vA[k*2]=f*.42*","vA[k*2]=f*.2*"); r("vA[k*2+1]=6+22*y","vA[k*2+1]=13+38*y")
open('index.html','w').write(s)
