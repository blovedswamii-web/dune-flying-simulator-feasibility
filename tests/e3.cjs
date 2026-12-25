// Ocean pictures
require('./util.cjs')([
['o_start',"SW.setKind('f22');SW.setMap('sea');SW.go();run(4);return st()"],
['o_wave',"const x=S.p.x;S.p.set(SW.strip().x-3000,160,SW.strip().z+5200);const u=SW.bigU(S.p.x,S.p.z);SW.BIG.x0+=u-1500;SW.advance(1/60);eye(new V(S.p.x,95,S.p.z),new V(S.p.x-1500,230,S.p.z-300),62)"],
['o_side',"eye(new V(S.p.x-1100,330,S.p.z+1500),new V(S.p.x-1500,190,S.p.z),62)"],
['o_above',"eye(new V(S.p.x-2600,1100,S.p.z-1500),new V(S.p.x-1300,200,S.p.z),62)"],
['o_deck',"const e=SW.strip();eye(new V(e.x-820,170,e.z+420),new V(e.x,60,e.z),55)"],
['o_moon',"SW.setTime(1);const e=SW.strip();eye(new V(e.x-600,40,e.z+700),new V(e.x-600+620,300,e.z+700-700),66)"]]);
