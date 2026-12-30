/* Orrin's sea: one height function, used by the physics here and by the shader below */
import { PI, sin, sqrt, ss } from '../core/util.js';
import { state } from '../core/state.js';
import { P, alt, wrap } from './terrain.js';
import { U } from '../core/renderer.js';

const W = (2 * PI) / P;
/* Swell: whole waves across the map (so it repeats without a seam), then height in metres. */
export const SWELL = [
  [34, 14, 0.12],
  [41, -9, 0.09],
  [75, 40, 0.07],
  [62, -70, 0.06],
  [150, 61, 0.04],
  [190, -120, 0.03],
].map(([m, n, a]) => ({ kx: m * W, kz: n * W, a, w: sqrt(9.81 * 1.5) * W * Math.hypot(m, n) }));
/* The great wave: a single ridge that circles the world. A solitary wave moves at about sqrt(g * (depth + height)). */
export const BIG = { v: 75, x0: 0, front: 330, back: 900 };
/* Rollers: long lines of steep waves, 25 to 70 m high, with flat shallow water between them.
   m, n: whole waves across the map. a: usual height. c: speed. f, b: length of the front and of the back, in metres */
export const ROLL = [
  { m: 21, n: 6, a: 44, c: 23, f: 84, b: 190 },
  { m: 29, n: -9, a: 24, c: 18, f: 56, b: 130 },
].map((r) => ({ ...r, k: W * Math.hypot(r.m, r.n) }));
/* The lagoon: banks around Vael break the rollers, so the water inside is calm */
export const LAGOON = { x: 0, z: 0, r0: 3600, r1: 5400 };
const uRoll = { value: [0, 0] },
  uLag = { value: [0, 0] };
export const calmAt = (x, z) => ss(LAGOON.r0, LAGOON.r1, Math.hypot(wrap(x - LAGOON.x), wrap(z - LAGOON.z)));
const rollA = (r, i, x, z) =>
  r.a *
  (1 +
    0.34 * sin(W * (9 * z - 4 * x) + 1 + i * 2) +
    0.3 * sin(W * (19 * z + 7 * x) + i * 4) +
    0.16 * sin(W * (43 * z - 11 * x) + i * 5));
/* metres to the nearest crest of a line, positive in front of it */
const rollU = (r, i, x, z, t) => {
  const p =
    (r.m * W * x + r.n * W * z - r.k * r.c * t) / (2 * PI) +
    0.13 * sin(W * (4 * z - 3 * x) + i) +
    0.06 * sin(W * (13 * z + 6 * x) + i * 3) +
    0.022 * sin(W * (37 * z - 9 * x) + i * 7);
  return ((p - Math.round(p)) * 2 * PI) / r.k;
};
export const rollH = (x, z, dt = 0) => {
  const k = calmAt(x, z);
  if (k <= 0) return 0;
  let h = 0;
  ROLL.forEach((r, i) => {
    const u = rollU(r, i, x, z, U.uTime.value + dt),
      c = Math.cosh(Math.min(Math.abs(u) / (u > 0 ? r.f : r.b), 20));
    h += rollA(r, i, x, z) / (c * c);
  });
  return h * k;
};
/* Seconds until the next roller stands at this point */
export const nextRoller = (x, z) => {
  if (calmAt(x, z) < 0.15) return null;
  let s = 1e9;
  ROLL.forEach((r, i) => {
    const u = rollU(r, i, x, z, U.uTime.value),
      l = (2 * PI) / r.k,
      d = (u > 0 ? u : u + l) - r.f * 1.9;
    s = Math.min(s, Math.max(0, d) / r.c);
  });
  return s;
};
const uSw = { value: new Float32Array(24) },
  uBig = { value: [0, 0] };
/* Wind ripples from 9 m to 13 cm, for close views. Speed: gravity and depth for long ones, surface tension for short ones. */
const NR = 14,
  uRip = { value: new Float32Array(NR * 4) },
  uAn = { value: [0, 0] },
  RIP = [...Array(NR)].map((_, i) => {
    const l = 9 * 0.722 ** i,
      a = 0.42 + [0.1, -0.5, 0.62, -0.18, 0.95, -0.85, 0.34, -1.2, 0.72, -0.4, 1.3, 0, -0.7, 0.5][i],
      k = (2 * PI) / l,
      m = Math.round((k * Math.cos(a)) / W) * W,
      n = Math.round((k * sin(a)) / W) * W;
    return {
      m,
      n,
      s: 0.062 + 0.045 * Math.exp(-(((i - 7) / 4) ** 2)),
      w: sqrt((9.81 * k + 7.4e-5 * k ** 3) * Math.tanh(k * 2)),
      p: i * 2.4,
    };
  });
