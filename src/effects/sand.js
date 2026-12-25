/* Sand off the dune crests, street dust and dust devils */
import * as THREE from 'three';
import { calm, cos, floor, hypot, max, min, rnd, sin, sqrt, ss } from '../core/util.js';
import { S, WIND, state } from '../core/state.js';
import { CELL, ROCK, at, city, gAt, hAt, slope, station, wrap } from '../world/terrain.js';
import { U, cam, scene } from '../core/renderer.js';
import { dMat } from './dust.js';
import { SMN, blasts, bul, missiles, smP, targets } from '../game/weapons.js';

export function shiftWorld(k, o) {
  for (let i = 0; i < CN; i++) cP[i * 3 + k] += o;
  for (let i = 0; i < SMN; i++) smP[i * 3 + k] += o;
  const c = 'xyz'[k];
  for (const b of bul) {
    b.p[c] += o;
    b.o[c] += o;
  }
  for (const m of missiles) m.p[c] += o;
  for (const t of targets) t.p[c] += o;
  for (const b of blasts) b.m.position[c] += o;
}
export const CN = 3600,
  cP = new Float32Array(CN * 3).fill(-1e5),
  cA = new Float32Array(CN * 2),
  cV = [...Array(CN)].map(() => [0, 0, 0, 0, 1, 1]);
const cG = new THREE.BufferGeometry();
cG.setAttribute('position', new THREE.BufferAttribute(cP, 3));
cG.setAttribute('aA', new THREE.BufferAttribute(cA, 2));
const sheets = new THREE.Points(cG, dMat);
sheets.frustumCulled = false;
sheets.renderOrder = 11;
scene.add(sheets);
export const crests = [...Array(80)].map(() => ({ on: 0, x: 0, y: 0, z: 0, k: 0 }));
export const DVN = 330,
  devils = [0, 1, 2].map((i) => ({ x: 0, z: 0, H: 0, t: i * 9, life: 0, a: 0 })),
  vP = new Float32Array(DVN * 9).fill(-1e5),
  vA = new Float32Array(DVN * 6),
  vR = [...Array(DVN * 3)].map(() => [rnd(), rnd(), rnd()]),
  vG = new THREE.BufferGeometry();
