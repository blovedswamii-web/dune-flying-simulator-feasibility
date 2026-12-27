// The desert: steepest sand, dune regions, times of day and pictures
const see="document.getElementById('menu').hidden=true;window._c?.remove();SW.go();const look=(x,z,h,yaw,pitch,f=62)=>{x=((x%16384)+16384)%16384;z=((z%16384)+16384)%16384;const y=Math.max(SW.hAt(x,z),0)+h;eye(new V(x,y,z),new V(x+Math.sin(yaw)*100,y+pitch*100,z-Math.cos(yaw)*100),f);S.p.set(x,y+4000,z);SW.renderFrame()};SW.craft.visible=false;const find=(ok)=>{for(let i=0;i<60000;i++){const x=(i*733.7)%16384,z=(i*1291.3)%16384;if(ok(x,z))return[x,z]}return[0,0]};";
const L=[
['d_stat',"const [H,R]=SW.heights(),N=2048;let mx=0,n=0,s0=0,hi=0;const b=[0,0,0,0,0];for(let k=0;k<N*N;k+=3){const i=k%N,j=(k/N)|0;if(R[k]>.01)continue;const q=(a,c)=>((c+N)%N)*N+((a+N)%N);if([q(i+1,j),q(i-1,j),q(i,j+1),q(i,j-1)].some(z=>R[z]>.01))continue;const s=Math.hypot(H[q(i+1,j)]-H[q(i-1,j)],H[q(i,j+1)]-H[q(i,j-1)])/16,d=Math.atan(s)*57.3;mx=Math.max(mx,d);n++;if(d>28&&d<34.5)s0++;b[Math.min(4,d/10|0)]++;hi=Math.max(hi,H[k])}let g=[0,0,0,0];const o=[];for(let i=0;i<20000;i++){const v=SW.oreAt(i*37.7%16384,i*91.3%16384);o[Math.min(3,v*4|0)]=(o[Math.min(3,v*4|0)]||0)+1}return{steepest:+mx.toFixed(1),rest:+(s0/n).toFixed(3),bands:b.map(v=>+(v/n).toFixed(3)),hi:hi|0,o,st:SW.station,city:[SW.city.x,SW.city.z],f:SW.fields,towns:SW.towns.length,arch:SW.arches.length,masts:SW.masts.length,groves:SW.groves.length,strip:!!SW.strip()}"],
['d_map',"const c=document.createElement('canvas');c.width=c.height=1024;c.style='position:fixed;inset:0;margin:auto;height:720px;z-index:99';const g=c.getContext('2d'),I2=g.createImageData(1024,1024),[H,R]=SW.heights();for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){const k=(j*2)*2048+i*2,s=(H[k]-H[(j*2)*2048+((i*2+2047)&2047)])/8,o=(j*1024+i)*4,l=130+s*170,r=R[k],q=SW.oreAt(i*16,j*16);I2.data.set([l*(1-r*.4)+q*60,l*(.85-r*.45)-q*40,l*(.62-r*.3)-q*60,255],o)}g.putImageData(I2,0,0);document.body.append(c);window._c=c"],
['d_high',"window._c?.remove();"+see+"const s=SW.station;look(s.x-1500,s.z,900,1.2,-.35)"],
['d_cres',see+"const [H]=SW.heights();const p=find((x,z)=>{const h=SW.hAt(x,z);const w=[[-200,0],[0,200],[0,-200]].map(q=>SW.hAt(x+q[0],z+q[1]));return h>50&&h<110&&w.every(v=>h-v>17&&h-v<45&&v>20)&&Math.abs(w[0]-w[1])<4&&Math.abs(w[1]-w[2])<4});look(p[0]+330,p[1]+260,130,-.9,-.38);return p"],
['d_low',see+"const s=SW.station;look(s.x+700,s.z-500,5,.6,-.06)"],
['d_ore',see+"const f=SW.fields[0];look(f.x-420,f.z+300,60,.9,-.2)"],
['d_pan',see+"const p=find((x,z)=>{const h=SW.hAt(x,z);return h>25&&[80,160,240].every(d=>Math.abs(SW.hAt(x+d,z)-h)<3&&Math.abs(SW.hAt(x,z-d)-h)<4)});look(p[0],p[1],3,.8,-.12);return p"],
['d_mid',see+"SW.setTime(3);const s=SW.station;look(s.x-1500,s.z,260,1.2,-.12)"],
['d_twi',see+"SW.setTime(4);const s=SW.station;look(s.x-1500,s.z,260,-1.6,-.02);return SW.hour"],
['d_night',see+"SW.setTime(5);const s=SW.station;look(s.x-1500,s.z,260,.6,-.05);return SW.hour"],
];
module.exports=L;
if(require.main===module)require('./util.cjs')(process.argv[2]?L.filter((_,i)=>i%2==process.argv[2]):L);