/* the pilot's own aircraft disturbs the water: x, z, strength */
export const uWash = { value: [0, 0, 0] };
export const seaU = {
  uSw,
  uBig,
  uRoll,
  uLag,
  uRip,
  uAn,
  uWash,
  uStone: { value: [0, 0] },
  uRig: { value: [0, 0] },
};
const crestOff = (z) => 260 * sin(W * z) + 90 * sin(3 * W * z + 1);
export const bigA = (z) => {
  return 400 + 70 * sin(2 * W * z + 0.6) + 35 * sin(5 * W * z);
};
/* metres from the crest: positive in front of the wave */
export const bigU = (x, z, dt = 0) => wrap(x - BIG.x0 - BIG.v * (U.uTime.value + dt) - crestOff(z));
const greatH = (x, z, dt = 0) => {
  const u = bigU(x, z, dt),
    c = Math.cosh(Math.min(Math.abs(u) / (u > 0 ? BIG.front : BIG.back), 20));
  return bigA(z) / (c * c);
};
/* deep water: the great wave and the rollers */
export const bigH = (x, z, dt = 0) => greatH(x, z, dt) + rollH(x, z, dt);
export const seaAt = (x, z, dt = 0) => {
  let h = bigH(x, z, dt);
  const t = U.uTime.value + dt;
  for (const s of SWELL) h += s.a * sin(s.kx * x + s.kz * z - s.w * t);
  return h;
};
export function seaPhase() {
  const t = U.uTime.value;
  SWELL.forEach((s, i) => uSw.value.set([s.kx, s.kz, s.a, (s.w * t) % (2 * PI)], i * 4));
  const c = U.uCam.value,
    ax = Math.round(c.x / 64) * 64,
    az = Math.round(c.z / 64) * 64;
  uAn.value = [ax, az];
  RIP.forEach((r, i) =>
    uRip.value.set([r.m, r.n, r.s, (r.m * ax + r.n * az - r.w * t + r.p) % (2 * PI)], i * 4),
  );
  uRoll.value = ROLL.map((r) => ((r.k * r.c * t) / (2 * PI)) % 1);
  uLag.value = [LAGOON.x, LAGOON.z];
  uBig.value = [(((BIG.x0 + BIG.v * t) % P) + P) % P, 0];
}
export const seaOn = (on) => {
  state.sea = on;
  alt.h = on ? seaAt : null;
};
export const SEA_GLSL = `uniform vec4 uSw[6];uniform vec2 uBig;const float KW=${W.toFixed(12)};
float wrp(float d){return d-${P}.*floor(d/${P}.+.5);}
vec3 big(vec2 p,out float u){float z=p.y;u=wrp(p.x-uBig.x-260.*sin(KW*z)-90.*sin(3.*KW*z+1.));float A=400.+70.*sin(2.*KW*z+.6)+35.*sin(5.*KW*z),dA=KW*(140.*cos(2.*KW*z+.6)+175.*cos(5.*KW*z));
 float s=u>0.?${BIG.front}.:${BIG.back}.,c=1./cosh(clamp(u/s,-20.,20.)),e=c*c,h=A*e,dx=-2.*h*tanh(u/s)/s;
 return vec3(h,dx,dA*e-dx*KW*(260.*cos(KW*z)+270.*cos(3.*KW*z+1.)));}
uniform vec2 uRoll,uLag;const vec4 RA=vec4(${ROLL.map((r) => `${r.m}.,${r.n}.`)}),RB=vec4(${ROLL.map((r) => `${r.a}.,${r.f}.`)});const vec2 RC=vec2(${ROLL.map((r) => `${r.b}.`)});
float calmF(vec2 p){return smoothstep(${LAGOON.r0}.,${LAGOON.r1}.,length(vec2(wrp(p.x-uLag.x),wrp(p.y-uLag.y))));}
// one line of rollers: height, slope x, slope z, metres from the crest. w: smallest length that the mesh can show
vec4 roll(int i,vec2 p,float w,float ck){float f=float(i);vec2 m=i==0?RA.xy:RA.zw,q=i==0?RB.xy:RB.zw,kv=m*KW;float bk=i==0?RC.x:RC.y,k=length(kv);
 float a=KW*(4.*p.y-3.*p.x)+f,b=KW*(13.*p.y+6.*p.x)+f*3.,e=KW*(37.*p.y-9.*p.x)+f*7.,ph=dot(fract(m*p/${P}.),vec2(1.))-uRoll[i]+.13*sin(a)+.06*sin(b)+.022*sin(e);ph-=floor(ph+.5);
 float u=ph*6.2831853/k,s=max(u>0.?q.y:bk,w),c=1./cosh(clamp(u/s,-20.,20.)),h=ck*q.x*(1.+.34*sin(KW*(9.*p.y-4.*p.x)+1.+f*2.)+.3*sin(KW*(19.*p.y+7.*p.x)+f*4.)+.16*sin(KW*(43.*p.y-11.*p.x)+f*5.))*c*c;
 vec2 g=(kv+6.2831853*KW*(.13*cos(a)*vec2(-3.,4.)+.06*cos(b)*vec2(6.,13.)+.022*cos(e)*vec2(-9.,37.)))/k;return vec4(h,-2.*h*tanh(u/s)/s*g,u);}`;
