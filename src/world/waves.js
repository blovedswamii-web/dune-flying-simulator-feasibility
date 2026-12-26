/* Orrin's sea: one height function, used by the physics here and by the shader below */
import { PI, sin, sqrt } from '../core/util.js';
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
export const seaU = { uSw, uBig, uRip, uAn, uWash, uStone: { value: [0, 0] } };
const crestOff = (z) => 260 * sin(W * z) + 90 * sin(3 * W * z + 1);
export const bigA = (z) => {
  return 400 + 70 * sin(2 * W * z + 0.6) + 35 * sin(5 * W * z);
};
/* metres from the crest: positive in front of the wave */
export const bigU = (x, z, dt = 0) => wrap(x - BIG.x0 - BIG.v * (U.uTime.value + dt) - crestOff(z));
export const bigH = (x, z, dt = 0) => {
  const u = bigU(x, z, dt),
    c = Math.cosh(Math.min(Math.abs(u) / (u > 0 ? BIG.front : BIG.back), 20));
  return bigA(z) / (c * c);
};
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
 return vec3(h,dx,dA*e-dx*KW*(260.*cos(KW*z)+270.*cos(3.*KW*z+1.)));}`;
