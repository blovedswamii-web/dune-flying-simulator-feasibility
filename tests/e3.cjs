// Ocean and carrier pictures
require('./util.cjs')([
['o_start',"SW.setKind('f35');SW.setMap('sea');SW.go();run(3);return st()"],
['o_vael',"const e=SW.strip();eye(new V(e.x-1900,e.y+330,e.z+1300),new V(e.x,e.y-90,e.z),52)"],
['o_close',"const e=SW.strip();eye(new V(e.x-700,e.y-60,e.z+900),new V(e.x-200,e.y-80,e.z+300),58)"],
['o_yard',"const e=SW.strip();eye(new V(e.x-190,e.y+30,e.z+30),new V(e.x+40,e.y+12,e.z+125),58)"],
['o_under',"const e=SW.strip();eye(new V(e.x-1300,330,e.z-1100),new V(e.x,e.y-120,e.z),62)"],
['o_deck',"const e=SW.strip();eye(new V(e.x-560,e.y+40,e.z-40),new V(e.x,e.y+20,e.z+30),60)"],
['o_wave',"S.p.set(SW.strip().x-3000,160,SW.strip().z+5200);const u=SW.bigU(S.p.x,S.p.z);SW.BIG.x0+=u-1500;SW.advance(1/60);eye(new V(S.p.x-1100,330,S.p.z+1500),new V(S.p.x-1500,190,S.p.z),62)"],
['o_dusk',"SW.setTime(1);const e=SW.strip();eye(new V(e.x-2000,e.y-250,e.z+1500),new V(e.x,e.y-60,e.z),56)"]]);