vG.setAttribute('position', new THREE.BufferAttribute(vP, 3));
vG.setAttribute('aA', new THREE.BufferAttribute(vA, 2));
export const whirl = new THREE.Points(vG, dMat);
whirl.frustumCulled = false;
whirl.renderOrder = 11;
scene.add(whirl);
export function sandTick(dt) {
  const cx = cam.position.x,
    cz = cam.position.z,
    T = U.uTime.value;
  for (const c of state.sea ? [] : crests) {
    const dx = wrap(c.x - cx),
      dz = wrap(c.z - cz),
      d = hypot(dx, dz);
    if (!c.on || d > 2100) {
      c.on = 0;
      for (let n = 0; n < 3; n++) {
        const a = rnd() * 6.3,
          R = 60 + rnd() ** 0.7 * 1900,
          x = cx + cos(a) * R,
          z = cz + sin(a) * R;
        if (at(ROCK, floor(x / CELL), floor(z / CELL)) > 0.05) continue;
        const h = hAt(x, z);
        if (h < 55) continue;
        const b = hAt(x + WIND.x * 18, z + WIND.z * 18),
          u = hAt(x - WIND.x * 18, z - WIND.z * 18);
        if (h - b > 5.5 && h - u < 5 && h > u - 1) {
          Object.assign(c, { on: 1, x, y: h, z, k: rnd() });
          break;
        }
      }
      continue;
    }
    const gust = 0.35 + 0.65 * ss(-0.2, 0.8, sin(T * 0.6 + c.x * 0.004 + c.z * 0.003));
    c.k += dt * 13 * gust;
    while (c.k > 1) {
      c.k--;
      const o = (rnd() - 0.5) * 95,
        i = state.sandNext++ % CN,
        x = cx + dx - WIND.z * o,
        z = cz + dz + WIND.x * o;
      cP.set([x, gAt(x, z) + 1.5, z], i * 3);
      const w = 11 + rnd() * 9,
        l = 2.6 + rnd() * 2.4;
      cV[i] = [WIND.x * w, 1.6 + rnd() * 1.6, WIND.z * w, l, l, 13 + rnd() * 15];
    }
  }
  {
    const dx = wrap(city.x - cx),
      dz = wrap(city.z - cz);
    if (!state.sea && hypot(dx, dz) < 1700) {
      city.k = (city.k || 0) + dt * 75;
      while (city.k > 1) {
        city.k--;
        const a = rnd() * 6.283,
          R = sqrt(rnd()) * 640,
          wl = rnd() < 0.25,
          X = wl ? cos(a) * 600 : cos(a) * R,
          Z = wl ? sin(a) * 600 : sin(a) * R,
          i = state.sandNext++ % CN,
          x = cx + dx + X,
          z = cz + dz + Z,
          w = 6 + rnd() * 7,
          l = 4 + rnd() * 3;
        cP.set([x, city.y + (wl ? 51 : 2 + rnd() * 7), z], i * 3);
        cV[i] = [WIND.x * w, wl ? 0.5 : 1.4 + rnd() * 1.4, WIND.z * w, l, l, 15 + rnd() * 17];
      }
    }
  }
  for (let i = 0; i < CN; i++) {
    const v = cV[i];
    if (v[3] <= 0) {
      cA[i * 2] = 0;
      continue;
    }
    v[3] -= dt;
    const u = 1 - v[3] / v[4];
    v[1] -= dt * 1.1;
    cP[i * 3] += v[0] * dt;
    cP[i * 3 + 1] += v[1] * dt;
    cP[i * 3 + 2] += v[2] * dt;
    const D = hypot(cP[i * 3] - cx, cP[i * 3 + 2] - cz);
    cA[i * 2] = 0.17 * min(1, u * 7) * (1 - u) * ss(15, 70, D) * ss(2300, 1500, D);
    cA[i * 2 + 1] = v[5] * (1 + 2.4 * u);
  }
  (state.sea ? [] : devils).forEach((d, j) => {
    d.t -= dt;
    d.life -= dt;
    if (d.life <= 0) {
      if (d.t <= 0 || hypot(wrap(d.x - cx), wrap(d.z - cz)) > 5000) {
        for (let n = 0; n < 8; n++) {
          const a = rnd() * 6.3,
            R = 700 + rnd() * 1900,
            x = cx + cos(a) * R,
            z = cz + sin(a) * R,
            h = hAt(x, z);
          if (
            h > 6 &&
            at(ROCK, floor(x / CELL), floor(z / CELL)) < 0.02 &&
            hypot(...slope(x, z, 24)) < 0.22 &&
            hypot(wrap(x - station.x), wrap(z - station.z)) > 500
          ) {
            Object.assign(d, { x, z, H: 170 + rnd() * 190, L: 50 + rnd() * 40, life: 0, a: rnd() * 6 });
            d.life = d.L;
            break;
          }
        }
      }
      if (d.life <= 0) {
        d.t = max(d.t, 2);
        vA.fill(0, j * DVN * 2, (j + 1) * DVN * 2);
        return;
      }
      d.t = 14 + rnd() * 20 + d.life;
    }
    d.a += dt * 0.3;
    d.x += (WIND.x * 6 + cos(d.a) * 5) * dt;
    d.z += (WIND.z * 6 + sin(d.a * 1.3) * 5) * dt;
    const X = cx + wrap(d.x - cx),
      Z = cz + wrap(d.z - cz),
      g = gAt(X, Z),
      f = min(1, d.life / 8, (d.L - d.life) / 8);
    d.y = g;
    for (let i = 0; i < DVN; i++) {
      const q = vR[j * DVN + i],
        y = (q[0] + T * (0.05 + 0.05 * q[1])) % 1,
        rr = (3 + 20 * y ** 1.4) * (0.55 + 0.6 * q[2]),
        a = q[1] * 6.3 + (T * 7) / (1 + rr * 0.12) + y * 7,
        k = j * DVN + i,
        h = y * d.H * f;
      vP[k * 3] = X + cos(a) * rr + WIND.x * y * y * 46 + sin(T * 0.7 + y * 5) * 9 * y;
      vP[k * 3 + 1] = g + h + 1;
      vP[k * 3 + 2] = Z + sin(a) * rr + WIND.z * y * y * 46 + cos(T * 0.6 + y * 4) * 9 * y;
      vA[k * 2] = f * 0.2 * min(1, y * 14) * (1 - y) ** 0.7;
      vA[k * 2 + 1] = 13 + 38 * y;
    }
    const e = hypot(wrap(S.p.x - d.x), wrap(S.p.z - d.z)),
      n = f * ss(75, 15, e) * (S.p.y < g + d.H ? 1 : 0);
    if (n > 0 && !S.landed && state.playing) {
      S.v.y += 9 * n * dt;
      S.w.z += (calm ? 0.2 : 0.9) * n * sin(T * 5) * dt;
      S.w.y += 0.5 * n * dt;
    }
  });
  for (const a of [cG, vG]) a.attributes.position.needsUpdate = a.attributes.aA.needsUpdate = true;
}
