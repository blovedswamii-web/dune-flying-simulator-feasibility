// The B-2: flight figures, take-off, landing, bombs, low flight, pictures. Argument: 0 to 5
const s=`SW.go();SW.setHour(9.5);SW.setKind('b2');const E=SW.station;const put=(h,v=190,a=1)=>{for(const q in K)K[q]=0;S.dead=0;S.landed=false;S.mode=S.hm=S.th=0;S.hold=null;S.gear=0;S.p.set(E.x+300,0,E.z+300);S.p.y=SW.hAt(S.p.x,S.p.z)+h;S.w.set(0,0,0);S.q.setFromAxisAngle(new V(0,1,0),a);S.v.set(-Math.sin(a)*v,0,-Math.cos(a)*v)};const bank=()=>{const e=new SW.cam.rotation.constructor(0,0,0,'YXZ').setFromQuaternion(S.q);return+(e.z*57.3).toFixed(0)};const pic=(o,t,f)=>eye(new V(...o).applyQuaternion(S.q).add(S.p),new V(...t).applyQuaternion(S.q).add(S.p),f);`;
const L=[[
['b2_speed',s+"put(3000,200);S.pow=1;run(50);const a={...st(),mach:+S.mach.toFixed(2)};S.pow=.45;run(25);const c={...st(),mach:+S.mach.toFixed(2)};K.KeyD=1;let t=0;run(20,()=>{t+=1/60;return Math.abs(bank())>=45});const r=+t.toFixed(1);run(6);K.KeyD=0;const b=bank();K.KeyS=1;let g=0;run(5,()=>{g=Math.max(g,S.g)});K.KeyS=0;return{a,c,to45:r,most:b,g:+g.toFixed(1),...st()}"],
['b2_take',s+"const e=SW.strip();put(50,0,Math.atan2(-e.dx,-e.dz));S.p.set(e.x-e.dx*(e.L/2-70),e.y+SW.Q.foot,e.z-e.dz*(e.L/2-70));S.gear=1;S.landed=true;S.v.set(0,0,0);run(.5);const x=S.p.clone();K.ArrowUp=1;let d=0,v=0;run(60,()=>{if(!S.landed&&!d){d=S.p.distanceTo(x);v=S.v.length()*3.6}return d&&S.agl>120});K.ArrowUp=0;const a=st();run(10);return{roll:Math.round(d),kmh:Math.round(v),a,b:st()}"],
],[
['b2_land',s+"return land(6000,120)"],
['b2_bomb',s+"const o=[];for(const T of SW.targets.filter(t=>!t.air).slice(0,2)){put(900,190,0);S.p.set(T.cx+150,T.h+900,T.cz+5200);run(1);let n=0;run(40,()=>{const d=S.p.z-T.cz;if(!n&&d<2500){SW.launch();n=1}return T.dead});o.push({n,hp:T.hp,dead:Math.round(T.dead),left:SW.WP.mis,m:msg()})}return o"],
],[
['b2_low',s+"const o=[];for(const a of[0,1.6,3.2,4.7]){put(120,190,a);let lo=1e9;run(40,()=>{lo=Math.min(lo,S.agl)});o.push([+lo.toFixed(0),S.dead?msg():0])}return o"],
['b2_sea',s+"SW.setMap('sea');S.p.set(SW.RIG.x-4000,600,SW.RIG.z+1500);S.v.set(190,0,0);S.q.setFromAxisAngle(new V(0,1,0),-Math.PI/2);run(8);SW.launch();run(20);return{...st(),m:msg(),mis:SW.WP.mis}"],
],[
['u_q',s+"put(500);run(1);near([-26,13,-27],46)"],
['u_top',s+"put(500);run(1);pic([0,52,4],[0,0,0],58)"],
['u_front',s+"put(500);run(1);near([5,1.5,-40],44)"],
['u_rear',s+"put(500);run(1);near([22,10,34],50)"],
],[
['u_near',s+"put(500);run(1);pic([-7,4.2,-13],[0,1,-3.5],46)"],
['u_under',s+"put(500);run(1);near([-20,-16,-22],50)"],
['u_cock',s+"put(300);SW.view(1);run(2);SW.renderFrame();SW.drawHud(1);SW.drawHud(1)"],
['u_chase',s+"SW.view(0);put(300);run(2);K.KeyD=1;run(6);K.KeyD=0;SW.drawHud(1)"],
],[
['u_gnd',s+"const e=SW.strip();put(50,0,Math.atan2(-e.dx,-e.dz));S.p.set(e.x-e.dx*600,e.y+SW.Q.foot,e.z-e.dz*600);S.gear=1;S.landed=true;S.v.set(0,0,0);run(1);near([-19,2,-24],50);return st()"],
['u_app',s+"put(200,76);S.gear=1;S.mode=1;run(3);near([14,5,26],50)"],
]];
require('./util.cjs')(L[+process.argv[2]||0]);
