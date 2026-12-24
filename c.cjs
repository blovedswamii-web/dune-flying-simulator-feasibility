require('./test.cjs')([
['mesa',()=>{SW.go();const m=SW.masts[4];SW.S.p.set(m.x+500,m.y+70,m.z+620);SW.S.q.setFromAxisAngle({x:0,y:1,z:0},.68);SW.S.v.set(-40,0,-48);for(let i=0;i<20;i++)SW.advance(1/60);return SW.S.dead}],
['sun2',()=>{SW.setTime(1);SW.spawn();SW.S.p.y+=60;const q=SW.S.q;q.setFromAxisAngle({x:0,y:1,z:0},Math.atan2(-SW.U.uSun.value.x,-SW.U.uSun.value.z)+.25);SW.S.v.set(0,0,-62).applyQuaternion(q);for(let i=0;i<40;i++)SW.advance(1/60)}],
['midday',()=>{SW.setTime(3);SW.advance(.02)}],
]);
