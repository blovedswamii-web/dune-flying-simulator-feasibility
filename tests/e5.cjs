// Ocean: hands-off flight over the great wave in each aircraft, and a hover in front of it
require('./util.cjs')([
['o_free',"SW.setMap('sea');SW.go();const out=[];for(const k of['f22','f35','sirocco','halberd']){SW.setKind(k);SW.spawn();S.dead=0;let lo=1e9,over=0,pu=SW.bigU(S.p.x,S.p.z);S.v.multiplyScalar(-1);S.q.premultiply(new S.q.constructor().setFromAxisAngle(new V(0,1,0),Math.PI));S.p.z+=4000;S.p.y=260;run(60,()=>{lo=Math.min(lo,S.agl);const u=SW.bigU(S.p.x,S.p.z);if(pu>0&&u<=0&&Math.abs(u)<500)over++;pu=u});out.push({k,lo:+lo.toFixed(),over,...st()})}return out"],
['o_hit',"SW.setKind('f35');SW.spawn();const u=SW.bigU(S.p.x,S.p.z);S.p.z+=4000;S.mode=1;S.hm=1;S.v.set(0,0,0);S.p.y=60;SW.BIG.x0+=SW.bigU(S.p.x,S.p.z)-900;run(20);return st()"],
['o_back',"SW.setMap('desert');S.dead=0;run(5);return st()"]]);
