// Pictures of the rig Morrow and of the rollers. Arguments: names of pictures, or none for all
const b="SW.setKind('f35');SW.setMap('sea');SW.go();const R=SW.RIG;S.p.set(R.x-1500,1500,R.z);S.v.set(0,0,0);run(.3);const at=(a,y,c)=>new V(R.x+a,y,R.z+c);";
const L=[
['r_doc',b+"document.querySelectorAll('body > *:not(#gl)').forEach(e=>e.style.visibility='hidden');eye(at(-820,640,820),at(-20,690,0),50)"],
['r_flare',b+"SW.setHour(19.6);run(.1);eye(at(-760,860,560),at(-400,880,300),60)"],
['r_night',b+"SW.setHour(21);run(.1);eye(at(-520,860,-520),at(20,760,0),50)"],
['r_people',b+"eye(at(130,724.2,-196),at(200,732,-150),62)"],
['r_far',b+"eye(at(-2600,520,1500),at(0,620,0),42);return SW.info()"],
['r_near',b+"eye(at(-620,800,560),at(0,760,0),58)"],
['r_low',b+"eye(at(-520,60,430),at(40,560,0),72)"],
['r_deck',b+"eye(at(-170,726,-36),at(60,760,-20),66)"],
['r_side',b+"eye(at(120,700,330),at(60,715,180),60)"],
['r_quart',b+"eye(at(160,745,-230),at(250,765,-90),62)"],
['r_top',b+"eye(at(-60,1330,420),at(0,740,0),50)"],
['r_sea',b+"{const x=R.x-1500,z=R.z+900;eye(new V(x,SW.seaAt(x,z)+9,z),at(-500,60,-200),62)}"],
['r_waves',b+"eye(at(-2600,240,-1200),at(-4600,20,-2400),60)"],
['r_big',b+"SW.BIG.x0+=SW.bigU(R.x,R.z)-150;run(.05);eye(at(-1500,900,1500),at(100,460,0),50)"],
['r_start',"SW.setKind('sirocco');SW.setMap('sea');SW.go();SW.parkCold();run(2);SW.drawHud(1);return st()"],
];
const p=process.argv.slice(2);require('./util.cjs')(L.filter(([n])=>!p.length||p.includes(n)));
