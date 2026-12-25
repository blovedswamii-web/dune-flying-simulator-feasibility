// Ocean and carrier pictures
require('./util.cjs')([
['o_start',"SW.setKind('halberd');SW.setMap('sea');SW.go();run(3);return st()"],
['o_vael',"const e=SW.strip();eye(new V(e.x-1500,e.y+130,e.z+900),new V(e.x,e.y+20,e.z),52)"],
['o_under',"const e=SW.strip();eye(new V(e.x-900,430,e.z-700),new V(e.x,e.y-60,e.z),62)"],
['o_deck',"const e=SW.strip();eye(new V(e.x-560,e.y+24,e.z+18),new V(e.x,e.y+60,e.z),66)"],
['o_wave',"S.p.set(SW.strip().x-3000,160,SW.strip().z+5200);const u=SW.bigU(S.p.x,S.p.z);SW.BIG.x0+=u-1500;SW.advance(1/60);eye(new V(S.p.x-1100,330,S.p.z+1500),new V(S.p.x-1500,190,S.p.z),62)"],
['o_dusk',"SW.setTime(1);const e=SW.strip();eye(new V(e.x-1700,e.y-250,e.z+1000),new V(e.x,e.y,e.z),56)"]]);
