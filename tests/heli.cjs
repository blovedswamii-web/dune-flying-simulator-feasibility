// The two helicopters. Argument: 0 to 7 flight, 8 to 11 pictures; even: Black Hawk, odd: Apache
const s=k=>`SW.go();SW.setHour(9.5);SW.setKind('${k}');const E=SW.station;const put=(h,v=0)=>{for(const q in K)K[q]=0;S.dead=0;S.landed=false;S.p.set(E.x+300,0,E.z+300);S.p.y=SW.hAt(S.p.x,S.p.z)+h;S.w.set(0,0,0);S.q.setFromAxisAngle(new V(0,1,0),1);S.v.set(-Math.sin(1)*v,0,-Math.cos(1)*v);SW.resetOrni()};const eu=()=>{const e=new SW.cam.rotation.constructor(0,0,0,'YXZ').setFromQuaternion(S.q);return[e.x,e.z].map(v=>+(v*57.3).toFixed(1))};const ro=()=>({om:+SW.RO.om.toFixed(2),th:+(SW.RO.th*57.3).toFixed(1),kw:Math.round(SW.RO.pw/1e3),n:+SW.O.n.toFixed(2),att:eu()});`;
const fly=k=>[
['h_hover_'+k,s(k)+"put(40);SW.toggleHover();const a=S.p.clone();run(25);const o={...st(),...ro(),drift:+Math.hypot(S.p.x-a.x,S.p.z-a.z).toFixed(1)};K.Space=1;run(8);const c=st();K.Space=0;run(5);const b=S.p.clone();K.KeyE=1;run(6);K.KeyE=0;run(3);return{o,climb:c,turned:{...st(),...ro()}}"],
['h_fast_'+k,s(k)+"put(160);const o=[];K.KeyW=1;let t=0,t2=0;run(50,()=>{t+=1/60;if(!t2&&S.v.length()>55.6)t2=t});o.push({t200:+t2.toFixed(1),...st(),...ro()});K.KeyD=1;let b=0,g=0;run(8,()=>{b=Math.max(b,Math.abs(eu()[1]));g=Math.max(g,S.g)});K.KeyD=K.KeyW=0;o.push({bank:b,g:+g.toFixed(1),...st()});run(5);K.KeyS=1;let q=0;run(40,()=>{q+=1/60;return S.v.length()<8});K.KeyS=0;o.push({stop:+q.toFixed(1),...st(),...ro()});return o"],
['h_side_'+k,s(k)+"put(60);run(4);K.KeyD=1;run(15);K.KeyD=0;const e=new V(1,0,0).applyQuaternion(S.q);return{side:+(S.v.dot(e)*3.6).toFixed(0),...st(),...ro()}"],
['h_cold_'+k,s(k)+"SW.parkCold();run(2);const a={...st(),...ro()};K.Space=1;let t=0;run(40,()=>{t+=1/60;return S.agl>15});K.Space=0;run(4);const b={t:+t.toFixed(1),...st(),...ro(),m:msg()};K.ControlLeft=1;run(30,()=>S.landed);const c={...st(),sink:+(S.sink||0).toFixed(2)};run(22);K.ControlLeft=0;return{a,b,c,off:{sys:SW.O.sys,...ro()}}"],
['h_auto_'+k,s(k)+"put(350,45);run(3);SW.toggleGlide();const o=[];let i=0;run(70,()=>{if(i++%240==0)o.push([Math.round(S.agl),+S.v.y.toFixed(1),Math.round(S.v.length()*3.6),+SW.RO.om.toFixed(2)].join(' '));return S.landed});return{o,sink:+(S.sink||0).toFixed(1),...st(),m:msg()}"],
['h_manual_'+k,s(k)+"const A=document.getElementById('assist');A.checked=false;put(120);S.pow=.5;const o=[];run(20,i=>{K.Space=S.v.y<-.3?1:0;K.ControlLeft=S.v.y>.3?1:0;if(i%240==0)o.push({...ro(),vy:+S.v.y.toFixed(1),v:+S.v.length().toFixed(0)})});A.checked=true;return{o,...st()}"],
['h_low_'+k,s(k)+"const o=[];for(const a of[0,1.6,3.2,4.7]){put(25,55);S.q.setFromAxisAngle(new V(0,1,0),a);S.v.set(-Math.sin(a)*55,0,-Math.cos(a)*55);let lo=1e9;run(40,()=>{lo=Math.min(lo,S.agl)});o.push([+lo.toFixed(0),S.dead?msg():0])}return o"],
['h_gun_'+k,s(k)+"put(120);run(1);const T=SW.targets.find(t=>!t.air);S.p.set(T.cx+900,T.h+120,T.cz);S.q.setFromAxisAngle(new V(0,1,0),Math.PI/2);S.v.set(0,0,0);SW.resetOrni();SW.toggleHover();SW.WP.tgt=T;run(3);const h=T.hp;K.KeyJ=1;run(5);K.KeyJ=0;const a={aim:SW.RO.gun.map(v=>+v.toFixed(2)),hp:[h,T.hp],left:SW.WP.gun};SW.WP.tgt=T;run(2);SW.launch();run(9);return{...a,mis:SW.WP.mis,dead:T.dead,m:msg(),...st()}"],
];
const pic=k=>[
['q_'+k,s(k)+"put(30);SW.toggleHover();run(3);near([-13,3,-13],42);return st()"],
['side_'+k,s(k)+"put(30);SW.toggleHover();run(3);near([-24,1,2],42)"],
['front_'+k,s(k)+"put(30);SW.toggleHover();run(3);near([2.5,0,-15],38)"],
['rear_'+k,s(k)+"put(30);SW.toggleHover();run(3);near([12,3.5,15],42)"],
['near_'+k,s(k)+`put(30);SW.toggleHover();run(2);const p=new V(-5.2,1.2,-8).applyQuaternion(S.q).add(S.p),t=new V(0,0,-2.6).applyQuaternion(S.q).add(S.p);eye(p,t,42)`],
['cock_'+k,s(k)+"SW.view(1);put(60,40);run(3);SW.renderFrame();SW.drawHud(1);SW.drawHud(1)"],
['gnd_'+k,s(k)+"SW.parkCold();run(2);near([-11,2,-12],46);return{...st(),...ro()}"],
['chase_'+k,s(k)+"SW.view(0);put(50,50);K.KeyD=1;run(4);K.KeyD=0;SW.drawHud(1)"],
];
const a=+process.argv[2]||0,k=['blackhawk','apache'][a%2],n=a>>1;
require('./util.cjs')(n<4?fly(k).slice(n*2,n*2+2):pic(k).slice((n-4)*4,(n-4)*4+4));
