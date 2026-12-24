const {chromium}=require('playwright'),fs=require('fs');
const OUT=process.env.OUT||'/tmp/claude-0/s/238619611097/scratchpad';
module.exports=async(shots,size={width:1280,height:720})=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:size});p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|ERR_/.test(m.text())&&console.log(m.type(),m.text().slice(0,900)));p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,600)));
 await p.route('**/*',r=>{const u=r.request().url();if(u.includes('/three@'))return r.fulfill({path:'node_modules/three/build/'+u.split('/').pop(),contentType:'text/javascript'});if(u.startsWith('http://x/'))return r.fulfill({path:'index.html',contentType:'text/html'});r.abort()});
 await p.addInitScript(()=>{window.SWTEST=1});await p.goto('http://x/');const t0=Date.now();
 try{await p.waitForFunction(()=>window.SW||/Could not/.test(document.getElementById('go').textContent),null,{timeout:120000})}catch(e){}
 console.log('boot ms',Date.now()-t0,await p.textContent('#go'));
 for(const [n,f] of shots){const r=await p.evaluate(f);await p.evaluate(()=>{SW.renderFrame();SW.drawHud(1)});const s=await p.screenshot({path:`${OUT}/${n}.png`,timeout:120000});if(r!==undefined)console.log(n,JSON.stringify(r))}
 await b.close()};
