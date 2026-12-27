const air="SW.setKind('sirocco');SW.go();const lift=(h,v=0)=>{for(const k in K)K[k]=0;S.dead=0;S.landed=false;S.p.y=h;S.v.set(0,0,-v);S.q.set(0,0,0,1);S.w.set(0,0,0);SW.resetOrni()};const s=SW.station;";
require('./util.cjs')([['d_wash',air+"lift(300);S.p.x=s.x+900;S.p.z=s.z+300;S.p.y=SW.hAt(S.p.x,S.p.z)+7;SW.toggleHover();run(5);near([-16,3,-19],52);return{...st(),hz:S.haze}"],
['d_land',"K.ControlLeft=1;run(20,()=>S.landed);K.ControlLeft=0;run(1);near([-10,.6,-14],50);return st()"]]);
