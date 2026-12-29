// Low flight, one aircraft for each run (0 F-35B, 1 F-22A, 2 Sirocco, 3 Khamsin): what the ground does to an aircraft that nobody steers into it
const run=k=>`SW.go();document.getElementById('menu').hidden=true;ST.left=9999;SW.lift&&(SW.lift.drovers.forEach(q=>q.hold=1));
const T0=performance.now();const jet=${k<2},out={},bad=[];let seed=417;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const V0=jet?[20,55,75,110,170]:[3,9,16,28,45],H=[6,15,35];let n=0;
const keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','Space','ControlLeft'];
const P=[];for(const how of['off','tap'])for(const v of V0)for(const h of H)if(!jet||v>=75||v==55)P.push([how,v,h]);for(let i=P.length;i-->1;){const j=(R()*(i+1))|0;[P[i],P[j]]=[P[j],P[i]]}for(const [how,v,h] of P){if(performance.now()-T0>85000)break;let x,z;for(let i=0;i<200;i++){x=R()*32768;z=R()*32768;if(SW.harrow.clearAt(x,z)>150&&SW.hAt(x,z)>2)break}
const a=R()*6.283;for(const q in K)K[q]=0;SW.setKind('${['f35','f22','sirocco','khamsin'][k]}');S.dead=0;S.landed=false;S.mode=jet&&v<60?1:0;S.hm=S.mode;S.gear=S.mode;S.pow=.6;S.th=0;S.w.set(0,0,0);S.q.set(0,Math.sin(a/2),0,Math.cos(a/2));S.v.set(-Math.sin(a)*v,0,-Math.cos(a)*v);S.p.set(x,SW.hAt(x,z)+h+3,z);if(!jet){SW.O.sys=2;SW.O.boot=1;SW.O.f=8;SW.O.hover=false;S.glide=false;S.hs=S.hy=null;SW.O.gearT=0;S.gear=0}
let low=0,stuck=0,min=99,end='',said='';const tap=keys[(R()*4)|0+(jet?0:4)];for(let i=0;i<20*30;i++){if(how=='tap')K[tap]=i>20&&i<50?1:0;const l0=S.landed;SW.advance(1/30);min=Math.min(min,S.agl);if(S.dead){end='CRASH '+msg();break}if(S.landed&&!l0){end='LANDED '+msg();said=i/30|0}if(S.agl<1&&!S.landed)stuck++;if(S.agl<4)low++}
n++;const key=how+' '+(end?end.split(',')[0].slice(0,38):stuck>30?'STUCK':'flies');out[key]=(out[key]||0)+1;if(end||stuck>30)bad.push([how,tap,v,h,end.slice(0,30),said,'min'+min.toFixed(1),'stuck'+stuck,(S.v.length()*3.6|0)+'kmh'].join(' '))}
for(const q in K)K[q]=0;return{n,out,bad:bad.slice(0,14)}`;
const a=process.argv[2]||0;require('./util.cjs')([['low_'+a,run(+a)]]);
