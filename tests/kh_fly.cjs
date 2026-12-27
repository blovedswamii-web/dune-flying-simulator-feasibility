// Khamsin: 0 speeds and climb, 1 turn, stop, glide and dive, 2 land, start-up and shapes, 3 blades and picture rates
const pre=`SW.go();SW.setKind(KD);const {O,TU}=SW;const d0=SW.dredges[0];const far=(h,v)=>{for(const k in K)K[k]=0;SW.view&&0;S.landed=false;S.dead=0;S.p.set(d0.x+900,0,d0.z+1200);S.p.y=2600+h;S.v.set(0,0,-v);S.ias=v;S.q.set(0,0,0,1);S.w.set(0,0,0);SW.resetOrni();S.hs=S.hy=null;S.glide=false;S.gld=0;run(.2)};const kmh=()=>+(S.v.length()*3.6).toFixed();const bank=()=>+(new V(1,0,0).applyQuaternion(S.q).y*57.3).toFixed(1);`;
const both=(n,b)=>['khamsin','sirocco'].map(k=>[n+'_'+k,pre.replace('KD',`'${k}'`)+b]);
const kh=(n,b)=>[[n,pre.replace('KD',"'khamsin'")+b]];
const G=[[
...both('fast',`far(0,40);K.KeyW=1;let t200=0;run(30,i=>{if(!t200&&kmh()>=200)t200=i/60});const c=kmh();K.ShiftLeft=1;run(25);return{cruiseFull:c,to200:t200,max:kmh(),f:+O.f.toFixed(1),load:+O.load.toFixed(2)}`),
...both('climb',`far(0,0);O.hover=true;run(2);K.Space=1;let t=0,m=0;run(12,i=>{m=Math.max(m,S.v.y);if(!t&&S.v.y>8)t=i/60});K.Space=0;run(6);K.ControlLeft=1;let q=0;run(12,()=>{q=Math.min(q,S.v.y)});return{climb:+m.toFixed(1),to8:t,sink:+q.toFixed(1)}`),
...both('slide',`far(0,0);O.hover=true;run(2);K.KeyD=1;let m=0;run(16,()=>{m=Math.max(m,Math.hypot(S.v.x,S.v.z))});return{lateral:+(m*3.6).toFixed(),bank:bank()}`),
],[
...both('turn',`far(0,58);run(1);K.KeyD=1;let m=0,t30=0;run(10,i=>{const b=Math.abs(bank());m=Math.max(m,b);if(!t30&&b>30)t30=i/60});return{bank:m,to30:t30,kmh:kmh()}`),
...both('stop',`far(0,58);run(1);K.KeyS=1;let t=0,x=S.p.clone();run(40,i=>{if(-S.v.z<2){t=i/60;return 1}});return{stop:t,metres:+x.distanceTo(S.p).toFixed()}`),
...both('glide',`far(0,64);SW.toggleGlide();run(4);const a=[S.p.y,kmh(),O.f];run(15);const r={f:+O.f.toFixed(2),mode:O.mode,sink:+((a[0]-S.p.y)/15).toFixed(1),from:a[1],kmh:kmh()};SW.toggleGlide();let t=0;run(12,i=>{if(O.f>TU.hz*.8){t=i/60;return 1}});r.back=t;return r`),
...kh('dive',`far(0,55);I.my=-1;SW.K.ArrowDown=1;const y=S.p.y;run(7);const v=S.v.y,h=S.p.y,k=kmh();K.ArrowDown=0;I.my=0;let t=0;run(20,i=>{if(S.v.y>-1){t=i/60;return 1}});return{v:+v.toFixed(1),kmh:k,recover:t,height:+(h-S.p.y).toFixed()}`),
],[
...kh('start',`SW.parkCold();run(1);const a=[S.fold,O.f,S.landed,+S.p.y.toFixed(2)];K.Space=1;const tr=[];let off=0;run(30,i=>{if(i%90==0)tr.push([+O.f.toFixed(1),+S.fold.toFixed(2),+S.agl.toFixed(1)].join(' '));if(!off&&!S.landed)off=i/60;return off&&i/60>off+2});K.Space=0;return{a,off,tr}`),
...kh('land',`SW.parkCold();O.boot=1;O.sys=2;const y0=S.p.y;SW.resetOrni();S.landed=false;S.p.y+=22;O.gearT=1;O.hover=true;S.gear=1;run(3);K.ControlLeft=1;let q=0,c=0,t=0;run(40,i=>{c=Math.max(c,...O.comp);if(S.landed){t=i/60;return 1}q=S.v.y});run(3);K.ControlLeft=0;run(3);return{t,touch:+q.toFixed(2),press:+c.toFixed(2),rest:O.comp.map(v=>+v.toFixed(2)),dy:+(S.p.y-y0).toFixed(2),dead:S.dead,landed:S.landed}`),
...kh('gear',`far(0,20);run(1);O.gearT=0;let t=0;run(6,i=>{if(S.gear<=0){t=i/60;return 1}});return t`),
],[
...kh('blades',`const {wings,WING}=SW.khamsin,W=O.w;const seg=(p,q,r,s)=>{const d1=q.clone().sub(p),d2=s.clone().sub(r),w=p.clone().sub(r),a=d1.dot(d1),b=d1.dot(d2),c=d2.dot(d2),d=d1.dot(w),e=d2.dot(w),D=a*c-b*b;let u=D>1e-6?Math.max(0,Math.min(1,(b*e-c*d)/D)):0;let v=Math.max(0,Math.min(1,(b*u+e)/c));u=Math.max(0,Math.min(1,(b*v-d)/a));return p.clone().addScaledVector(d1,u).distanceTo(r.clone().addScaledVector(d2,v))};
const line=(w)=>{const a=wings.state.angles[w.i],m=wings.matrix(w,a).clone(),L=[];for(let i=0;i<=10;i++){const u=i/10;L.push(new V(w.s*(1.5+u*(WING.len-1.5)),a[3]*u*u*(1.35-.35*u),WING.trail*u*u).applyMatrix4(m))}return L};
const gap=()=>{let g=9;for(const s of[-1,1]){const A=W.filter(w=>w.s==s).map(line);for(let k=0;k<2;k++)for(let i=0;i<10;i++)for(let j=Math.max(0,i-3);j<Math.min(10,i+4);j++)g=Math.min(g,seg(A[k][i],A[k][i+1],A[k+1][j],A[k+1][j+1]))}return g};
let span=0,tip=9;const watch=(t)=>{let g=9;run(t,()=>{g=Math.min(g,gap());for(const w of W){const L=line(w);span=Math.max(span,Math.abs(L[10].x))}});return +g.toFixed(2)};const r={};
far(0,0);O.hover=true;run(2);r.hover=watch(3);K.KeyD=1;r.slide=watch(3);far(0,58);K.KeyW=1;K.ShiftLeft=1;run(6);r.fast=watch(3);K.KeyD=1;r.turn=watch(3);K.KeyD=K.KeyW=K.ShiftLeft=0;K.KeyS=1;r.brake=watch(5);far(0,64);SW.toggleGlide();r.glide=watch(5);r.span=+(2*span).toFixed(1);SW.parkCold();r.park=watch(2);
SW.resetOrni();S.landed=false;S.p.y+=1.2;O.hover=true;S.gear=1;run(.5);let lo=9;run(3,()=>{for(const w of W)for(const p of line(w))lo=Math.min(lo,p.y+4.0+S.agl)});r.tipAboveGround=+lo.toFixed(2);return r`),
...kh('rates',`const r={};for(const fps of[30,60,120]){far(0,0);O.hover=true;for(let i=0;i<fps*3;i++)SW.advance(1/fps);const p=O.phase;let n=0,l=0,mx=0;const w=O.w[1];let last=null,dir=0;for(let i=0;i<fps*2;i++){SW.advance(1/fps);const a=SW.khamsin.wings.state.angles[1][0];mx=Math.max(mx,Math.abs(a))}r[fps]={beats:+((O.phase-p)/6.283/2).toFixed(2),f:+O.f.toFixed(2),amp:+(O.A*57.3).toFixed(),vy:+S.v.y.toFixed(2),fan:SW.khamsin.wings.fan.visible}}return r`),
]];
require('./util.cjs')(process.argv[2]?G[process.argv[2]]:G.flat());
