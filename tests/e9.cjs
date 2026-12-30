// Water landings on Orrin in all three aircraft, a take-off from the water, and the great wave
const far="SW.BIG.x0+=SW.bigU(S.p.x,S.p.z)-7000;SW.advance(1/60);";
require('./util.cjs')([
['w_f22',"SW.setKind('f22');SW.setMap('sea');SW.go();S.p.y=300;{const e=SW.strip();S.p.x=e.x-3200;S.p.z=e.z+2300}"+far+"SW.landMode();let r=0;run(110,()=>S.landed);const td=S.v.length()*3.6,sink=S.sink;run(2);near([-16,4,-14],50);return{wl:S.wl,td:td|0,sink,...st()}"],
['w_f22off',"run(12);const a=st();K.ArrowUp=1;run(.3);K.ArrowUp=0;let x=S.p.x,m=0;run(25,()=>{if(S.landed)m=Math.abs(S.p.x-x);return S.agl>40});return{a,roll:m|0,b:st()}"],
['w_f35',"SW.setKind('f35');SW.spawn();S.p.y=120;{const e=SW.strip();S.p.x=e.x-3200;S.p.z=e.z+2300}"+far+"SW.landMode();run(60,()=>S.hm>.99&&S.v.length()<3);K.ArrowDown=1;run(60,()=>S.landed);K.ArrowDown=0;run(.5);near([-13,4,-13],48);return{sink:S.sink,...st()}"],
['w_wave',"SW.BIG.x0+=SW.bigU(S.p.x,S.p.z)-2200;let t=0;for(;t<40&&!S.dead;t+=1/60)SW.advance(1/60);return{t:t|0,...st()}"],
['w_sir',"S.dead=0;SW.setKind('sirocco');SW.spawn();S.p.y=60;{const e=SW.strip();S.p.x=e.x-3200;S.p.z=e.z+2300}"+far+"SW.landMode();run(40,()=>S.hm>.99&&S.v.length()<3);K.ArrowDown=1;run(60,()=>S.landed);K.ArrowDown=0;return{sink:S.sink,...st()}"],
['w_big',"S.p.y=160;S.landed=false;SW.BIG.x0+=SW.bigU(S.p.x,S.p.z)-1500;SW.advance(1/60);eye(new V(S.p.x-1100,330,S.p.z+1500),new V(S.p.x-1500,190,S.p.z),62)"]]);
