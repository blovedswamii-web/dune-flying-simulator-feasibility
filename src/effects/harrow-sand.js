/* Sand thrown by a harrow: heavy clumps, granular spray, fine dust and pieces of a machine.
   Each grain is one record: start, speed, birth. The graphics chip works out where it is now, so a flying grain costs no script time */
import * as THREE from 'three';
import { abs, clamp, cos, exp, hypot, lerp, max, min, sin, sqrt, ss } from '../core/util.js';
import { S, ST, WIND, state } from '../core/state.js';
import { P, hAt, windAt, wrap } from '../world/terrain.js';
import { COMMON, SHIFT, U, cam, scene } from '../core/renderer.js';
import { CFG } from '../world/harrow/config.js';
import { events, liftAt, rnd } from '../world/harrow/shift.js';
import { holes } from '../world/harrow/opening.js';
import { clearSheets, sheetTick } from './harrow-sheets.js';
import { dMat } from './dust.js';
import { movers } from './sand.js';

// kind: count, drag (1/s): heavy grains keep their speed, dust takes the speed of the wind at once
const KIND = { clump: [900, 0.07], spray: [3000, 0.42], dust: [300, 1.15], scrap: [120, 0.03] };
// aW = how far the wind had blown when the grain started. A new wind bends the way from now on, not the way already flown
const MOVE = `attribute vec4 aP,aV,aL;attribute vec2 aW;uniform vec3 uWd;uniform float uCd,uShift;varying vec3 vW;varying float vA,vR;
vec3 fly(float t){float e=(1.-exp(-uCd*t))/uCd,g=aL.z/uCd;vec2 w=(uWd.xz-aW)*clamp(1.-e/max(t,1e-3),0.,1.);return aP.xyz+vec3(aV.x*e+w.x,(aV.y+g)*e-g*t,aV.z*e+w.y);}`;
export const pools = {};
const quad = new THREE.PlaneGeometry(1, 1);
for (const k in KIND) {
  const [n, cd] = KIND[k],
    soft = k == 'dust',
    g = soft ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  if (soft) {
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    g.instanceCount = n;
  }
  const A = (name, fill, c = 4) => {
    const a = soft
      ? new THREE.InstancedBufferAttribute(new Float32Array(n * c).fill(fill), c)
      : new THREE.BufferAttribute(new Float32Array(n * c).fill(fill), c);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  const p = {
    n,
    cd,
    i: 0,
    a: A('aP', 0),
    v: A('aV', 0),
    l: A('aL', -1e4),
    w: A('aW', 0, 2),
    dirty: [n, 0],
    end: new Float32Array(n),
  };
  if (!soft) g.setAttribute('position', p.a); // three.js wants this name
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uWd: { value: new THREE.Vector3() }, uCd: { value: cd }, uPx: dMat.uniforms.uPx },
    transparent: soft || k == 'spray',
    depthWrite: !soft && k != 'spray',
    vertexShader:
      'precision highp float;uniform mat4 viewMatrixX;uniform float uTime,uPx;'.replace(
        'uniform mat4 viewMatrixX;',
        '',
      ) +
      MOVE +
      // aP.w size, aV.w random, aL = birth, life, gravity, strength
      (soft
        ? `varying vec2 q;varying float vS;void main(){float t=uTime-aL.x,u=t/aL.y;q=position.xy;vA=0.;vR=aV.w;if(t<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 w=fly(t);float s=aP.w*(1.+2.6*sqrt(u));w+=vec3(sin(uTime*.5+aV.w*40.),.5*sin(uTime*.37+aV.w*70.),cos(uTime*.43+aV.w*55.))*s*.16; // slow eddies
 vS=s;vA=aL.w*min(1.,t*2.2)*(1.-u)*(1.-u);vec4 m=viewMatrix*vec4(w,1.);vA*=smoothstep(2.,45.,-m.z);float r=aV.w*6.28+t*.12*(aV.w-.5);vec2 c=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy;
 vW=w+(vec4(position.xy,0.,0.)*viewMatrix).xyz*s;m.xy+=c*s*0.+position.xy*s;gl_Position=projectionMatrix*m;}`
        : `uniform highp sampler2D uN;const float TN=2048.;${SHIFT}varying float vG;void main(){float t=uTime-aL.x,u=t/aL.y;vR=aV.w;vA=0.;vW=vec3(0.);if(t<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 vec3 w=fly(t);vW=w;vG=texture2D(uN,(w.xz/16.+.5)/TN).w+dfT(w.xz).x-w.y;vec4 m=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(aP.w*(1.+${k == 'spray' ? '1.6*u' : '0.'})*uPx/max(-m.z,1.),1.2,260.);vA=aL.w*(1.-u*u)${k == 'spray' ? '*smoothstep(15.,70.,-m.z)' : ''};}`),
    fragmentShader:
      COMMON +
      `varying vec3 vW;varying float vA,vR;` +
      (soft
        ? `varying vec2 q;varying float vS;${SHIFT}
void main(){float r=length(q)*2.;if(r>1.||vA<.002)discard;vec2 nq=q*.32+vec2(vR*7.,vR*3.-uTime*.006);float a=texture2D(uNoise,nq).r*.65+texture2D(uNoise,nq*3.1).g*.45;
 a=smoothstep(.98,.1,r)*smoothstep(.22,.78,a);
 // it fades where it meets the ground, so no edge shows
 float gy=texture2D(uN,(vW.xz/16.+.5)/TN).w+dfT(vW.xz).x;a*=smoothstep(-.05,.35,(vW.y-gy)/vS);
 a=1.-exp(-a*vA*1.1);if(a<.003)discard;
 // bright on the side of the sun, dark inside
 vec3 V=normalize(uCam-vW);vec3 rt=normalize(vec3(V.z,0.,-V.x)),up=cross(V,rt);vec3 n=normalize(rt*q.x*2.+up*q.y*2.+V*sqrt(max(1.-r*r,0.)));
 float lt=.38+.62*smoothstep(-.5,.9,dot(n,uSun)),thr=pow(max(dot(-V,uSun),0.),6.)*(1.-smoothstep(.1,.6,a));
 vec3 c=vec3(.58,.42,.28)*(uSunE*stormSh(vW)*(.13+.36*lt+.7*thr)+amb(vec3(0.,1.,0.))*2.3)/3.14;gl_FragColor=vec4(fogIt(c,vW),min(a,.92));}`
        : `varying float vG;void main(){vec2 q=gl_PointCoord-.5;float r=length(q),e=texture2D(uNoise,gl_PointCoord*.22+vR).g;if(r>.5*(.25+.95*texture2D(uNoise,normalize(q+1e-4)*.06+vR*7.).g)||vA<.01)discard;
 vec3 n=normalize(vec3(q.x*1.6,-q.y*1.6,.6)),w=normalize((vec4(n,0.)*viewMatrix).xyz);float nl=max(dot(w,uSun),0.);
 vec3 c=${k == 'scrap' ? 'vec3(.09,.095,.09)' : k == 'clump' ? 'vec3(.40,.25,.145)' : 'vec3(.52,.355,.225)'}*(.6+.8*e)*(uSunE*stormSh(vW)*dzSh(vW,.003)*(.12+.8*nl)*smoothstep(9.,0.,vG)+amb(w)*2.*exp(-max(vG,0.)*.08))/3.14;gl_FragColor=vec4(fogIt(c,vW),${k == 'spray' ? 'min(vA,1.)*smoothstep(.5,.2,r)' : '1.'});}`),
  });
  p.mesh = soft ? new THREE.Mesh(g, m) : new THREE.Points(g, m);
  p.mesh.frustumCulled = false;
  p.mesh.renderOrder = soft ? 12 : k == 'spray' ? 10 : 8;
  p.mesh.visible = false;
  p.m = m;
  scene.add(p.mesh);
  pools[k] = p;
}
const GR = { clump: 9.8, spray: 9.8, dust: 0.75, scrap: 9.8 };
/* Adds one grain. late = seconds until it appears */
function put(k, x, y, z, vx, vy, vz, size, life, power = 1, late = 0) {
  const p = pools[k],
    i = p.i;
  p.i = (i + 1) % p.n;
  p.a.array.set([x, y, z, size], i * 4);
  p.v.array.set([vx, vy, vz, rnd()], i * 4);
  p.l.array.set([U.uTime.value + late, life, GR[k], power], i * 4);
  p.w.array.set([gone.x + wd.x * late, gone.z + wd.z * late], i * 2);
  p.end[i] = U.uTime.value + late + life;
  p.last = max(p.last || 0, p.end[i]);
  p.dirty[0] = min(p.dirty[0], i);
  p.dirty[1] = max(p.dirty[1], i + 1);
}
const wd = { x: 0, z: 0 },
  gone = { x: 0, z: 0 }; // sum of all wind until now, metres
