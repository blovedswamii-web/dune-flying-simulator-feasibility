// Halberd: pictures, hover, conversion, top speed, landing
require('./util.cjs')([
['h_q',"SW.setKind('halberd');SW.go();SW.setTime(2);S.p.y+=300;run(3);near([-11,4,-13],44)"],
['h_top',"near([0,24,1],48)"],['h_rear',"K.Space=1;run(3);near([8,3.5,17],46)"],
['h_fast',"S.p.y+=900;run(45);const a=st();K.Space=0;let g=0;K.KeyS=1;run(2.5,()=>{g=Math.max(g,S.g)});K.KeyS=0;return{a,g}"],
['h_hover',"SW.spawn();SW.landMode();let t=0;run(60,()=>{t+=1/60;return S.hm>.99&&S.v.length()<3});near([-9,-4,-11],46);return{t:+t.toFixed(),...st()}"],
['h_land',"const s=SW.station;S.p.set(s.x,s.y+30,s.z);S.v.set(0,0,0);K.ArrowDown=1;run(40,()=>S.landed);K.ArrowDown=0;run(1);near([-10,3,-12],46);return{sink:S.sink,...st()}"],
['h_off',"K.ArrowUp=1;run(4);K.ArrowUp=0;SW.landMode();run(14);return st()"]]);
