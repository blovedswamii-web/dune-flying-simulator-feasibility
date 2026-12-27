/* Shapes of the harrow in body coordinates: x to its right, y up, z = metres behind the nose, for an adult of 420 m.
   aC = material, shade in recesses, random, edge of a plate */
import * as THREE from 'three';
import { PI, abs, clamp, cos, exp, floor, max, min, sin, ss } from '../../core/util.js';
import { LEN } from './config.js';
import { high, wide } from './sim.js';

export const SKIN = { plate: 0, tissue: 1, keel: 2, muscle: 3, raker: 4, fringe: 6 };
export const KEELS = [0, -0.74, 0.74];
const pw = (v, e) => Math.sign(v) * abs(v) ** e;
/* Point of the skin: a broad, low oval with three keels along the back. a = 0 is the top */
export function skin(s, a, lift = 0) {
  const t = clamp(s / LEN),
    w = wide(t),
    h = high(t),
    c = cos(a),
    k = 3.4 * ss(0.03, 0.12, t) * ss(1, 0.75, t);
  let y = c > 0 ? h * c ** 0.9 : -h * 0.8 * (-c) ** 0.6;
  for (const q of KEELS) y += k * exp(-(((a - q) / 0.075) ** 2));
  return [pw(sin(a), 0.85) * w + sin(a) * lift, y + c * lift, s];
}
class Skin {
  constructor(seed) {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    let r = seed;
    this.rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  }
  /* f(u 0-1, v 0-1) gives {p, o, c}; out = a point inside, so that the normals look away from it (sign -1: toward it) */
  grid(nu, nv, f, sign = 1, mid) {
    const b = this.p.length / 3,
      P = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = f(i / nu, j / nv);
        P.push(q.p);
        this.p.push(...q.p);
        this.c.push(...q.c);
      }
    const at = (i, j) => P[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const a = at(i - 1, j),
          c = at(i + 1, j),
          d = at(i, j - 1),
          e = at(i, j + 1),
          u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
          v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(...n) || 1e-9,
          p = at(i, j),
          m = mid ? mid(p) : [0, 0, p[2]],
          g = n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1]) + n[2] * (p[2] - m[2]) < 0 ? -sign : sign;
        n = n.map((q) => (q * g) / l);
        this.n.push(...(l > 1e-6 ? n : [0, 0, -1]));
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = b + j * (nu + 1) + i;
        this.i.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
  }
  done() {
    const g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('aC', F(this.c, 4));
    g.setIndex(this.i);
    return g;
  }
}
/* lod 0 near, 1 middle, 2 far */
export function harrowGeo(seed, lod) {
  const K = new Skin(seed * 7919 + 13),
    R = K.rnd,
    [cu, cv, pu, pv] = [
      [44, 116, 5, 4],
      [28, 60, 2, 2],
      [16, 48, 0, 0],
    ][lod],
    bare = lod == 2;
  // the muscular body below the plates
  K.grid(cu, cv, (u, v) => {
    const a = (u * 2 - 1) * PI,
      s = v * LEN,
      fold = bare ? 0 : 0.8 * sin(s * 0.9 + 2 * sin(a * 2)) - 1;
    return {
      p: skin(s, a, fold),
      c: [bare ? SKIN.plate : SKIN.tissue, bare ? 0.85 : 0.5, 0.5, 0],
    };
  });
  // the tail ends in a blunt, worn point
  K.grid(
    cu,
    3,
    (u, v) => {
      const a = (u * 2 - 1) * PI,
        [x, y] = skin(LEN, a, bare ? 0 : -1),
        q = 0.01 + 0.99 * cos((v * PI) / 2);
      return { p: [x * q, y * q, LEN + 9 * sin((v * PI) / 2)], c: [bare ? 0 : 1, 0.6, 0.5, 0] };
    },
    1,
    () => [0, 0, LEN],
  );
  // overlapping plates: no two the same, some broken, some lost
  if (!bare) {
    let s = 20;
    for (let row = 0; s < LEN - 6; row++) {
      const ds = (7.4 + 3.2 * R()) * (s > 330 ? 0.75 : 1),
        n = 11,
        da = 3.9 / n;
      for (let i = 0; i < n + (row % 2); i++) {
        const ac = -1.95 + (i + (row % 2 ? 0 : 0.5)) * da + (R() - 0.5) * 0.07,
          sc = s + (R() - 0.5) * 3,
          q = R(),
          r = R(),
          hi = 0.7 + 1.1 * R(),
          skew = (R() - 0.5) * 0.35,
          size = 0.9 + 0.3 * R();
        if (q < 0.035) continue; // lost
        const cutU = q < 0.13 ? R() * 2 - 1 : 9, // a broken corner
          keel = KEELS.some((k) => abs(ac - k) < 0.13);
        K.grid(pu, pv + 1, (U, V) => {
          const u = U * 2 - 1,
            last = V > 0.999, // the edge turns down onto the next plate
            v = last ? 1 : (V * (pv + 1)) / pv,
            w = 1 - 0.28 * abs(u) ** 2.5 - 0.42 * max(0, 1 - abs(u - cutU) * 1.4),
            a = ac + u * da * 0.6 * size + skew * v * da,
            z = sc + (v * 1.75 - 0.6) * ds * (v > 0.5 ? w : 1),
            l = last ? -0.6 : 0.1 + hi * (0.4 + 2.1 * v) * (1 - 0.45 * u * u);
          return {
            p: skin(z, a, l),
            c: [
              keel ? SKIN.keel : SKIN.plate,
              last ? 0.3 : 0.55 + 0.45 * v * (1 - 0.3 * u * u),
              r,
              last ? 1 : v,
            ],
          };
        });
      }
      s += ds;
    }
  }
  // a fringe along each side beats the sand
  for (const e of [-1, 1])
    K.grid(
      bare ? 1 : 3,
      bare ? 40 : 96,
      (u, v) => {
        const z = 44 + v * 350,
          b = skin(z, e * 1.62, 0),
          w = 12 * ss(0, 0.12, v) * ss(1, 0.7, v) * (0.85 + 0.15 * sin(z * 0.7));
        return {
          p: [b[0] + e * u * w, b[1] - 1.5 * u * u, z],
          c: [SKIN.fringe, 0.55 + 0.4 * u, 0.5, u],
        };
      },
      1,
      (p) => [p[0], -50, p[2]],
    );
  prow(K, lod);
  comb(K, lod);
  return K.done();
}
/* The plough: one heavy shield over the head, longer on its left side and worn at the front */
function prow(K, lod) {
  const nu = [26, 14, 8][lod],
    nv = [16, 9, 5][lod],
    chip = Array.from({ length: 27 }, () => K.rnd()),
    f = (th) => (U, V) => {
      const u = U * 2 - 1,
        q = chip[floor(U * 26)],
        reach = 66 - 30 * abs(u) ** 1.7 - 9 * u - 4.5 * q * V,
        s = 34 - V * reach,
        x = u * (47 - 17 * V * V),
        ridge = 5 * exp(-((u / 0.1) ** 2)) + 2.6 * exp(-(((abs(u) - 0.52) / 0.07) ** 2)),
        y = 21 - 9 * V * V - 15 * abs(u) ** 2.6 + ridge * (1 - 0.6 * V) - th * (5 - 3.6 * V);
      return {
        p: [x, y, s],
        c: [
          ridge > 1.6 && !th ? SKIN.keel : SKIN.plate,
          th ? 0.35 : 0.8,
          0.35 + 0.1 * q,
          V > 0.9 ? 0.95 : 0.4,
        ],
      };
    };
  K.grid(nu, nv, f(0), 1, (p) => [p[0], -40, p[2]]);
  K.grid(nu, nv, f(1), 1, (p) => [p[0], 90, p[2]]);
  // front edge between the two faces
  K.grid(
    nu,
    1,
    (U, V) => {
      const a = f(0)(U, 1),
        b = f(1)(U, 1);
      return { p: V ? b.p : a.p, c: [SKIN.keel, 0.6, 0.3, 1] };
    },
    1,
    (p) => [p[0] * 0.5, 0, p[2] + 20],
  );
}
/* Under the plough: a closed face and a comb of long tines that rakes the glass out of the sand */
function comb(K, lod) {
  K.grid(
    [44, 28, 16][lod],
    5,
    (u, v) => {
      const [x, y] = skin(0, (u * 2 - 1) * PI, 0),
        q = Math.sqrt(1.0004 - v);
      return { p: [x * q, y * q, -7 * v], c: [SKIN.muscle, 0.6 - 0.35 * v, 0.4, 0] };
    },
    1,
    () => [0, 0, 30],
  );
  if (lod == 2) return;
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 19; i++) {
      const u = (i + (row % 2) * 0.5) / 9.5 - 1 + 0.03 * (K.rnd() - 0.5),
        x0 = u * (44 - row * 3),
        z0 = -26 + 15 * row + 24 * abs(u) ** 1.7,
        y0 = 9 - 13 * abs(u) ** 2.4,
        len = (21 + 9 * K.rnd()) * (1 - 0.35 * abs(u)),
        r0 = 1.5 + 0.7 * K.rnd(),
        shade = 0.8 - 0.2 * row;
      K.grid(
        lod ? 4 : 7,
        lod ? 3 : 7,
        (a, v) => {
          const q = a * 2 * PI,
            r = r0 * (1 - 0.8 * v ** 1.5);
          return {
            p: [x0 + cos(q) * r, y0 - len * v, z0 + sin(q) * r * 1.5 + 11 * v * v],
            c: [SKIN.raker, shade * (0.5 + 0.5 * v), K.rnd() * 0.2 + 0.4, v],
          };
        },
        1,
        (p) => [x0, p[1], z0 + 11 * ((y0 - p[1]) / len) ** 2],
      );
    }
}
/* Sheets of sand that run off the plough and the flanks. aC = across, down, seed, length */
export function sheetGeo() {
  const K = new Skin(977),
    add = (f, len) => {
      const seed = K.rnd();
      K.grid(3, 5, (u, v) => ({ ...f(u), c: [u, v, seed, len * (0.7 + 0.6 * seed)] }));
    };
  for (let i = 0; i < 18; i++)
    add((u) => {
      const a = -1.45 + ((i + u * 1.15) / 18) * 2.9;
      return { p: skin(0, a, 0.6).map((v, j) => (j == 2 ? -2 : v)) };
    }, 24);
  for (const e of [-1, 1])
    for (let i = 0; i < 40; i++)
      add((u) => {
        const z = 14 + (i + u * 1.2) * 9.4;
        return { p: skin(z, e * 1.28, 1.6) };
      }, 21);
  return K.done();
}
