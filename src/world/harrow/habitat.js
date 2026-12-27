/* Where a harrow can live: distance in metres to the nearest rock, city foundation, runway or thin sand */
import { floor, hypot, min } from '../../core/util.js';
import { CELL, GD, GN, H, N, P, ROCK, arches, city, groves, station, wrap } from '../terrain.js';

const G = 256,
  C = P / G,
  D = new Float32Array(G * G);
export function buildHabitat(strip) {
  const q = N / G,
    g = GN / G;
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      const x = (i + 0.5) * C,
        z = (j + 0.5) * C,
        d = (o) => hypot(wrap(x - o.x), wrap(z - o.z));
      let bad = d(city) < 5400 || d(station) < 900 || (strip && d(strip) < 1100),
        h = 0,
        pan = 0;
      for (let b = 0; b < q && !bad; b++)
        for (let a = 0; a < q; a++) {
          const k = (j * q + b) * N + i * q + a;
          if (ROCK[k] > 0.05) bad = true;
          h += H[k] / (q * q);
        }
      for (let b = 0; b < g; b++)
        for (let a = 0; a < g; a++) pan += GD[((j * g + b) * GN + i * g + a) * 4 + 1] / (255 * g * g);
      if (h < 9 || (pan > 0.8 && h < 20)) bad = true; // thin sand over a hard salt pan
      for (const o of [...arches, ...groves]) if (d(o) < 190) bad = true;
      D[j * G + i] = bad ? 0 : 1e9;
    }
  // distance to the nearest bad cell, over the seam of the world too
  const at = (i, j) => D[((j + G) % G) * G + ((i + G) % G)],
    e = C * 1.414;
  for (let n = 0; n < 3; n++) {
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++)
        D[j * G + i] = min(
          at(i, j),
          at(i - 1, j) + C,
          at(i, j - 1) + C,
          at(i - 1, j - 1) + e,
          at(i + 1, j - 1) + e,
        );
    for (let j = G - 1; j >= 0; j--)
      for (let i = G - 1; i >= 0; i--)
        D[j * G + i] = min(
          at(i, j),
          at(i + 1, j) + C,
          at(i, j + 1) + C,
          at(i + 1, j + 1) + e,
          at(i - 1, j + 1) + e,
        );
  }
}
export const clearAt = (x, z) => D[(floor(z / C) & (G - 1)) * G + (floor(x / C) & (G - 1))];

/* The way to a place, around rock. It spreads from the goal over the map (at most 9 km) and is kept until the goal moves */
const R = 70,
  SZ = 2 * R + 1;
export function plan(goal, need, old) {
  const gi = floor(goal.x / C),
    gj = floor(goal.z / C);
  if (old && old.gi == gi && old.gj == gj) return old;
  const cost = new Float32Array(SZ * SZ).fill(1e9),
    Q = Array.from({ length: 1200 }, () => []);
  cost[R * SZ + R] = 0;
  Q[0].push(R * SZ + R);
  for (let q = 0; q < Q.length; q++)
    for (const k of Q[q]) {
      if (cost[k] < q / 4 - 0.26) continue;
      const i = k % SZ,
        j = (k - i) / SZ;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const x = i + a,
            y = j + b;
          if ((!a && !b) || x < 0 || y < 0 || x >= SZ || y >= SZ) continue;
          const c = D[((gj + y - R) & (G - 1)) * G + ((gi + x - R) & (G - 1))];
          if (c < need * 0.75) continue;
          const v = cost[k] + (a && b ? 1.414 : 1) * (c < need * 2 ? 2.2 : 1),
            n = y * SZ + x;
          if (v < cost[n] - 1e-3) {
            cost[n] = v;
            Q[Math.min(Q.length - 1, Math.round(v * 4))].push(n);
          }
        }
    }
  return { gi, gj, cost };
}
/* A point some cells ahead on the planned way, or null when there is no way */
export function ahead(p, x, z, dist) {
  const W = (v) => ((((v + G / 2) % G) + G) % G) - G / 2;
  let i = Math.round(W(floor(x / C) - p.gi)) + R,
    j = Math.round(W(floor(z / C) - p.gj)) + R;
  if (i < 0 || j < 0 || i >= SZ || j >= SZ) return null;
  for (let n = 0; n < Math.ceil(dist / C); n++) {
    let b = p.cost[j * SZ + i],
      bi = i,
      bj = j;
    for (let q = -1; q <= 1; q++)
      for (let a = -1; a <= 1; a++) {
        const X = i + a,
          Y = j + q;
        if (X >= 0 && Y >= 0 && X < SZ && Y < SZ && p.cost[Y * SZ + X] < b) {
          b = p.cost[Y * SZ + X];
          bi = X;
          bj = Y;
        }
      }
    if (bi == i && bj == j) break;
    i = bi;
    j = bj;
  }
  return p.cost[j * SZ + i] > 1e8 ? null : { x: (p.gi + i - R + 0.5) * C, z: (p.gj + j - R + 0.5) * C };
}