/* Heavy sand flies until it meets the ground again, and raises a little dust there */
function heavy(k, x, y, z, vx, vy, vz, size, puffs) {
  const cd = KIND[k][1],
    g = GR[k] / cd,
    f = (t) => y - g * t + ((vy + g) * (1 - exp(-cd * t))) / cd,
    e = (t) => (1 - exp(-cd * t)) / cd;
  let t = (vy + sqrt(vy * vy + 20 * max(y - hAt(x, z), 1))) / 9.8;
  for (let i = 0; i < 3; i++) {
    const X = x + wd.x * t + (vx - wd.x) * e(t),
      Z = z + wd.z * t + (vz - wd.z) * e(t),
      d = f(t) - hAt(X, Z),
      s = max(3, abs(g - (vy + g) * exp(-cd * t)));
    t = clamp(t + d / s, 0.25, 22);
  }
  put(k, x, y, z, vx, vy, vz, size, t);
  if (rnd() < puffs) {
    const X = x + wd.x * t + (vx - wd.x) * e(t),
      Z = z + wd.z * t + (vz - wd.z) * e(t);
    put('dust', X, hAt(X, Z) + size, Z, wd.x, 1.5, wd.z, size * 3 + 6, 6 + 5 * rnd(), 0.22, t);
  }
}
/* Clouds that hide the view when the camera is inside them */
const clouds = Array.from({ length: 14 }, () => ({ x: 0, y: 0, z: 0, r: 1, d: 0 }));
let ci = 0,
  ct = 0;
