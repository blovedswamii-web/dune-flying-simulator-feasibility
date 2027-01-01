/* Rotors: solid blades while they turn slowly; at speed a disc shows what an open shutter sees of them */
import * as THREE from 'three';
import { PI, V3, clamp, cos, lerp, sin } from '../../core/util.js';
import { U } from '../../core/renderer.js';
import { MT, Kit } from '../sirocco/kit.js';

/* o: R, c (chord), N, root (start of the blade), tip: sweep of the end, angs: places of the blades, flat: colour */
export function makeRotor(o) {
  const g = new THREE.Group(),
    spin = new THREE.Group(),
    wings = [],
    ang = o.angs || [...Array(o.N)].map((_, i) => (i * 2 * PI) / o.N),
    mat = new THREE.MeshStandardMaterial({
      color: o.color || 0x1d1f20,
      roughness: 0.55,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
  g.add(spin);
  const p = [],
    col = [],
    ix = [],
    nr = 26,
    M = 12;
  for (let i = 0; i <= nr; i++) {
    const u = i / nr,
      r = lerp(o.root, o.R, u),
      e = clamp((u - (1 - o.tip[0])) / o.tip[0]),
      c = o.c * (1 - 0.42 * e * e * (o.tip[1] ? 1 : 0)),
      tw = lerp(0.14, -0.1, u) * (o.twist ?? 1),
      z0 = o.tip[1] * e * e,
      y0 = -(o.tip[2] || 0) * e * e;
    for (let k = 0; k <= M; k++) {
      const a = (k / M) * 2 * PI,
        x = (1 - cos(a)) / 2,
        h = 0.055 * c * 2.6 * (Math.sqrt(x) * 0.45 - x * 0.45) * (sin(a) < 0 ? -1 : 1) * 2,
        q = (x - 0.25) * c;
      // the blade lies along +x and moves toward -z
      p.push(r, y0 + h * cos(tw) - q * sin(tw), z0 + q * cos(tw) + h * sin(tw));
      const k2 = e > 0.9 && o.mark ? 3.2 : 1;
      col.push(k2, k2 * (o.mark ? 0.86 : 1), k2 > 1 ? 0.5 : 1);
    }
  }
  for (let i = 0; i < nr; i++)
    for (let k = 0; k < M; k++) {
      const a = i * (M + 1) + k,
        b = a + M + 1;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bg.setIndex(ix);
  bg.computeVertexNormals();
  mat.vertexColors = true;
  for (const a of ang) {
    const arm = new THREE.Group(),
      flap = new THREE.Group(),
      pitch = new THREE.Group(),
      b = new THREE.Mesh(bg, mat);
    arm.rotation.y = a;
    flap.position.x = o.hinge;
    pitch.position.x = -o.hinge;
    b.castShadow = b.receiveShadow = true;
    pitch.add(b);
    flap.add(pitch);
    arm.add(flap);
    spin.add(arm);
    wings.push({ a, arm, flap, pitch, b });
  }
  // what the open shutter sees: each blade smeared over a small angle
  const rs = new THREE.RingGeometry(o.root, o.R * 1.01, 96, 14);
  rs.rotateX(-PI / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      az: { value: 0 },
      sw: { value: 0.2 },
      an: { value: [...ang, 0, 0, 0, 0].slice(0, 4) },
      tilt: { value: new THREE.Vector3() },
      dim: { value: new THREE.Vector4(o.R, o.c, o.tip[0], o.tip[1]) },
      mk: { value: o.mark ? 1 : 0 },
      c0: { value: new THREE.Color(o.color || 0x1d1f20) },
      uSunE: U.uSunE,
      uGround: U.uGround,
    },
    vertexShader: `uniform vec3 tilt;uniform vec4 dim;varying vec2 q;void main(){q=position.xz;vec3 p=position;float r=length(q);p.y+=r*tilt.z*(.6+.4*r/dim.x)+q.y*tilt.x-q.x*tilt.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;uniform float az,sw,mk;uniform float an[4];uniform vec4 dim;uniform vec3 c0,uSunE,uGround;varying vec2 q;
void main(){float r=length(q);if(r>dim.x)discard;float a=atan(-q.y,q.x),e=clamp((r/dim.x-1.+dim.z)/dim.z,0.,1.),c=dim.y*(1.-.42*e*e*step(.001,dim.w)),hw=c*.5/r,off=(c*.25+dim.w*e*e)/r,k=0.;
 for(int i=0;i<4;i++){float d=mod(az+an[i]-off-a+3.14159265,6.2831853)-3.14159265;
  // part of the open time in which the blade covers this point
  k=max(k,(min(d+hw,sw)-max(d-hw,0.))/max(sw,2.*hw)*1.);}
 k=clamp(k,0.,1.);k=pow(k,.8);float hub=smoothstep(.0,.12,(r-${o.root.toFixed(2)})/dim.x);
 vec3 col=c0*(uSunE*.16+uGround*.5);if(mk>.5&&e>.9)col=vec3(.5,.36,.08)*(uSunE*.2+uGround*.4);
 float al=max(k*.92,.035)*mix(.9,1.,hub);if(al<.01)discard;gl_FragColor=vec4(col,al);}`,
  });
  const disc = new THREE.Mesh(rs, m);
  disc.renderOrder = 12;
  disc.layers.set(1);
  disc.castShadow = false;
  g.add(disc);
  /* az: blade angle, w: rad/s, th: pitch, a, b: tilt to the front and to the right, cone */
  const pose = (az, w, th, a, b, cone) => {
    const sw = w / 110, // the shutter is open for 1/110 s
      fast = sw > 0.03;
    spin.rotation.y = az;
    disc.visible = fast;
    m.uniforms.az.value = az;
    m.uniforms.sw.value = sw;
    m.uniforms.tilt.value.set(a, b, cone);
    for (const q of wings) {
      const t = az + q.a, // place of this blade
        // height of the blade: lower in front when the disc tilts forward
        f = cone + a * -sin(t) - b * cos(t);
      q.flap.rotation.z = f;
      q.pitch.rotation.x = th;
      q.b.layers.set(fast ? 2 : 0); // layer 2: only its shadow is drawn
      q.b.castShadow = !fast;
    }
  };
  return { group: g, spin, pose, wings, disc };
}
/* Main rotor head: hub plate, arms with dampers, pitch rods, swashplate and mast */
export function makeHead(rot, { arm = 1.1, mast = 1, cap = 0 }) {
  const k = new Kit();
  k.add(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 20), MT.ti, 0, 0, 0);
  k.add(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 16), MT.steel, 0, 0.13, 0);
  if (cap) k.add(new THREE.CylinderGeometry(cap, cap * 0.94, 0.09, 24), MT.dark, 0, 0.24, 0);
  for (const { a } of rot.wings) {
    const d = V3(cos(a), 0, -sin(a)),
      s = V3(-d.z, 0, d.x);
    const P = (r, o, y) => d.clone().multiplyScalar(r).addScaledVector(s, o).setY(y);
    k.bar(P(0.2, 0, 0), P(0.55, 0, 0), V3(0, 1, 0), 0.24, 0.15, MT.ti);
    k.rod(P(0.42, 0, 0), P(arm, 0, 0), 0.085, MT.dark, 0.07);
    k.bar(P(arm - 0.3, 0, 0), P(arm + 0.1, 0, 0), V3(0, 1, 0), 0.17, 0.07, MT.steel);
    k.rod(P(0.3, 0.2, 0.03), P(arm - 0.25, 0.14, 0.03), 0.04, MT.brz, 0.03); // damper
    k.rod(P(0.34, -0.22, -0.5), P(0.5, -0.2, -0.03), 0.018, MT.steel); // pitch rod
    k.box(0.1, 0.05, 0.16, MT.steel, ...P(0.5, -0.14, -0.02).toArray(), 0, a, 0);
    for (const y of [-0.08, 0.08])
      k.rod(P(0.36, 0.06, y), P(0.36, 0.06, y * 1.35), 0.024, MT.steel, 0.024, 6);
  }
  k.add(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 24), MT.steel, 0, -0.46, 0);
  k.build(rot.spin);
  const f = new Kit();
  f.add(new THREE.CylinderGeometry(0.11, 0.15, mast, 16), MT.steel, 0, -mast / 2, 0);
  f.add(new THREE.CylinderGeometry(0.35, 0.3, 0.07, 24), MT.dark, 0, -0.54, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    f.rod(V3(cos(a) * 0.3, -0.56, sin(a) * 0.3), V3(cos(a) * 0.34, -mast, sin(a) * 0.34), 0.03, MT.ti);
  }
  f.build(rot.group);
}
