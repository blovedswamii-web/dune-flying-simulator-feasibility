require('./test.cjs')([
['menu',()=>{for(let i=0;i<20;i++)SW.advance(.05);return SW.masts.map(m=>m.name)}],
['chase',()=>{SW.go();for(let i=0;i<120;i++)SW.advance(1/60)}],
['cockpit',()=>{SW.view(1);SW.advance(.02);SW.drawHud(1)}],
['low',()=>{SW.view(0);SW.S.p.y-=SW.S.agl-14;for(let i=0;i<45;i++)SW.advance(1/60)}],
['sunset',()=>{SW.setTime(1);SW.S.p.y+=40;SW.K.KeyD=1;for(let i=0;i<70;i++)SW.advance(1/60);SW.K.KeyD=0}],
['arch',()=>{SW.setTime(0);const a=SW.arches[0],n={x:Math.sin(a.a),z:Math.cos(a.a)};SW.S.p.set(a.x+n.x*330,a.y+60,a.z+n.z*330);SW.S.q.setFromAxisAngle({x:0,y:1,z:0},a.a);SW.S.v.set(-n.x*60,0,-n.z*60);SW.S.w.set(0,0,0);for(let i=0;i<20;i++)SW.advance(1/60);return SW.S.dead}],
['station',()=>{const s=SW.station;SW.S.p.set(s.x-60,s.y+45,s.z+110);SW.S.q.setFromAxisAngle({x:0,y:1,z:0},-.6);SW.S.v.set(17,0,-25);for(let i=0;i<30;i++)SW.advance(1/60)}],
['physics',()=>{const S=SW.S,K=SW.K,run=(t)=>{for(let i=0;i<t*60;i++)SW.advance(1/60)},o={},st=()=>[(S.v.length()*3.6).toFixed(),S.v.y.toFixed(1),S.p.y.toFixed(),S.agl.toFixed(),(new (S.q.constructor)().copy(S.q)).w.toFixed(2),S.dead?'DEAD '+document.getElementById('msg').textContent:''].join(' ');
 SW.spawn();S.p.y=900;run(20);o.cruise=st();S.pow=1;run(20);o.full=st();S.pow=0;run(15);o.glide=st();S.pow=.42;S.p.y=900;SW.spawn();S.p.y=900;K.KeyD=1;run(.6);K.KeyD=0;run(6);o.afterBank=st();K.KeyS=1;run(3);K.KeyS=0;o.pull=st();run(4);
 const s=SW.station;S.p.set(s.x,s.y+22,s.z);S.v.set(0,0,0);S.w.set(0,0,0);S.q.set(0,0,0,1);S.landed=false;S.ias=0;S.pow=.75;run(6);o.hover75=st();S.p.set(s.x,s.y+22,s.z);S.v.set(0,0,0);S.pow=.66;run(22);o.land=st()+' landed '+S.landed;S.pow=0;run(4);return o}],
['takeoff',()=>{const S=SW.S;S.pow=.95;for(let i=0;i<360;i++)SW.advance(1/60);const a=S.p.y-SW.station.y;SW.K.KeyW=1;for(let i=0;i<60;i++)SW.advance(1/60);SW.K.KeyW=0;for(let i=0;i<600;i++)SW.advance(1/60);return [a,S.v.length()*3.6,S.agl,S.dead]}],
]);
