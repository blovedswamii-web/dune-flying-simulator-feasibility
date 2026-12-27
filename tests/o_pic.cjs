// Pictures of the Sirocco from all sides
const air="SW.setKind('sirocco');SW.go();document.getElementById('hud').style.opacity=0;const lift=(h,v=0)=>{for(const k in K)K[k]=0;S.dead=0;S.landed=false;S.p.y=h;S.v.set(0,0,-v);S.q.set(0,0,0,1);S.w.set(0,0,0);SW.resetOrni()};";
require('./util.cjs')([
['o_q',air+"lift(900);SW.toggleHover();run(4);near([-11,5,-15],50);return st()"],
['o_side',"near([-19,1,0],42)"],['o_top',"near([0,30,.1],48)"],['o_front',"near([0,1,-20],42)"],
['o_rear',"near([9,5,15],50)"],['o_root',"near([5.2,3.2,-3.2],48)"],['o_head',"near([-3.6,1.2,-9.5],42)"],
['o_cold',"SW.parkCold();run(5);near([-9,2.2,-13],46);return{...st(),fold:S.fold,y:S.p.y}"],
['o_cold2',"near([10,5,12],50)"],
['o_cock',air+"lift(300,60);run(2);SW.view(1);document.getElementById('hud').style.opacity=1;for(let i=0;i<30;i++){run(.05);SW.drawHud(.05)}return st()"]]);
