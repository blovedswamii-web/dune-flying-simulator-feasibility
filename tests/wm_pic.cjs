// Pictures of one breach: 0 shoulders and slides, 1 head comes up, 2 mouth, 3 flank, hole and what stays
const pre="SW.go();const X=SW.harrow;document.getElementById('menu').hidden=true;for(const i of['left','right','bar','hud'])if(document.getElementById(i))document.getElementById(i).style.display='none';SW.craft.visible=false;ST.left=9999;SW.setHour(16);const d=SW.dredges[0];const far=()=>{S.landed=true;S.dead=0;S.p.set(((d.x+900)%32768+32768)%32768,900,((d.z+900)%32768+32768)%32768);S.v.set(0,0,0)};const see=(p,t,f=50)=>{p.y=Math.max(p.y,SW.hAt(p.x,p.z)+3);eye(p,t,f);far();SW.advance(1e-5);eye(p,t,f)};const B=(h,s,x,y)=>{const o={};X.along(h,s*h.L,o);const c=Math.cos(h.yaw),n=Math.sin(h.yaw);return new V(o.x+c*x,h.g+y,o.z-n*x)};const go=(t,f)=>{for(let i=0;i<t*20;i++){far();SW.advance(1/20);if(f&&f())break}};const F=(h,p,m)=>p.addScaledVector(new V(-Math.sin(h.yaw),0,-Math.cos(h.yaw)),m);";
const st="const h=X.encounter();X.force.feed(h);", h0="const h=X.herd[0];",ev="({st:h.st,q:h.br&&+h.br.q.toFixed(2),open:h.open,holes:X.holes.map(o=>+o.q.toFixed(2)),load:X.grains,rise:X.events.rise|0,slide:X.events.slide|0,tri:X.bodyInfo.tris,ms:+X.win.ms.toFixed(1),kb:X.win.kb|0,free:h.free|0,dep:h.dep|0,lift:+Math.max(...h.ridge.map(q=>X.liftAt(q.x,q.z))).toFixed(1),err:document.getElementById('gl').getContext('webgl2').getError()})";
const top=(q,t=15)=>"const h=X.encounter();SW.dredges.forEach(q=>q.hold=1);X.CFG.cover=0;h.rest=1e4;h.dep=60;h.v=15;X.layPath&&X.layPath(h);h.y=h.g-60;X.force.rise(h);h.br.top="+t+"*h.k;go(80,()=>h.br&&h.br.q>"+q+");";
const G=[[
['p_app',pre+st+"go(48);see(B(h,.05,260,70),B(h,.12,0,3),58);return "+ev],
['p_app2',pre+h0+"see(F(h,B(h,0,60,40),260),B(h,.1,0,2),50);return "+ev],
],[
['p_rise1',pre+top(.2,30)+"see(F(h,B(h,0,120,42),110),B(h,0,0,2),58);return "+ev],
['p_rise2',pre+h0+"go(20,()=>h.br.q>.3);see(F(h,B(h,0,130,30),110),B(h,.04,0,12),58);return "+ev],
],[
['p_mouth',pre+top(.35,30)+"see(F(h,B(h,0,26,30),95),new V(h.x,h.y+2,h.z),55);return "+ev],
['p_mouth2',pre+h0+"go(9,()=>h.br.q>.47);see(F(h,B(h,0,-60,h.y-h.g+2),75),new V(h.x,h.y+2,h.z),55);return "+ev],
],[
['p_dive',pre+top(.72,30)+"see(F(h,B(h,0,210,120),60),B(h,.12,0,8),55);return "+ev],
['p_after',pre+h0+"const p=[h.x,h.z];go(26);see(new V(X.holes[1].x+190,h.g+110,X.holes[1].z+150),new V(X.holes[1].x,h.g,X.holes[1].z),55);return "+ev],
]];
require('./util.cjs')(process.argv[2]?G[process.argv[2]]:G.flat());
