require('./test.cjs')([
['far',()=>{SW.go();const {S,ST}=SW;S.p.y+=60;SW.callStorm(1500);ST.i=1;const dx=ST.x-S.p.x,dz=ST.z-S.p.z;S.q.setFromAxisAngle({x:0,y:1,z:0},Math.atan2(-dx,-dz)+.35);S.v.set(0,0,-62).applyQuaternion(S.q);for(let i=0;i<60;i++)SW.advance(1/60);return [SW.stormEdge(),ST.near]}],
['close',()=>{for(let i=0;i<60*11;i++)SW.advance(1/60);return [SW.stormEdge(),SW.ST.near,SW.S.dead]}],
['inside',()=>{for(let i=0;i<60*8;i++)SW.advance(1/60);return [SW.stormEdge(),SW.ST.near,SW.S.dead,SW.S.agl]}]]);
