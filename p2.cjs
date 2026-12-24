require('./test.cjs')([
['m1',()=>{SW.go();const {S,ST,K}=SW;ST.left=9999;const run=t=>{for(let i=0;i<t*60;i++)SW.advance(1/60)};const s=SW.station;const st=()=>({kmh:+(S.v.length()*3.6).toFixed(),vy:+S.v.y.toFixed(1),y:+S.p.y.toFixed(),agl:+S.agl.toFixed(),dead:S.dead?document.getElementById("msg").textContent:0});const hov=(p=.61)=>{S.p.set(s.x,s.y+60,s.z);S.v.set(0,0,0);S.q.set(0,0,0,1);S.w.set(0,0,0);S.pow=p;S.dead=0;S.landed=false;S.hold=null}; const o={},f=S.p;hov();run(10);o.hover={...st(),drift:Math.hypot(f.x-s.x,f.z-s.z).toFixed(1)};
hov();K.KeyD=1;run(4);o.right={dx:(f.x-s.x).toFixed(),dz:(f.z-s.z).toFixed(),...st()};K.KeyD=0;run(4);o.stop=st();
hov();K.KeyS=1;run(4);o.back={dz:(f.z-s.z).toFixed(),...st()};K.KeyS=0;
hov();S.p.y+=100;S.pow=.8;K.KeyW=1;run(7);K.KeyW=0;o.accel=st();S.pow=.6;run(8);o.accel2=st();
hov(.52);S.p.y=s.y+20;run(20);o.land={...st(),l:S.landed};S.pow=.8;run(4);o.takeoff=st();return o}]]);
