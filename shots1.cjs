require('./test.cjs')([
['menu',()=>{for(let i=0;i<20;i++)SW.advance(.05);return {st:SW.station,m:SW.masts.map(m=>m.name),a:SW.arches.length}}],
['chase',()=>{SW.go();for(let i=0;i<120;i++)SW.advance(1/60);return {agl:SW.S.agl,v:SW.S.v.length(),al:SW.S.alpha}}],
['cockpit',()=>{SW.view(1);SW.advance(.02)}],
['sunset',()=>{SW.view(0);SW.setTime(1);for(let i=0;i<60;i++)SW.advance(1/60)}],
]);
