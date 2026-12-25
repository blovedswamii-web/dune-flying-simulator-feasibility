/* Orrin's sea: one height function, used by the physics here and by the shader below */
import { PI, cos, exp, sin, sqrt } from '../core/util.js';
import { state } from '../core/state.js';
import { P, alt, station, wrap } from './terrain.js';
import { U } from '../core/renderer.js';

const W = (2 * PI) / P;
/* Swell: whole waves across the map (so it repeats without a seam), then height in metres. */
export const SWELL = [
  [34, 14, 2.4],
  [41, -9, 1.7],
  [75, 40, 1.0],
  [62, -70, 0.8],
  [150, 61, 0.45],
  [190, -120, 0.3],
].map(([m, n, a]) => ({ kx: m * W, kz: n * W, a, w: sqrt(9.81 * W * Math.hypot(m, n)) }));
/* The great wave: a single ridge that circles the world. A solitary wave moves at about sqrt(g * (depth + height)). */
export const BIG = { v: 75, x0: 0, front: 330, back: 900 };
const uSw = { value: new Float32Array(24) },
  uBig = { value: [0, 0] };
export const seaU = { uSw, uBig };
const crestOff = (z) => 260 * sin(W * z) + 90 * sin(3 * W * z + 1);
export const bigA = (z) => {
  const d = wrap(z - station.z) / 900;
  return (400 + 70 * sin(2 * W * z + 0.6) + 35 * sin(5 * W * z)) * (1 - 0.94 * exp(-d * d));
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
  uBig.value = [(((BIG.x0 + BIG.v * t) % P) + P) % P, station.z];
}
export const seaOn = (on) => {
  state.sea = on;
  alt.h = on ? seaAt : null;
};
export const SEA_GLSL = `uniform vec4 uSw[6];uniform vec2 uBig;const float KW=${W.toFixed(12)};
float wrp(float d){return d-${P}.*floor(d/${P}.+.5);}
vec3 big(vec2 p,out float u){float z=p.y;u=wrp(p.x-uBig.x-260.*sin(KW*z)-90.*sin(3.*KW*z+1.));float d=wrp(z-uBig.y)/900.,g=.94*exp(-d*d),
 b=400.+70.*sin(2.*KW*z+.6)+35.*sin(5.*KW*z),A=b*(1.-g),dA=KW*(140.*cos(2.*KW*z+.6)+175.*cos(5.*KW*z))*(1.-g)+b*g*2.*d/900.;
 float s=u>0.?${BIG.front}.:${BIG.back}.,c=1./cosh(clamp(u/s,-20.,20.)),e=c*c,h=A*e,dx=-2.*h*tanh(u/s)/s;
 return vec3(h,dx,dA*e-dx*KW*(260.*cos(KW*z)+270.*cos(3.*KW*z+1.)));}`;
