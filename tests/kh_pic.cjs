// Pictures of the Khamsin: 0 straight views, 1 cockpit, wings and flight. Straight views use a very long lens
const pre=`SW.go();SW.setKind('khamsin');SW.setTime(0);const {O}=SW;const w={x:SW.station.x,z:SW.station.z},d0=SW.dredges[0];const park=()=>{SW.parkCold();for(let i=0;i<20;i++)SW.advance(1/30)};const fly=(h,v)=>{S.landed=false;S.dead=0;S.p.set(d0.x+900,0,d0.z+1200);S.p.y=SW.hAt(S.p.x,S.p.z)+h;S.v.set(0,0,-v);S.ias=v;S.v.set(0,0,-v);S.q.set(0,0,0,1);S.w.set(0,0,0);SW.resetOrni();S.hs=S.hy=null};const flat=(x,y,z,s=11)=>{const d=new V(x,y,z).normalize().multiplyScalar(150);eye(d.applyQuaternion(S.q).add(S.p),S.p,s)};SW.patrolRoot.visible=false;document.head.insertAdjacentHTML('beforeend','<style>body>*:not(#gl){visibility:hidden!important}</style>');`;
const G=[[
['k_front',pre+`fly(300,0);O.gearT=1;S.gear=1;SW.view(0);O.hover=true;run(1);flat(0,.02,-1,7)`],
['k_side',pre+`flat(-1,.02,0,7)`],
['k_top',pre+`flat(.001,1,0,15)`],
['k_rear',pre+`flat(0,.05,1,7)`],
['k_q',pre+`near([-13,5,-17],38)`],
['k_nose',pre+`near([-4.5,2.6,-14],40)`],
],[
['k_fold',pre+`park();near([-15,4,-16],44);return[S.agl,O.boot,S.fold]`],
['k_foldr',pre+`near([14,6,19],44)`],
['k_cock',pre+`fly(120,40);SW.view(1);run(1.2)`],
['k_down',pre+`SW.look.on=true;SW.look.y=.55;run(.05);return[SW.look.x,SW.look.y]`],
['k_left',pre+`SW.look.y=0;SW.look.x=.95;run(.05)`],
['k_root',pre+`SW.look.x=0;SW.look.on=false;SW.view(0);fly(200,0);O.hover=true;run(1);near([6.5,5.5,4],46)`],
],[
['k_hover',pre+`fly(14,0);O.hover=true;run(2);near([-20,3,-24],48);return st()`],
['k_glide',pre+`fly(500,62);run(.3);SW.toggleGlide();run(4);near([-16,12,22],50);return[st(),O.mode]`],
['k_fast',pre+`fly(400,70);K.KeyW=K.ShiftLeft=1;run(6);K.KeyW=K.ShiftLeft=0;near([20,8,22],50);return[st(),O.f]`],
['k_chase',pre+`fly(90,50);run(3)`],
],[
['k_face',pre+`fly(300,0);O.gearT=1;S.gear=1;SW.view(0);O.hover=true;run(1);near([-7,2.4,-13],34)`],
['k_face2',pre+`near([1.5,2.2,-15],30)`],
['k_cock2',pre+`SW.view(1);run(.3);SW.look.on=true;SW.look.y=.35;run(.05);SW.drawHud(.5);SW.drawHud(.5)`],
['k_belly',pre+`SW.look.on=false;SW.look.y=0;SW.view(0);run(.2);near([-12,-6,8],46)`],
]];
require('./util.cjs')(process.argv[2]?G[process.argv[2]]:G.flat());
