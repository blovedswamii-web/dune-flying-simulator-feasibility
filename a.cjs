require('./test.cjs')([
['cockpit',()=>{SW.go();SW.view(1);for(let i=0;i<30;i++)SW.advance(1/60);SW.drawHud(1)}],
['low',()=>{SW.view(0);SW.S.p.y-=SW.S.agl-14;for(let i=0;i<40;i++)SW.advance(1/60)}],
['wing',()=>{SW.view(2);SW.S.p.y+=60;for(let i=0;i<60;i++)SW.advance(1/60)}],
['lake',()=>{SW.view(0);const m=SW.masts[0];SW.S.p.set(m.x+160,m.y+45,m.z+260);SW.S.q.setFromAxisAngle({x:0,y:1,z:0},.5);SW.S.v.set(-29,0,-50);for(let i=0;i<25;i++)SW.advance(1/60);return [SW.S.dead,m.found]}]]);
