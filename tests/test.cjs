// Opens the built game (npm run build) in a simulated browser, runs each step and saves a picture.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const DIST=process.env.DIST||path.join(__dirname,'../dist'),TYPE={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const OUT=process.env.OUT||__dirname+'/out';
module.exports=async(shots,size={width:1280,height:720})=>{fs.mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:size});p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|ERR_/.test(m.text())&&console.log(m.type(),m.text().slice(0,900)));p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,600)));
 await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://x/')){const f=path.join(DIST,new URL(u).pathname.replace(/\/$/,'/index.html'));if(fs.existsSync(f))return r.fulfill({path:f,contentType:TYPE[path.extname(f)]||'application/octet-stream'})}r.abort()});
 await p.addInitScript(()=>{window.SWTEST=1});await p.goto('http://x/');const t0=Date.now();
 try{await p.waitForFunction(()=>window.SW||/Could not/.test(document.getElementById('go').textContent),null,{timeout:120000})}catch(e){}
 console.log('boot ms',Date.now()-t0,await p.textContent('#go'));
 for(const [n,f] of shots){const r=await p.evaluate(f);await p.evaluate(()=>{SW.renderFrame();SW.drawHud(1)});const s=await p.screenshot({path:`${OUT}/${n}.png`,timeout:120000});if(r!==undefined)console.log(n,JSON.stringify(r))}
 await b.close()};
