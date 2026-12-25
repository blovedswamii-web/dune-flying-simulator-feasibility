// Ocean: deck landing and take-off in the F-22, and a deck landing in the F-35B, then the solid parts of Vael
require('./util.cjs')([
['o_land',"SW.setMap('sea');SW.setKind('f22');SW.go();SW.BIG.x0+=5000;const o=land(3200,-80);near([-15,4,-16],50);return o"],
['o_off',"K.ArrowUp=1;run(40,()=>S.mode==0&&!S.landed);K.ArrowUp=0;const a=st();run(6);return{a,b:st()}"],
['o_vert',"SW.setKind('f35');const e=SW.strip();S.dead=0;S.landed=false;S.p.set(e.x,e.y+40,e.z);S.v.set(0,0,0);S.q.set(0,0,0,1);S.w.set(0,0,0);S.mode=1;S.hm=1;S.th=SW.Q.mass*9.8;SW.WP.gun=3;K.ArrowDown=1;run(40,()=>S.landed);K.ArrowDown=0;run(1);const a={...st(),sink:S.sink,gun:SW.WP.gun};K.ArrowUp=1;run(6);K.ArrowUp=0;return{a,b:st()}"],
['o_solid',"const e=SW.strip(),R=SW.RING,h=(a,c,y)=>SW.hitCarrier(e.x+a,e.y+y,e.z+c);return{free:[h(0,0,3),h(0,0,70),h(300,20,10),h(-900,0,60)],ring:h(0,R.R,R.y),hull:h(0,0,-60),sphere:h(0,0,R.y+R.R)}"]]);