export const thick = (x, y, z) => {
  let q = 0;
  for (const c of clouds)
    if (c.d > 0.01)
      q += c.d * exp(-((wrap(x - c.x) ** 2 + (y - c.y) ** 2 * 2 + wrap(z - c.z) ** 2) / (c.r * c.r)));
  return clamp(q);
};
const due = {}; // fractions of grains that are still to come
const count = (k, rate, dt) => {
  due[k] = min((due[k] || 0) + rate * dt * CFG.dust, 160);
  const n = Math.floor(due[k]);
  due[k] -= n;
  return n;
};
const rand = (a = 1) => (rnd() * 2 - 1) * a;
export const load = { clump: 0, spray: 0, dust: 0, scrap: 0 };
let ld = 0;
/* h: the harrow that is drawn, with its ridge */
export function harrowSand(h, dt) {
  const w = 5 * windAt(cam.position.x, cam.position.z, 12) * (1 + 2.2 * ST.near) * CFG.wind;
  wd.x = WIND.x * w;
  wd.z = WIND.z * w;
  gone.x += wd.x * dt;
  gone.z += wd.z * dt;
  for (const c of clouds) {
    c.x += wd.x * 0.8 * dt;
    c.z += wd.z * 0.8 * dt;
    c.r += dt * 2.2;
    c.d *= exp(-dt * (0.035 + 0.02 * w));
  }
  if (h && dt && !state.sea) emit(h, dt);
  const T = U.uTime.value;
  for (const k in pools) {
    const p = pools[k];
    p.m.uniforms.uWd.value.set(gone.x, 0, gone.z);
    p.mesh.visible = !state.sea && (p.last || 0) > T;
  }
  if ((ld -= dt) < 0) {
    ld = 0.5;
    for (const k in pools) load[k] = pools[k].end.reduce((n, e) => n + (e > T), 0);
  }
}
/* Sends new grains to the graphics chip, once for each picture */
export function sendGrains() {
  for (const k in pools) {
    const p = pools[k];
    if (p.dirty[1] > p.dirty[0]) {
      for (const a of [p.a, p.v, p.l, p.w]) {
        const c = a.itemSize;
        a.clearUpdateRanges();
        a.addUpdateRange(p.dirty[0] * c, (p.dirty[1] - p.dirty[0]) * c);
        a.needsUpdate = true;
      }
      p.dirty = [p.n, 0];
    }
  }
}
/* Every grain comes from ground that moves: rising, falling back or sliding. No movement, no sand in the air */
function emit(h, dt) {
  const cx = cam.position.x,
    cz = cam.position.z,
    D = hypot(wrap(h.x - cx), wrap(h.z - cz), cam.position.y - h.g);
  sheetTick(dt, D < 2500);
  if (D > 14000) return;
  const far = ss(1200, 6000, D), // far away: fewer and larger
    k = h.k,
    R = h.ridge,
    X = (x) => cx + wrap(x - cx),
    Z = (z) => cz + wrap(z - cz);
  let broken = 0;
  for (const q of R) broken = max(broken, q.o);
  // volumes that moved, in thousands of m³ each second
  const up = events.rise / 1000,
    down = events.spill / 1000,
    slip = events.slide / 1000,
    act = min((up * 0.05 + down * 0.05 + slip * 0.25) / (k * k), 3);
  /* n grains from the places in a list. Each goes outward and downhill */
  const from = (kind, rate, list, f) => {
    if (!list.length) return;
    for (let i = count(kind + (list == events.L ? 'L' : list == events.R ? 'R' : 'P'), rate, dt); i-- > 0;) {
      const q = list[(rnd() * list.length) | 0],
        z0 = list == events.L ? q[2] : q[1],
        x = X(q[0]) + rand(3),
        z = Z(z0) + rand(3),
        gx = (liftAt(x + 5, z) - liftAt(x - 5, z)) / 10,
        gz = (liftAt(x, z + 5) - liftAt(x, z - 5)) / 10,
        l = max(hypot(gx, gz), 0.12);
      f(x, hAt(x, z) + 0.4, z, -gx / l, -gz / l, min(list == events.L ? q[3] * 2.5 : q[2] / 5, 1.6));
    }
  };
  const sprayF = (x, y, z, nx, nz, e) =>
      heavy(
        'spray',
        x,
        y,
        z,
        nx * (2 + 6 * e) + rand(2),
        1.2 + 7 * e * rnd(),
        nz * (2 + 6 * e) + rand(2),
        (0.35 + 0.8 * rnd()) * (1 + 2.5 * far) * (0.6 + 0.4 * k),
        0,
      ),
    clumpF = (x, y, z, nx, nz, e) =>
      heavy(
        'clump',
        x,
        y,
        z,
        nx * (2 + 5 * e) + rand(2),
        1.5 + 5 * e * rnd(),
        nz * (2 + 5 * e) + rand(2),
        (0.4 + 1.1 * rnd() ** 3) * (0.5 + 0.5 * k),
        0.12,
      ),
    dustF = (x, y, z, nx, nz, e) =>
      put(
        'dust',
        x,
        y + 2,
        z,
        nx * (2 + 5 * e) + rand(2),
        0.8 + 5 * e * rnd(),
        nz * (2 + 5 * e) + rand(2),
        (13 + 26 * rnd()) * (0.55 + 0.45 * k) * (1 + far),
        8 + 11 * rnd(),
        0.11 + 0.12 * min(e, 1),
      );
  const few = 1 - 0.7 * far;
  from('spray', min(up * 14, 260) * few, events.R, sprayF);
  from('spray', min(down * 12, 260) * few, events.P, sprayF);
  from('spray', min(slip * 60, 320) * few, events.L, sprayF);
  from('clump', min(up * 2, 45) * few, events.R, clumpF);
  from('clump', min(slip * 9, 60) * few, events.L, clumpF);
  from('dust', min(up * 0.32, 7), events.R, dustF);
  from('dust', min(down * 0.2, 4), events.P, dustF);
  from('dust', min(slip * 1.4, 7), events.L, dustF);
  const pick = () => {
    const i = 1 + ((rnd() * (R.length - 1)) | 0),
      a = R[i - 1],
      b = R[i],
      f = rnd(),
      l = hypot(b.x - a.x, b.z - a.z) || 1;
    return { q: b, x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), nx: (b.z - a.z) / l, nz: -(b.x - a.x) / l };
  };
  // the rim of an open hole breaks off and falls in
  for (const o of holes)
    if (o.q > 0.05)
      for (let i = count('rim', 90 * o.q * (o.want ? 1 : 0.6) * few, dt); i-- > 0;) {
        const a = rnd() * 6.283,
          c = cos(o.yaw),
          s = sin(o.yaw),
          u = cos(a) * o.a * o.q * 0.97,
          v = sin(a) * o.b * o.q * 0.97,
          x = X(o.x + u * c + v * s),
          z = Z(o.z - u * s + v * c);
        heavy(
          i % 3 ? 'spray' : 'clump',
          x,
          hAt(x, z) + 1 + 3 * rnd(),
          z,
          (-(u * c + v * s) / o.a) * 4,
          1,
          ((u * s - v * c) / o.a) * 4,
          (0.3 + 0.9 * rnd() ** 3) * (0.6 + 0.4 * k),
          0,
        );
      }
  // the front of the head pushes the air and the sand away as it breaks out
  if (h.br && broken > 0.3) {
    const q = R[2],
      e = ss(0.18, 0.34, h.br.q) * (1 - ss(0.42, 0.6, h.br.q));
    for (let i = count('burst', 260 * e * k * (1 - 0.6 * far), dt); i-- > 0;) {
      const a = rnd() * 6.283,
        r = q.w * (0.9 + 0.7 * rnd()),
        x = X(q.x + cos(a) * r),
        z = Z(q.z + sin(a) * r),
        s = 6 + 15 * rnd(),
        u = 8 + 21 * rnd() * sqrt(k);
      heavy(
        i % 6 ? 'spray' : 'clump',
        x,
        hAt(x, z) + 1,
        z,
        cos(a) * s,
        u,
        sin(a) * s,
        (0.4 + 0.9 * rnd() ** 2) * (0.6 + 0.4 * k),
        0.06,
      );
      if (i % 40 == 0)
        put(
          'dust',
          x,
          hAt(x, z) + 6,
          z,
          cos(a) * s * 1.2,
          u * 0.9,
          sin(a) * s * 1.2,
          (24 + 24 * rnd()) * (0.6 + 0.4 * k),
          9 + 11 * rnd(),
          0.3,
        );
    }
  }
  // sand that runs off the armour leaves dust under the flanks
  if (h.shed > 0.05)
    for (let i = count('shed', 5 * h.shed * k, dt); i-- > 0;) {
      const p = pick(),
        e = rand() > 0 ? 1 : -1,
        x = X(p.x + p.nx * e * h.W * 1.05),
        z = Z(p.z + p.nz * e * h.W * 1.05);
      put(
        'dust',
        x,
        hAt(x, z) + 8 * rnd() * k,
        z,
        p.nx * e * 4 + rand(2),
        1,
        p.nz * e * 4 + rand(2),
        16 + 16 * rnd(),
        6 + 6 * rnd(),
        0.16,
      );
    }
  if ((ct -= dt) < 0 && act > 0.45) {
    ct = 1.6;
    const p = pick(),
      c = clouds[ci++ % clouds.length];
    Object.assign(c, {
      x: ((p.x % P) + P) % P,
      z: ((p.z % P) + P) % P,
      y: h.g + 14 * k,
      r: 45 + 70 * k * min(act, 1.5),
      d: min(0.75, 0.22 * act),
    });
  }
}
/* Pieces of a machine and a last breath of sand, where it goes down */
export function scrapBurst(x, z, n) {
  x = cam.position.x + wrap(x - cam.position.x);
  z = cam.position.z + wrap(z - cam.position.z);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283,
      r = 12 + 34 * rnd();
    heavy(
      'scrap',
      x + cos(a) * r,
      hAt(x, z) + 8 + 14 * rnd(),
      z + sin(a) * r,
      cos(a) * 8 * rnd(),
      5 + 11 * rnd(),
      sin(a) * 8 * rnd(),
      0.7 + 1.8 * rnd(),
      0.3,
    );
  }
}
/* The world repeats: flying grains move with the player over the edge */
export function shiftGrains(k, o) {
  for (const n in pools) {
    const p = pools[n],
      A = p.a.array;
    for (let i = k; i < A.length; i += 4) A[i] += o;
    p.dirty = [0, p.n];
  }
}
movers.push(shiftGrains);
export function clearGrains() {
  for (const n in pools) {
    const p = pools[n];
    for (let i = 0; i < p.n; i++) p.l.array[i * 4] = -1e4;
    p.end.fill(0);
    p.last = 0;
    p.dirty = [0, p.n];
  }
  clearSheets();
  clouds.forEach((c) => (c.d = 0));
}
/* Push of the air near a harrow that breaks out: up over it, rough all around */
export function harrowAir(h, p) {
  if (!h?.br || state.sea) return null;
  const e = ss(0.2, 0.34, h.br.q) * (1 - ss(0.6, 0.85, h.br.q)),
    D = hypot(wrap(p.x - h.x), wrap(p.z - h.z)),
    q = e * ss(300 * h.k + 60, 60 * h.k, D) * ss(320 * h.k + 60, 60, p.y - h.g);
  return q > 0.01 ? { up: 9 * q, rough: 3.4 * q } : null;
}
