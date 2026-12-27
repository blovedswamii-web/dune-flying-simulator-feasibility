// Pictures of a lift: 0 the Drover, clamps and docking, 1 carrying, crew, lark
const pre=`document.getElementById('menu').hidden=true;SW.go();const X=SW.lift;const F=X.drovers[0],d=SW.dredges[0];SW.craft.visible=false;const hide=()=>{S.dead=0;S.landed=false;S.p.set(((d.x+700)%32768+32768)%32768,500,((d.z+300)%32768+32768)%32768);S.v.set(0,0,0)};const go=(until,max=300,s=1/12)=>{let t=0;for(;t<max&&!until();t+=s){hide();SW.advance(s)}hide();for(let i=0;i<6;i++)SW.advance(1/60);return +t.toFixed(0)};
const see=(o,a,b,f=50)=>{SW.setTime(0);hide();const w=p=>new V(S.p.x+wr(o.x+Math.cos(o.yaw)*p[0]+Math.sin(o.yaw)*p[2]-S.p.x),o.y+(o.air||0)+p[1],S.p.z+wr(o.z-Math.sin(o.yaw)*p[0]+Math.cos(o.yaw)*p[2]-S.p.z));const A=w(a);A.y=Math.max(A.y,SW.hAt(A.x,A.z)+1.7);SW.cam.position.copy(A);for(let i=0;i<2;i++)SW.advance(1/60);eye(A,w(b),f)};`;
const G=[[
['p_side',pre+`X.scenario('A');SW.setTime(0);go(()=>F.st=='deploying'&&F.t>5);see(F,[-190,-30,-190],[0,-20,0],50);return{info:X.liftInfo(),st:F.st}`],
['p_front',pre+`see(F,[-30,-60,-270],[0,-5,0],46)`],
['p_top',pre+`see(F,[-120,150,-150],[0,0,0],52)`],
['p_under',pre+`see(d,[-52,3,-75],[0,60,5],70)`],
['p_clamp',pre+`go(()=>F.clamps.some(c=>c.q=='seek'||c.q=='close'),30,1/30);see(d,[-38,36,-48],[-17,31,-27],48);return F.clamps.map(c=>[c.q,+c.len.toFixed(1)])`],
['p_lock',pre+`go(()=>F.st=='tensioning'&&F.t>3,60);see(d,[-31,33,-41],[-17,31,-27],50);return X.misfit(F)`],
['p_lift',pre+`go(()=>d.air>9,80);see(d,[-150,20,-150],[0,45,0],54);return d.air`],
],[
['p_carry',pre+`X.scenario('A');SW.setTime(0);d.trip='yard';go(()=>0,1);F.trip='yard';go(()=>F.st=='transporting',400);see(F,[-420,60,-380],[0,-45,0],40);return{air:d.air,v:F.slip*3.6}`],
['p_far',pre+`see(F,[1500,60,2100],[0,-40,0],40)`],
['p_deck',pre+`see(F,[-19,41,-60],[0,36,0],62)`],
['p_cabin',pre+`see(F,[-22,-9,-86],[0,-5,-62],46)`],
],[
['p_lark',pre+`const L=X.larks[0];see({x:L.x,y:L.y,z:L.z,yaw:L.yaw},[-13,4,-15],[0,0,0],48);return L.st`],
['p_crew',pre+`X.scenario('C');SW.setTime(0);go(()=>0,3);const o=X.evacuate(d);go(()=>o.st=='wait',120);SW.craft.visible=true;SW.setKind('sirocco');S.p.set(o.x+14,0,o.z+3);S.p.y=SW.hAt(o.x+14,o.z+3)+SW.Q.foot;S.landed=true;S.q.set(0,0,0,1);X.cabin.goal=1;const adv=(n)=>{for(let i=0;i<n;i++){S.landed=true;S.v.set(0,0,0);S.p.set(o.x+14,SW.hAt(o.x+14,o.z+3)+SW.Q.foot,o.z+3);SW.advance(1/20)}};adv(45);X.cabin.go=true;adv(120);const c=new V(o.x+3,S.p.y+3.4,o.z-17);SW.setTime(0);eye(c,new V(o.x+7,S.p.y-.6,o.z+2),56);return{st:o.st,seats:o.seats,men:o.men.length,aboard:X.cabin.aboard,landed:S.landed}`],
],[
['p_doc',pre+`document.head.insertAdjacentHTML('beforeend','<style>body>*:not(#gl){visibility:hidden!important}#gl{visibility:visible!important}</style>');X.scenario('A');SW.setTime(0);go(()=>F.st=='docking',200);see(d,[-165,8,-150],[0,48,0],50);return F.st`],
]];
require('./util.cjs')(process.argv[2]?G[process.argv[2]]:G.flat());
