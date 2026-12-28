/* Holes in the ground where a harrow comes out or goes in. The terrain is cut away inside an oval, and a
   steep wall of sand is drawn there. Collisions use the same shape: full support at the rim, none inside */
import { abs, clamp, cos, hypot, max, sin, ss } from '../../core/util.js';
import { wrap } from '../terrain.js';

/* x, z, yaw, a = half width, b = half length, q = 0 closed to 1 open, D = depth */
export const holes = [0, 1].map(() => ({
  x: 0,
  z: 0,
  yaw: 0,
  a: 1,
  b: 1,
  q: 0,
  D: 0,
  h: null,
  t: 0,
  want: 0,
}));
export const isOpen = () => holes[0].q > 0.02 || holes[1].q > 0.02;
/* 0 in the middle, 1 on the rim. The rim is uneven, and the same everywhere it is used */
export const wave = (t, s) =>
  1 + 0.05 * sin(t * 3 + s) + 0.03 * sin(t * 7 + s * 2.3) + 0.012 * sin(t * 13 + s * 1.7);
export function ring(o, x, z) {
  const X = wrap(x - o.x),
    Z = wrap(z - o.z);
  if (o.q <= 0.02 || max(abs(X), abs(Z)) > o.b * 2.2) return 9;
  const c = cos(o.yaw),
    s = sin(o.yaw),
    u = (X * c - Z * s) / (o.a * o.q),
    v = (X * s + Z * c) / (o.b * o.q);
  return hypot(u, v) / wave(Math.atan2(v, u), o.s);
}
/* The ground round a hole: it slumps toward the edge, and a low wall of thrown sand lies outside */
export const slump = (e, k) => (-6 * ss(1.42, 0.98, e) + 2.6 * Math.exp(-(((e - 1.55) / 0.17) ** 2))) * k;
/* Shape of the wall: nearly upright at the rim, then a slope to a dark floor */
export const deep = (e) => 0.62 * ss(1, 0.84, e) + 0.38 * ss(0.9, 0.35, e);
export function holeAt(x, z) {
  let d = 0;
  for (const o of holes) {
    if (o.q <= 0.02) continue;
    const e = ring(o, x, z);
    if (e < 1) d = max(d, o.D * clamp(o.q * 1.4) * deep(e));
  }
  return d;
}
/* The hole over a head that comes up (0) or goes down (1). It opens some seconds before the body needs it, stays
   while the body passes, and closes from the edges. done(o) is called when it is shut */
export function holeTick(herd, h, T, over, ground, done) {
  for (const o of holes) {
    if (o.h && !herd.includes(o.h)) o.want = 0;
    if (o.h && o.h.dist - o.s0 > o.h.L * 0.97 + o.b) o.want = 0;
    if (o.h && o.want == 0 && o.q <= 0.02) {
      if (o.t > 3) done(o);
      o.h = null;
      o.q = 0;
    }
    if (o.h) {
      o.t += T;
      o.q = clamp(o.q + (o.want ? T / 3.2 : -T / 9));
    }
  }
  if (!h?.br || h.br.top < 12 * h.k) return;
  // over = depth of the middle of the head, pitch = its climb
  const up = h.pitch > 0,
    o = holes[up ? 0 : 1],
    k = h.k,
    tan = Math.tan(max(abs(h.pitch), 0.1));
  if (o.h) return;
  if (up ? over < 34 * k && over > 0 : over < 4 * k && over > -28 * k && h.br.q > 0.5) {
    const far = up ? over / tan : max(-over, 0) / tan + 26 * k;
    const x = h.x - sin(h.yaw) * far,
      z = h.z - cos(h.yaw) * far;
    Object.assign(o, {
      h,
      x,
      z,
      yaw: h.yaw,
      k,
      a: 61 * k,
      b: clamp((22 * k) / Math.sin(Math.atan(tan)), 66 * k, 92 * k),
      q: 0.02,
      D: 34 * k,
      s: h.seed % 7,
      s0: h.dist + far,
      t: 0,
      want: 1,
      y: ground,
    });
  }
}
export function clearHoles() {
  for (const o of holes) Object.assign(o, { q: 0, h: null, want: 0, t: 0 });
}
