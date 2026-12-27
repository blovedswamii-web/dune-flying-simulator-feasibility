// Runs the flight checks four at a time and stops with an error if one fails to run or the game reports an error.
const {spawn}=require('child_process'),path=require('path');
const L=process.argv.slice(2).length?process.argv.slice(2):['c1','q1','q2','s3','h_sirocco','h_f35','w_f35','w_sirocco','e2','e4','e5','e6','e7','e8','e9','e11','o1','o2','o3','d_work','d_land','d_rig','d_more'];let bad=0;
const one=f=>new Promise(ok=>{let o='';const p=spawn(process.execPath,[path.join(__dirname,f+'.cjs')]);const t=setTimeout(()=>p.kill(),180000);for(const s of[p.stdout,p.stderr])s.on('data',d=>o+=d);
  p.on('close',c=>{clearTimeout(t);const e=c!==0||/PAGEERR|^error |Could not start/m.test(o);bad+=e;console.log(`${e?'FAIL':'ok  '} ${f}\n${o.split('\n').map(l=>'     '+l.slice(0,300)).join('\n')}`);ok()})});
(async()=>{const q=[...L];await Promise.all([0,1,2,3].map(async()=>{while(q.length)await one(q.shift())}));process.exit(bad?1:0)})();
