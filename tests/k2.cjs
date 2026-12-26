// Close looks at the sea, and what they cost to draw
const o=[["n0","SW.setKind('f35');SW.setMap('sea');SW.go();run(1)"]];
for(const [n,h,a] of [['eye',1.6,.13],['down',2.2,1.1],['low',5,.3],['m20',20,.6],['m60',60,.8],['m300',300,.7]])o.push(['n_'+n,`const c=SW.strip(),x=c.x-3000,z=c.z+2500;SW.advance(1/60);eye(new V(x,${h},z),new V(x+100*Math.cos(${a}),${h}-100*Math.sin(${a}),z+20),60)`+(n=='down'?`;const px=new Uint8Array(4),g=document.getElementById('gl').getContext('webgl2'),t0=performance.now();for(let i=0;i<4;i++){SW.renderFrame();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)}return{ms:Math.round((performance.now()-t0)/4)}`:'')]);
require('./util.cjs')(o);
