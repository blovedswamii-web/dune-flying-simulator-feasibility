require('./test.cjs')([['dyn',()=>{SW.go();const {S,ST}=SW,o={};S.p.y=700;let k=0;const run=t=>{for(let i=0;i<t*60;i++)SW.advance(1/60)};
run(27);o.auto=[ST.on,document.getElementById('msg').textContent];run(12);o.grown=ST.i;
// hands-off flight through the middle of the storm
let worst=0,dead=0,mn=9e9;S.p.y=500;ST.x=S.p.x;ST.z=S.p.z;for(let i=0;i<3600;i++){SW.advance(1/60);if(i%60==0){ST.x=S.p.x;ST.z=S.p.z;ST.left=99}worst=Math.max(worst,Math.abs(S.w.z));mn=Math.min(mn,S.agl);if(S.dead)dead=1}
o.minute={near:ST.near,worst,mn,dead,y:S.p.y,kmh:S.v.length()*3.6};SW.toggleStorm();run(16);o.faded=[ST.i,ST.near];return o}]],{width:700,height:600});
