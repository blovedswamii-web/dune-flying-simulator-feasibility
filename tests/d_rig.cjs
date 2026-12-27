// The dredge: pictures from all sides, its work and the lift frame
const pre="document.getElementById('menu').hidden=true;SW.go();const d=SW.dredges[0];SW.craft.visible=false;const at=(lx,ly,lz)=>new V(d.x+Math.cos(d.yaw)*lx+Math.sin(d.yaw)*lz,d.y+ly,d.z-Math.sin(d.yaw)*lx+Math.cos(d.yaw)*lz);const see=(a,b,f=50)=>{S.v.set(0,0,0);S.landed=true;S.p.set(d.x,d.y+900,d.z);const p=at(...a);p.y=Math.max(p.y,SW.hAt(p.x,p.z)+1.7);eye(p,at(...b),f);SW.advance(1e-4);eye(p,at(...b),f)};const go=(t,q=1/20)=>{S.p.set(d.x,d.y+900,d.z);S.landed=true;for(let i=0;i<t/q;i++){S.p.set(d.x,d.y+900,d.z);S.v.set(0,0,0);SW.advance(q)}};";
const L=[
['r_q',pre+"SW.setTime(0);go(8);see([-95,34,-120],[0,14,-4],46);return{st:d.st,store:d.store|0,v:d.v,load:d.load,ore:d.ore,feed:d.feed,waste:d.waste,p:d.p|0,pi:d.pi,ro:d.ro,tri:SW.R}"],
['r_side',pre+"go(1);see([125,22,5],[0,15,2],50)"],
['r_rear',pre+"see([62,30,130],[0,10,10],50)"],
['r_top',pre+"see([10,330,60],[0,0,59],55)"],
['r_foot',pre+"see([-48,1.7,-22],[-20,12,-34],62)"],
['r_drum',pre+"see([-38,9,-84],[0,5,-52],50)"],
['r_trail',pre+"see([-70,60,260],[0,0,60],55)"],
['r_far',pre+"see([900,420,1500],[0,60,0],50)"],
['r_noon',pre+"SW.setTime(3);see([95,28,-90],[0,13,0],48)"],
['r_night',pre+"SW.setTime(5);go(1);see([-95,34,-120],[0,14,-4],46)"],
];
module.exports=L;
if(require.main===module)require('./util.cjs')(process.argv[2]?L.filter((_,i)=>i%2==process.argv[2]):L);
