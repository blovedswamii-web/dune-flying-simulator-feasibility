/* Material and shape helpers for the dredge and its lift frame */
import * as THREE from 'three';
import { V3 } from '../../core/util.js';
import { COMMON, U, scene } from '../../core/renderer.js';

/* What a part is made of. The shader wears each kind in its own way */
export const M = {
  paint: 0,
  steel: 1,
  rust: 2,
  grease: 3,
  heat: 4,
  glass: 5,
  lamp: 6,
  belt: 7,
  ore: 8,
  beacon: 9,
};
export const COL = {
  hull: [0.15, 0.2, 0.185], // grey-green armour paint
  hull2: [0.22, 0.25, 0.225],
  dark: [0.075, 0.078, 0.082],
  steel: [0.24, 0.235, 0.225],
  band: [0.5, 0.36, 0.13],
  rust: [0.2, 0.1, 0.06],
  bone: [0.5, 0.48, 0.42],
  navy: [0.07, 0.1, 0.16],
};
/* A child scene: it can be drawn alone from the sun, which gives real shadows on the machine and on the sand */
export const yard = new THREE.Scene();
scene.add(yard);
export const mat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexColors: true,
  side: THREE.DoubleSide,
  vertexShader: `attribute float aM;attribute vec4 aI;varying vec3 vW,vN,vC,vL,vK;varying vec4 vI;varying float vM;
void main(){vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(instanceMatrix)*normal;vC=color;vL=position;vK=normal;vI=aI;vM=aM;gl_Position=projectionMatrix*viewMatrix*w;}`,
  // aI: belt travel in metres, power 0-1, warning 0-1, exhaust heat 0-1
  fragmentShader:
    COMMON +
    `varying vec3 vW,vN,vC,vL,vK;varying vec4 vI;varying float vM;
void main(){vec3 n=normalize(vN),k=normalize(vK),V=uCam-vW;float D=length(V);V/=D;if(!gl_FrontFacing){n=-n;k=-k;}
 int m=int(vM+.5);vec3 a=vC;vec3 b=abs(k);vec2 q=b.y>max(b.x,b.z)?vL.xz:b.x>b.z?vL.zy:vL.xy;
 float n1=nz(q,41.).r,n2=nz(q,9.).g,n3=nz(q,1.9).r,fd=1.-smoothstep(150.,900.,D),up=smoothstep(.35,.9,n.y),ro=.6,me=0.;vec3 e=vec3(0.);
 if(m==0){ // paint: seams, streaks below edges, sand-blasted front and lower edges, dust on flat tops
  vec2 g=abs(fract(q/vec2(4.2,3.1))-.5);float seam=smoothstep(.485,.497,max(g.x,g.y))*fd;a*=(1.-.5*seam)*(.82+.36*n1);
  float st=nz(vec2(q.x*2.2,q.y*.12),13.).r;a*=1.-.35*smoothstep(.5,.75,st)*(1.-b.y);
  float front=smoothstep(.3,.95,-k.z)+.8*smoothstep(13.,2.,vL.y)*(1.-b.y);float bl=smoothstep(.62,.40,n2*.55+n3*.45+.27-front*.2);
  a=mix(a,vec3(.15,.143,.133),bl*.7);me=bl*.7;ro=mix(.7,.42,bl);a=mix(a,vec3(.19,.085,.045),smoothstep(.60,.78,n3*.5+st*.5)*(1.-bl)*.55);
 }else if(m==1){me=.8;ro=.36+.3*n2;a*=.42+.4*n2;a=mix(a,vec3(.17,.09,.055),smoothstep(.55,.72,n1)*.5);}
 else if(m==2){a*=.55+.9*n2;a=mix(a,vec3(.33,.16,.08),smoothstep(.5,.7,n3)*.5);ro=.9;}
 else if(m==3){a=mix(vec3(.018,.015,.013),vec3(.09,.075,.06),smoothstep(.45,.75,n2));ro=.3;me=.35;}
 else if(m==4){a=mix(a,vec3(.16,.075,.05),.5+.4*n1);a=mix(a,vec3(.02),smoothstep(.3,.8,n2)*.7);me=.5;ro=.5;e=vec3(1.4,.22,.03)*vI.w*vI.w*smoothstep(.55,.2,n2)*.35;}
 else if(m==5){a=vec3(.02,.025,.03);ro=.08;e=vec3(1.5,1.0,.55)*vI.y*(.5+.5*step(.4,fract(sin(dot(floor(q*.4),vec2(12.9,78.2)))*437.)));}
 else if(m==6){a=vec3(.3);e=vec3(3.4,2.3,1.2)*vI.y;}
 else if(m==7){float x=vL.z+vI.x;float ed=smoothstep(.42,.5,abs(fract(x/1.6)-.5));a=vec3(.05,.047,.045)*(1.-.5*ed);float sa=vI.y*smoothstep(.35,.55,nz(vec2(vL.x,x),5.).r+.15);a=mix(a,vec3(.42,.27,.16)*(.7+.6*nz(vec2(vL.x,x),1.3).g),sa);ro=.85;}
 else if(m==8){a=mix(vec3(.30,.11,.045),vec3(.15,.07,.05),n3);a*=.6+.8*n2;ro=.45;float s=step(.93,textureLod(uNoise,q*1.1+floor(V.xz*9.)*.13,0.).a);e=uSunE*s*.05*fd;}
 else if(m==9){a=vec3(.12,.04,.02);e=vec3(9.,3.,.5)*max(vI.z*step(.5,fract(uTime*1.3)),vI.y*.16);}
 float du=up*(m==3||m==5||m==8||m==7?.15:.75)*smoothstep(.25,.6,n1*.6+n2*.5);a=mix(a,vec3(.43,.30,.19),du);ro=mix(ro,.95,du);me*=1.-du;
 vec2 sp=(vW.xz/16.+.5)/TN;float up2=vW.y-texture2D(uN,sp).w,lit=(1.-smoothstep(0.,6.,shD(sp)-max(up2,0.)))*stormSh(vW)*dzSh(vW+n*.35,.0011);
 float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),.05);vec3 h=normalize(V+uSun);float r2=ro*ro;r2*=r2;float nh=max(dot(n,h),0.),d=nh*nh*(r2-1.)+1.,sp2=r2/(3.14*d*d)*.25/max(nl+nv*.5,.25);
 vec3 f0=mix(vec3(.04),a*1.5,me),F=f0+(1.-f0)*pow(1.-max(dot(h,V),0.),5.);
 // light from the sand below reaches the underside; the space under the hull stays dark
 float occ=mix(.32,1.,smoothstep(-.6,.7,n.y))*mix(.55,1.,smoothstep(0.,14.,up2));
 vec3 c=a*(1.-me)*(uSunE*lit*nl/3.14+amb(n)*occ)+uSunE*lit*nl*min(sp2,8.)*F+skyL(reflect(-V,n),2.+ro*4.)*(f0+(1.-f0)*.6*pow(1.-nv,5.)*(1.-ro))*occ*(m==5?1.6:1.);
 gl_FragColor=vec4(fogIt(c+e,vW),1.);}`,
});
/* Collects painted parts and joins them into one mesh */
export class Kit {
  constructor() {
    this.L = [];
  }
  add(g, col, m = M.paint) {
    this.L.push([g.index ? g.toNonIndexed() : g, col, m]);
    return this;
  }
  /* Box with cut edges */
  box(w, h, d, x, y, z, col = COL.hull, m = M.paint, cut = Math.min(w, h, d) * 0.12, r = [0, 0, 0]) {
    const s = new THREE.Shape(),
      a = w / 2,
      b = h / 2,
      c = Math.min(cut, a * 0.9, b * 0.9);
    s.moveTo(-a + c, -b);
    for (const p of [
      [a - c, -b],
      [a, -b + c],
      [a, b - c],
      [a - c, b],
      [-a + c, b],
      [-a, b - c],
      [-a, -b + c],
    ])
      s.lineTo(...p);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    g.rotateX(r[0]);
    g.rotateY(r[1]);
    g.rotateZ(r[2]);
    g.translate(x, y, z);
    return this.add(g, col, m);
  }
  /* Plate drawn from the side (z, y) and given a width */
  side(pts, x, w, col = COL.hull, m = M.paint) {
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))),
      g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    g.rotateY(Math.PI / 2);
    g.translate(x, 0, 0);
    return this.add(g, col, m);
  }
  bar(a, b, r0, r1 = r0, col = COL.steel, m = M.paint, n = 8) {
    const d = b.clone().sub(a),
      g = new THREE.CylinderGeometry(r1, r0, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return this.add(g, col, m);
  }
  cyl(r1, r2, h, x, y, z, col = COL.steel, m = M.paint, ax = 'y', n = 16, open = false) {
    const g = new THREE.CylinderGeometry(r1, r2, h, n, 1, open);
    if (ax == 'x') g.rotateZ(Math.PI / 2);
    if (ax == 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z);
    return this.add(g, col, m);
  }
  /* Handrail along a line of points, 1.1 m high: the size of a person */
  rail(P) {
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [V3(...P[i]), V3(...P[i + 1])],
        n = Math.max(1, Math.round(a.distanceTo(b) / 2.4));
      for (const h of [0.55, 1.1])
        this.bar(a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.035, 0.035, COL.band, M.paint, 3);
      for (let k = 0; k <= n; k++) {
        const p = a.clone().lerp(b, k / n);
        this.bar(p, p.clone().setY(p.y + 1.1), 0.04, 0.04, COL.band, M.paint, 3);
      }
    }
    return this;
  }
  ladder(x, y0, y1, z, side = 0) {
    const o = side ? V3(0, 0, 0.28) : V3(0.28, 0, 0);
    for (const s of [-1, 1]) {
      const p = V3(x, y0, z).addScaledVector(o, s);
      this.bar(p, p.clone().setY(y1 + 1), 0.04, 0.04, COL.band, M.paint, 3);
    }
    for (let y = y0; y < y1; y += 0.6)
      this.bar(V3(x, y, z).sub(o), V3(x, y, z).add(o), 0.03, 0.03, COL.band, M.paint, 3);
    return this;
  }
  build() {
    const n = this.L.reduce((s, [g]) => s + g.attributes.position.count, 0),
      A = {
        position: new Float32Array(n * 3),
        normal: new Float32Array(n * 3),
        color: new Float32Array(n * 3),
      },
      t = new Float32Array(n);
    let i = 0;
    for (const [g, c, m] of this.L) {
      const k = g.attributes.position.count;
      A.position.set(g.attributes.position.array, i * 3);
      A.normal.set(g.attributes.normal.array, i * 3);
      for (let j = i; j < i + k; j++) A.color.set(c, j * 3);
      t.fill(m, i, i + k);
      i += k;
    }
    const o = new THREE.BufferGeometry();
    for (const k in A) o.setAttribute(k, new THREE.BufferAttribute(A[k], 3));
    o.setAttribute('aM', new THREE.BufferAttribute(t, 1));
    this.L = [];
    return o;
  }
}
export function many(geo, n, m = mat, to = yard) {
  const o = new THREE.InstancedMesh(geo, m, n);
  o.inf = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  geo.setAttribute('aI', o.inf);
  o.frustumCulled = false;
  o.setInfo = (i, a, b, c, d) => o.inf.setXYZW(i, a, b, c, d);
  o.flush = () => (o.instanceMatrix.needsUpdate = o.inf.needsUpdate = true);
  to.add(o);
  return o;
}
