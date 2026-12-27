// Pictures of the Sirocco in each kind of flight, from the player's own cameras
const air="SW.setKind('sirocco');SW.go();SW.view(0);const {O}=SW;const lift=(h,v=0)=>{for(const k in K)K[k]=0;S.dead=0;S.landed=false;S.p.y=h;S.v.set(0,0,-v);S.q.set(0,0,0,1);S.w.set(0,0,0);SW.resetOrni()};const s=SW.station;";
require('./util.cjs')([
['v_take',air+"SW.parkCold();run(1);K.Space=1;run(.2);K.Space=0;run(7.5);K.Space=1;run(2.6);K.Space=0;return{...st(),hz:S.haze}"],
['v_sand',air+"lift(300);S.p.x=s.x+900;S.p.z=s.z+300;S.p.y=SW.hAt(S.p.x,S.p.z)+9;SW.toggleHover();run(7);return{...st(),hz:S.haze}"],
['v_fwd',air+"lift(260,40);K.KeyW=1;run(5);K.KeyW=0;return st()"],
['v_turn',air+"lift(300,80);K.KeyD=1;run(3);K.KeyD=0;return st()"],
['v_dive',air+"lift(1500,60);run(1);for(let i=0;i<200;i++){I.my=-1;SW.advance(1/60)}return{...st(),t:S.tuck}"],
['v_glide',air+"lift(700,60);run(1);SW.toggleGlide();run(4);return st()"],
['v_brake',air+"lift(500,80);run(1);K.KeyS=1;run(2);K.KeyS=0;return{...st(),f:S.flare}"],
['v_power',air+"lift(500,60);run(1);K.KeyW=K.ShiftLeft=1;run(4);K.KeyW=K.ShiftLeft=0;return st()"],
['v_orbit',air+"lift(500);SW.toggleHover();run(2);SW.view(2);SW.look.x=.9;SW.look.y=-.35;run(.5);SW.view(0);return st()"],
['v_cockhover',air+"lift(300);S.p.x=s.x;S.p.z=s.z;S.p.y=s.y+16;SW.toggleHover();run(4);SW.view(1);for(let i=0;i<20;i++){run(.05);SW.drawHud(.05)}SW.view(1);return st()"]]);
