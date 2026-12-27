// The full encounter through the normal systems: listen, approach, warn, sink, break out, dive, pit
const pre="SW.go();const X=SW.harrow;const d=SW.dredges[0];const far=()=>{S.landed=true;S.dead=0;S.p.set(((d.x+500)%32768+32768)%32768,d.base>-500?d.base+350:400,((d.z+420)%32768+32768)%32768);S.v.set(0,0,0)};";
require('./util.cjs')([
['hw_a',pre+`const h=X.encounter();far();const o={L:h.L|0,D0:Math.hypot(wr(h.x-d.x),wr(h.z-d.z))|0,log:[]};let hs='',ds='',t=0,mx=0,free=0,ms=0,n=0;
 for(;t<620&&!(h.eaten&&!h.br&&h.st=='roaming');t+=1/20){far();SW.advance(1/20);if(h.st!=hs||d.st!=ds){hs=h.st;ds=d.st;o.log.push([t|0,hs,ds,Math.hypot(wr(h.x-d.x),wr(h.z-d.z))|0,h.dep|0].join(' '))}mx=Math.max(mx,...h.ridge.map(q=>q.a));free=Math.max(free,h.free||0);ms=Math.max(ms,X.win.ms)}
 return{...o,t:t|0,ridge:+mx.toFixed(1),free:free|0,ms:+ms.toFixed(1),eaten:h.eaten,pits:X.pits.length,gone:d.st}`]]);
