// Stage 1: grey sand, low sun, no grains, no body. The ridge alone must show where it goes
const pre="SW.go();const X=SW.harrow;document.getElementById('menu').hidden=true;SW.craft.visible=false;ST.left=9999;const d=SW.dredges[0];const far=()=>{S.landed=true;S.dead=0;S.p.set(((d.x+900)%32768+32768)%32768,900,((d.z+900)%32768+32768)%32768);S.v.set(0,0,0)};const see=(p,t,f=50)=>{p.y=Math.max(p.y,SW.hAt(p.x,p.z)+3);eye(p,t,f);far();SW.advance(1e-5);eye(p,t,f)};const B=(h,s,x,y)=>{const o={};X.along(h,s*h.L,o);const c=Math.cos(h.yaw),n=Math.sin(h.yaw);return new V(o.x+c*x,h.g+y,o.z-n*x)};const go=(t,f)=>{for(let i=0;i<t*20;i++){far();if(f)f();SW.advance(1/20)}};";
const h0="const h=X.herd[0];";
const L=[
['g_1km',pre+"SW.setHour(17);const h=X.encounter();SW.dredges.forEach(q=>{q.hold=1});X.CFG.view=1;X.CFG.dust=0;X.CFG.cover=9;X.herd[0].rest=1e4;go(45,()=>{h.rest=999;h.way={x:h.x-Math.sin(h.yaw+.25)*1500,z:h.z-Math.cos(h.yaw+.25)*1500}});see(B(h,.6,900,420),B(h,.6,0,0),50);return{r:Math.max(...h.ridge.map(q=>q.a)).toFixed(1),lift:Math.max(...h.ridge.map(q=>X.liftAt(q.x,q.z))).toFixed(1),cover:(h.dep-h.Hh).toFixed(1),win:X.win,tr:X.trails.length}"],
['g_100',pre+h0+"see(B(h,-.3,170,100),B(h,.15,0,4),60);return X.events.rise|0"],
['g_near',pre+h0+"see(B(h,-.25,60,16),B(h,.1,0,8),65);return 1"],
['g_top',pre+h0+"X.CFG.view=2;see(B(h,.8,5,1300),B(h,.8,0,0),55);return 1"],
['g_sand',pre+h0+"X.CFG.view=0;see(B(h,.6,700,330),B(h,.6,0,0),50);return 1"],
];
require('./util.cjs')(L);
