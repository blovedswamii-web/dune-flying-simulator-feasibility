// The Sirocco as a helicopter: wing shapes, hover, sideways flight, braking, dive and climb
const air="SW.setKind('sirocco');const lift=(h,v=0)=>{for(const k in K)K[k]=0;S.dead=0;S.landed=false;S.mode=S.hm=0;S.hs=S.hy=null;S.out=0;S.p.y=h;S.v.set(0,0,-v);S.q.set(0,0,0,1);S.w.set(0,0,0);S.th=SW.Q.mass*9.8;S.tuck=0;I.fold=0};const loc=()=>{const s=Math.atan2(-new V(0,0,-1).applyQuaternion(S.q).x,-new V(0,0,-1).applyQuaternion(S.q).z);return{f:+(-S.v.x*Math.sin(s)-S.v.z*Math.cos(s)).toFixed(1),r:+(S.v.x*Math.cos(s)-S.v.z*Math.sin(s)).toFixed(1)}};const key=(k,t)=>{K[k]=1;run(t);K[k]=0};const pit=()=>+(Math.asin(new V(0,0,-1).applyQuaternion(S.q).y)*57.3).toFixed(0);";
require('./util.cjs')([
['b_hover',air+"SW.go();lift(900);run(8);near([-9,5,13],52);return{...st(),...loc(),hz:S.hz}"],
['b_top',"near([0,24,1],50)"],
['b_go',air+"lift(900);const a=[];K.KeyW=1;for(const t of[1,2,3,6])run(t),a.push([pit(),Math.round(S.v.length()*3.6),Math.round(S.p.y)]);K.KeyW=0;run(6);near([-11,4,14],52);return{a,cruise:st()}"],
['b_stop',air+"lift(900,80);run(2);K.KeyS=1;run(1.6);const p0=S.p.clone(),a={pit:pit(),fl:S.flare,kmh:S.v.length()*3.6|0,g:S.g};let t=0;run(20,()=>{t+=1/60;return S.v.length()<3});K.KeyS=0;run(4);return{a,t:+t.toFixed(1),m:Math.round(p0.distanceTo(S.p)),end:st()}"],
['b_side',air+"lift(900);run(2);K.KeyD=1;run(4);const s=loc(),y0=S.p.y;K.KeyD=0;run(4);const r=loc();K.KeyS=1;run(6);const b=loc();K.KeyS=0;run(4);K.KeyE=1;const q0=S.q.clone();let w=0;run(2,()=>{w=Math.max(w,Math.abs(S.w.y))});K.KeyE=0;run(1);return{side:s,rest:r,back:b,yaw:(w*57.3)|0,dy:Math.round(S.p.y-y0)}"],
['b_climb',air+"lift(900);run(1);K.ArrowUp=1;run(3);near([-9,4,13],52);const c=S.v.y;K.ArrowUp=0;run(3);const h=S.p.y;run(3);return{climb:+c.toFixed(1),hold:+(S.p.y-h).toFixed(1)}"],
['b_dive',air+"lift(1900,55);run(1);K.KeyF=1;run(3.4);const d=st(),p=pit();let g=0;K.KeyF=0;const y0=S.p.y;run(.7,()=>{g=Math.max(g,S.g)});const o={fl:+S.flare.toFixed(2)};run(6,()=>{g=Math.max(g,S.g)});return{d,p,o,g:+g.toFixed(1),lost:Math.round(y0-S.p.y),end:st()}"],
['b_catch',air+"lift(1900,55);run(1);K.KeyF=1;run(3.4);K.KeyF=0;run(.75);near([-10,5,-14],55);return st()"],
['b_low',air+"lift(1300,50);run(1);K.KeyF=1;run(14);K.KeyF=0;run(3);return st()"],
['b_turn',air+"lift(900,65);run(1);const h=()=>Math.atan2(S.v.x,-S.v.z)*57.3;const a=h();K.KeyD=1;run(4);const b=h(),y=S.p.y;K.KeyD=0;run(4);return{turned:Math.round(b-a),y,end:st(),bank:S.bankC}"],
['b_land',air+"const s=SW.station;lift(s.y+40);S.p.x=s.x;S.p.z=s.z;K.ArrowDown=1;run(30,()=>S.landed);K.ArrowDown=0;run(3);near([-10,4,12],50);const l={...st(),sink:S.sink};K.ArrowUp=1;run(5);K.ArrowUp=0;return{l,up:st()}"],
['b_brakepic',air+"lift(900,80);run(2);K.KeyS=1;run(1.6);near([-10,4,-15],55);return S.flare"],
['b_divepic',air+"lift(1900,55);run(1);K.KeyF=1;run(3.2);near([-9,6,15],52);return S.tuck"],
['b_turnpic',air+"lift(900,65);run(1);K.KeyD=1;run(3);near([-9,5,14],52);return S.bankC"],
['b_gopic',air+"lift(900,30);K.KeyW=1;run(2);near([-15,2,3],50);return pit()"],
['b_front',air+"document.getElementById('hud').style.opacity=0;lift(900);run(4);near([-6,3,-13],44);return 1"],
['b_topd',air+"lift(1900,55);run(1);K.KeyF=1;run(3);near([0,16,3],55);return S.tuck"],
['b_wave',air+"lift(900);run(4);near([-12,4,9],48);return 1"],
['b_cock',air+"lift(900,40);run(2);SW.view(1);document.getElementById('hud').style.opacity=1;for(let i=0;i<30;i++){run(.05);SW.drawHud(.05)}return 1"],
['b_park',"SW.view(0);const s=SW.station;S.dead=0;for(const k in K)K[k]=0;S.p.set(s.x,s.y+2.6,s.z);S.v.set(0,0,0);S.q.set(0,0,0,1);S.mode=0;S.landed=true;run(6);near([-9,5,14],52);return st()"]]);
