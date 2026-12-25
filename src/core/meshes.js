/* Helpers for merged and instanced scenery */
import * as THREE from 'three';
import { CELL, P } from '../world/terrain.js';
import { COMMON, U, scene } from './renderer.js';

export const objMat = (rk, ct = 0, hull = 0) =>
  new THREE.ShaderMaterial({
    uniforms: U,
    vertexColors: true,
    defines: { ROCKY: rk, CITY: ct, HULL: hull },
    side: rk ? THREE.FrontSide : THREE.DoubleSide,
    vertexShader: `uniform vec3 uCam;varying vec3 vW,vN,vC;void main(){mat4 m=instanceMatrix;m[3].xz+=${P}.*floor((uCam.xz-m[3].xz)/${P}.+.5);vec4 w=m*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(m)*normal);vC=color;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      COMMON +
      `uniform sampler2D uMask;uniform mat4 uMaskM;uniform float uMaskL;varying vec3 vW,vN,vC;void main(){vec3 n=normalize(vN),V=normalize(uCam-vW);if(!gl_FrontFacing)n=-n;vec3 a=min(vC,vec3(1.)),e=max(vC-1.,0.);
 if(ROCKY==1){float b;a=rockA(vW,n,b);n=bump(n,vW,b,1.6);a=mix(a,vec3(.6,.36,.21),smoothstep(.65,.9,n.y));}else a*=.8+.35*nz(vW.xz+vW.y,16.).r;
 float occ=1.;if(HULL==1){ // weathered stone: courses, joints, long stains
  float u=abs(n.x)>abs(n.z)?vW.z:vW.x,wl=1.-smoothstep(.4,.8,abs(n.y)),row=floor(vW.y/17.),D=length(uCam-vW),fd=1.-smoothstep(500.,2600.,D);
  float j=smoothstep(.05,.0,abs(fract(vW.y/17.)-.5)*2.-.95)*0.+smoothstep(.93,.985,abs(fract(vW.y/17.)-.5)*2.)+smoothstep(.975,.995,abs(fract((u+row*23.)/61.)-.5)*2.);
  float st=nz(vec2(u*1.1,vW.y*.09),71.).r,bl=nz(vec2(u,vW.y+vW.x*.3),233.).g,fine=nz(vec2(u,vW.y),19.).b;
  a*=mix(1.,(1.-.55*min(j,1.)*fd)*(.55+.9*st),wl)*(.62+.75*bl)*(.86+.28*fine);occ=.75;}
 if(CITY==1){float up=vW.y-texture2D(uN,(vW.xz/${CELL}.+.5)/TN).w,wl=1.-smoothstep(.4,.8,abs(n.y)),u=abs(n.x)>abs(n.z)?vW.z:vW.x,d=length(uCam-vW);
  float ln=smoothstep(.09,.0,abs(fract(up/3.4)-.5)-.0)*(1.-smoothstep(250.,900.,d)),bd=nz(vec2(u*3.,up*.12),9.).r,st=nz(vec2(u*1.3,up*.07),23.).r,bl=nz(vec2(u,up),61.).r;
  a*=mix(1.,(1.-.26*ln)*(.84+.32*bd)*(.72+.56*st),wl);a*=(.78+.44*bl)*mix(1.,.8,wl);{float dr=nz(vW.xz,37.).r*.6+nz(vW.xz,7.).r*.4;a*=mix(1.,.55+.8*dr,1.-wl);}a=mix(a,vec3(.47,.285,.175),.55*(1.-smoothstep(0.,16.,up+bl*8.))+.4*(1.-wl)*step(0.,n.y)*smoothstep(.35,.7,bl)*step(3.,up)-.45*(1.-wl)*(1.-step(3.,up)));occ=mix(.42,1.,smoothstep(0.,46.,up));}
 vec2 sp=(vW.xz+(ROCKY==1?vec2(0.):normalize(n.xz+1e-5)*15.*smoothstep(.1,.5,length(n.xz))))/${CELL}.+.5;float g=texture2D(uD,sp/TN).r*51.;float lh=texture2D(uN,sp/TN).w;float lit=ROCKY==1?1.:1.-smoothstep(0.,4.,g-max(vW.y-lh,0.));lit*=stormSh(vW);{vec4 mc=uMaskM*vec4(vW,1.);vec2 mu=mc.xy*.5+.5;if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.)))&&n.y>.5)lit*=1.-textureLod(uMask,mu,uMaskL).r*.95;}
 vec3 c=a*(uSunE*lit*max(dot(n,uSun),0.)+amb(n)*3.14*occ)/3.14;c+=skyL(reflect(-V,n),3.)*.04*(1.-float(ROCKY))*(1.-.8*float(CITY));c+=e*(.6+.4*sin(uTime*3.));gl_FragColor=vec4(fogIt(c,vW),1.);}`,
  });
export const paint = (g, r, gr, b) => {
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([r, gr, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
export function merge(L) {
  L = L.map((g) => {
    g = g.index ? g.toNonIndexed() : g;
    return g.attributes.color ? g : paint(g, 1, 1, 1);
  });
  const n = L.reduce((s, g) => s + g.attributes.position.count, 0) * 3,
    out = new THREE.BufferGeometry();
  // copy with set(): a spread fails on very large shapes
  for (const k of ['position', 'normal', 'color']) {
    const a = new Float32Array(n);
    let i = 0;
    for (const g of L) {
      a.set(g.attributes[k].array, i);
      i += g.attributes[k].array.length;
    }
    out.setAttribute(k, new THREE.BufferAttribute(a, 3));
  }
  return out;
}
export const inst = (g, m, L) => {
  const I = new THREE.InstancedMesh(g, m, L.length),
    o = new THREE.Object3D();
  L.forEach((a, i) => {
    o.position.set(a.x, a.y, a.z);
    o.rotation.set(a.rx || 0, a.a || 0, a.rz || 0);
    o.scale.set(a.s || 1, (a.s || 1) * (a.sy || 1), a.s || 1);
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
  });
  I.frustumCulled = false;
  scene.add(I);
  return I;
};
