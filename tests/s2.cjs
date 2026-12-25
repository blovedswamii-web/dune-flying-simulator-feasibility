require('./test.cjs')([
['sunsetstorm',()=>{SW.go();SW.setTime(1);const {S,ST}=SW;S.p.y+=150;SW.callStorm(1100);ST.i=1;const dx=ST.x-S.p.x,dz=ST.z-S.p.z;S.q.setFromAxisAngle({x:0,y:1,z:0},Math.atan2(-dx,-dz)-.5);S.v.set(0,0,-62).applyQuaternion(S.q);for(let i=0;i<50;i++)SW.advance(1/60);SW.ST.flT=0;SW.advance(1/60);return SW.stormEdge()}],
['above',()=>{SW.setTime(0);const {S}=SW;S.p.y=1650;for(let i=0;i<50;i++)SW.advance(1/60);return SW.ST.near}],
['none',()=>{SW.ST.i=0;SW.ST.on=false;SW.ST.left=99;SW.advance(1/60);return SW.U.uSt.value.w}]]);
