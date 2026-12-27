// The real page: click the start button, then use real keys and the mouse
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const DIST=process.env.DIST||path.join(__dirname,'../dist'),OUT=process.env.OUT||__dirname+'/out',TYPE={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,500)));
await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://x/')){const f=path.join(DIST,new URL(u).pathname.replace(/\/$/,'/index.html'));if(fs.existsSync(f))return r.fulfill({path:f,contentType:TYPE[path.extname(f)]||'application/octet-stream'})}r.abort()});
await p.goto('http://x/');await p.waitForFunction(()=>window.SW,null,{timeout:60000});await p.waitForTimeout(500);await p.screenshot({path:OUT+'/k_menu.png'});
const S=()=>p.evaluate(()=>({mode:SW.O.mode,sys:SW.O.sys,l:SW.S.landed,agl:+SW.S.agl.toFixed(1),kmh:Math.round(SW.S.v.length()*3.6),hover:SW.O.hover,gear:SW.O.gearT,mx:+SW.I.mx.toFixed(2),my:+SW.I.my.toFixed(2),col:SW.S.col,boost:+SW.I.boost.toFixed(1),gl:!!SW.S.glide}));
// skip time forward without drawing: this test computer draws slowly
const skip=t=>p.evaluate(t=>{for(let i=0;i<t*60;i++)SW.advance(1/60)},t);
await p.selectOption('#qual','1');await p.click('#go');await skip(.5);console.log('start',JSON.stringify(await S()));
await p.keyboard.down('Space');await skip(.3);await p.keyboard.up('Space');await skip(8);console.log('ready',JSON.stringify(await S()));
await p.keyboard.down('Space');await skip(6);await p.keyboard.up('Space');console.log('up',JSON.stringify(await S()));
await p.keyboard.down('Control');await p.keyboard.down('w');await skip(1);console.log('ctrl+w',JSON.stringify(await S()));await p.keyboard.up('w');await p.keyboard.up('Control');
await p.keyboard.press('g');await p.keyboard.press('h');await skip(.5);console.log('g,h',JSON.stringify(await S()));
await p.keyboard.down('w');await p.keyboard.down('Shift');await skip(7);console.log('shift+w',JSON.stringify(await S()));await p.keyboard.up('Shift');await p.keyboard.up('w');
await p.mouse.move(700,300);await skip(1);console.log('mouse, not taken',JSON.stringify(await S()));await p.mouse.move(450,280);await p.mouse.move(610,180);await skip(1);console.log('mouse',JSON.stringify(await S()));await p.mouse.move(450,280);await skip(1);
await p.keyboard.press('f');await skip(2);console.log('f',JSON.stringify(await S()));await p.keyboard.press('u');await skip(.2);await p.waitForTimeout(700);await p.screenshot({path:OUT+'/k_tune.png'});await b.close()})();
