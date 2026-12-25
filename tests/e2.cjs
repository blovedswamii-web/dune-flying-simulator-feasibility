// F-22 flight in the desert: speed, turn, approach, landing and take-off
require('./util.cjs')([
['r_run',"SW.setKind('f22');SW.go();const e=SW.strip();run(5);const a=st();S.p.y+=900;K.Space=1;S.pow=1;run(55);const b=st();K.Space=0;S.pow=.8;S.v.multiplyScalar(.7);S.p.y+=500;K.KeyD=1;run(1.1);K.KeyD=0;K.KeyS=1;let g=0;run(4,()=>{g=Math.max(g,S.g)});K.KeyS=0;return{strip:[e.x,e.z,+e.y.toFixed(1),e.drop],a,b,maxg:+g.toFixed(1),st:st()}"],
['r_land',"const o=land(3600,120);near([-15,4,-16],50);return o"],
['r_off',"K.ArrowUp=1;let x=S.p.clone();let d=0;run(40,()=>{if(!S.landed&&!d)d=S.p.distanceTo(x);return S.mode==0&&!S.landed});K.ArrowUp=0;const a=st();run(20);return{roll_m:+d.toFixed(),a,b:st()}"],
['r_strip',"const e=SW.strip();eye(new V(e.x-e.dx*1500,e.y+130,e.z-e.dz*1500),new V(e.x,e.y,e.z),50)"]]);
