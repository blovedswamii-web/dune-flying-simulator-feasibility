// Pictures of one encounter from the outside: far wake, head, flank, mouth, pit
const pre="SW.go();const X=SW.harrow;const d=SW.dredges[0];document.getElementById('menu').hidden=true;SW.craft.visible=false;const far=()=>{S.landed=true;S.dead=0;S.p.set(((d.x+900)%32768+32768)%32768,900,((d.z+900)%32768+32768)%32768);S.v.set(0,0,0)};const go=(t,f)=>{for(let i=0;i<t*20;i++){far();SW.advance(1/20);if(f&&f())break}};const h=X.herd[0];const B=(s,x,y)=>{const o={};X.along(h,s*h.L,o);const c=Math.cos(h.yaw),n=Math.sin(h.yaw);return new V(o.x+c*x,o.y+y,o.z-n*x)};const see=(p,t,f=50)=>{const g=SW.hAt(p.x,p.z)+3;p.y=Math.max(p.y,g);const c=SW.cam;eye(p,t,f);SW.harrow.herd;far();SW.advance(1e-4);eye(p,t,f);U.uCam.value.copy(p)};";
const q=(v)=>`go(300,()=>h.br&&h.br.q>${v});`;
const L=[
['w_far',pre.replace('const h=X.herd[0];','const h=X.encounter();')+"X.force.feed(h);go(200,()=>h.ridge[8].a>4);see(B(.4,700,420),B(.35,0,0),50);return{a:Math.max(...h.ridge.map(q=>q.a)),st:h.st}"],
['w_low',pre+"see(B(.1,230,60),B(.2,0,30),60);return 1"],
['w_rise',pre+q(.3)+"see(B(0,260,70),B(.12,0,10),50);return{q:h.br&&h.br.q,tri:X.bodyInfo}"],
['w_head',pre+q(.42)+"const f=new V(-Math.sin(h.yaw),0,-Math.cos(h.yaw));const p=B(0,90,40).addScaledVector(f,170);see(p,B(.03,0,8),50);return{q:h.br&&h.br.q,free:h.free}"],
['w_front',pre+"const f=new V(-Math.sin(h.yaw),0,-Math.cos(h.yaw));see(B(0,8,10).addScaledVector(f,105),B(.05,0,0),60);return 1"],
['w_side',pre+"window.g0=[];for(let a=-140;a<=140;a+=8)for(let b=-140;b<=140;b+=8)g0.push(SW.hAt(d.x+a,d.z+b));"+q(.55)+"see(B(.2,330,110),B(.35,0,0),50);return{q:h.br&&h.br.q}"],
['w_top',pre+"see(B(.3,60,520),B(.3,0,0),55);return 1"],
['w_pit',pre+"go(60,()=>!h.br);go(75);see(new V(d.x+260,SW.hAt(d.x,d.z)+190,d.z+200),new V(d.x,SW.hAt(d.x,d.z),d.z),55);let lo=0;for(let a=-140;a<=140;a+=8)for(let b=-140;b<=140;b+=8)lo=Math.min(lo,SW.hAt(d.x+a,d.z+b)-g0[(a+140)/8*36+(b+140)/8]);return{pits:X.pits.length,d:d.st,deepest:+lo.toFixed(1)}"],
];
module.exports=L;/* 0 wake, 1 rise and front, 2 side and wreck */const a=process.argv[2];require('./util.cjs')(a=='0'?L.slice(0,2):a=='1'?[L[2],L[3],L[4]].map((q,i)=>i?q:[q[0],q[1].replace('const h=X.herd[0];','const h=X.encounter();X.force.feed(h);')]):a=='2'?L.slice(5).map((q,i)=>i?q:[q[0],q[1].replace('const h=X.herd[0];','const h=X.encounter();X.force.feed(h);')]):L);
