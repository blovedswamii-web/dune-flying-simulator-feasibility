// Halberd weapons, and a flight through the ring of Vael over the blade
require('./util.cjs')([
['x_arms',"SW.setKind('halberd');SW.go();run(1);const t=SW.targets[0];SW.advance(1/60);const a=t.v.clone().normalize();S.p.copy(t.p).addScaledVector(a,-1500);S.v.copy(a).multiplyScalar(200);S.q.setFromAxisAngle(new V(0,1,0),Math.atan2(-a.x,-a.z));run(2);const l=SW.WP.lock;SW.launch();let hit=0;run(14,()=>hit=t.dead);const m={lock:l,hit:hit>0,mis:SW.WP.mis};K.KeyJ=1;run(.5);K.KeyJ=0;return{...m,gun:SW.WP.gun}"],
['x_ring',"SW.setMap('sea');SW.spawn();const e=SW.strip();S.p.set(e.x-1500,e.y+45,e.z);S.v.set(200,0,0);S.q.setFromAxisAngle(new V(0,1,0),-Math.PI/2);S.w.set(0,0,0);S.pow=.6;run(15);return{past:+(S.p.x-e.x).toFixed(),...st()}"]]);
