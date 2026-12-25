// Close looks at the jets, the sand and the sea
const L=[['f22',"SW.setKind('f22')"],['f35',"SW.setKind('f35')"]],o=[];
for(const [k,s] of L)o.push([k+'_a',s+";SW.go();SW.setTime(2);S.p.y+=500;run(2);near([-7,3,-10],40)"],[k+'_b',"near([6,2.5,13],42)"],[k+'_c',"near([-4,-4,-6],55)"]);
for(const [n,h,a] of [['near',12,.5],['mid',150,.9],['high',900,1.2]])o.push(['sand_'+n,`const c=SW.station,x=c.x+700,z=c.z+300,g=SW.hAt(x,z)+${h};eye(new V(x,g,z),new V(x+100*Math.cos(${a}),g-100*Math.sin(${a}),z+20),55)`]);
for(const [n,h,a] of [['near',6,.6],['mid',120,.9],['high',900,1.1]])o.push(['sea_'+n,(n=='near'?"SW.setMap('sea');run(1);":'')+`const c=SW.strip(),x=c.x-3000,z=c.z+2500;eye(new V(x,${h},z),new V(x+100*Math.cos(${a}),${h}-100*Math.sin(${a}),z+20),55)`]);
require('./util.cjs')(o);
