// The real page: start option, panel, sliders, observation camera, reload with the saved herd
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const DIST=process.env.DIST||path.join(__dirname,'../dist'),OUT=process.env.OUT||__dirname+'/out',TYPE={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:640,height:480}});p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,500)));p.on('console',m=>m.type()=='error'&&!/ERR_FAILED/.test(m.text())&&console.log('PAGEERR console',m.text().slice(0,300)));
await p.setDefaultTimeout(120000);await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://x/')){const f=path.join(DIST,new URL(u).pathname.replace(/\/$/,'/index.html'));if(fs.existsSync(f))return r.fulfill({path:f,contentType:TYPE[path.extname(f)]||'application/octet-stream'})}r.abort()});
await p.goto('http://x/');await p.waitForFunction(()=>window.SW,null,{timeout:60000});await p.waitForTimeout(500);
const E=(n,f)=>p.evaluate(f).then(v=>console.log(n,JSON.stringify(v)));
await p.selectOption('#qual','1');const sel=await p.evaluate(()=>[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.value=='harrow')).id);await p.selectOption('#'+sel,'harrow');await p.click('#go',{timeout:90000});
await E('start',()=>({herd:SW.harrow.herd.length,from:Math.round(Math.hypot(SW.harrow.herd[0].x-SW.dredges[0].x,SW.harrow.herd[0].z-SW.dredges[0].z)),st:SW.dredges[0].st}));
await p.keyboard.press('i');await p.waitForTimeout(400);await p.click('#study [data-k=start]');await p.click('#study [data-k=adult]');await p.click('#study [data-c=marks]');await p.click('#study [data-c=xray]');
await p.$eval('#study [data-s=dust]',e=>{e.value=1.5;e.dispatchEvent(new Event('input',{bubbles:true}))});
await p.keyboard.press('r');await p.waitForTimeout(3000);await E('panel',()=>({n:SW.harrow.herd.length,dust:SW.harrow.CFG.dust,watch:SW.harrow.watch.on,text:document.querySelector('#study pre').textContent}));
await p.keyboard.press('p');await p.waitForTimeout(300);
await E('paused',async()=>{const h=SW.harrow.herd[0],x=h.x;await new Promise(r=>setTimeout(r,1500));return h.x===x});await p.screenshot({path:OUT+'/hk_panel.png'});await p.keyboard.press('p');await p.waitForTimeout(500);await p.keyboard.press('r');await p.waitForTimeout(500);await E('after R, watch is',()=>SW.harrow.watch.on);await b.close()})();
