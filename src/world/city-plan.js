/* Where the buildings of Meridane stand */
import { PI, abs, cos, hypot, lerp, min, sin } from '../core/util.js';
import { WIND } from '../core/state.js';
import { city, plan, solids } from './terrain.js';

/* Meridane, a round city: four gate arches, avenues on the axes, towers falling away from a central plaza */
export function cityPlan() {
  let sd = 91;
  const q = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  const add = (R, th, w, h, ty) =>
    plan.push({
      x: cos(th) * R,
      z: sin(th) * R,
      w,
      h,
      ty,
      a: ty == 0 || ty == 2 || ty == 3 ? Math.atan2(WIND.z, -WIND.x) : -th,
      c: q(),
    });
  for (let g = 0; g < 4; g++) {
    const e = PI / 4 + (g * PI) / 2;
    add(215, e - 0.36, 33, 118 + g * 9, 3);
    add(215, e + 0.36, 33, 158 - g * 8, 3);
    add(478, e, 42, 112 + g * 7, 3);
    for (const u of [-78, 78])
      for (const R of [592, 612]) {
        const c = [1, 0, -1, 0][g],
          d = [0, 1, 0, -1][g];
        plan.push({ x: c * R - d * u, z: d * R + c * u, w: 19, h: 150, ty: 9, a: 0, c: 0 });
      }
  }
  for (let g = 0; g < 4; g++)
    for (const [R, o] of [
      [300, 0.62],
      [395, -0.42],
      [405, 0.33],
      [535, 0.16],
    ])
      add(R, PI / 4 + (g * PI) / 2 + o, R > 500 ? 17 : 21, 9, 5);
  const fit = (x, z, w, k) => plan.every((b) => hypot(b.x - x, b.z - z) > (b.w + w) * k);
  for (let k = 0, n = 0; k < 5000 && n < 270; k++) {
    const R = 158 + q() * 412,
      th = q() * 2 * PI,
      x = cos(th) * R,
      z = sin(th) * R,
      w = 9 + q() * 13,
      f = (R - 158) / 412,
      t = q(),
      ty = t < 0.36 ? 0 : t < 0.74 ? 1 : 2;
    if (min(abs(x), abs(z)) < 44 + w || abs(R - 338) < 15 + w || R > 574 - w || !fit(x, z, w, 1)) continue;
    add(
      R,
      th,
      w,
      ty == 2 ? w * (1 + q() * 0.7) : lerp(128, 34, f ** 0.7) * (0.5 + q() * 0.7) * (ty ? 0.7 : 1),
      ty,
    );
    n++;
  }
  for (let k = 0, n = 0; k < 12000 && n < 760; k++) {
    const R = 150 + q() * 430,
      th = q() * 2 * PI,
      x = cos(th) * R,
      z = sin(th) * R,
      w = 5 + q() * 4.5;
    if (min(abs(x), abs(z)) < 38 + w || abs(R - 338) < 9 + w || R > 584 - w || !fit(x, z, w, 0.9)) continue;
    add(R, th, w, 5 + q() * q() * 13, 4);
    n++;
  }
  const S = (x, z, r, y, b) =>
    solids.push({
      x: city.x + x,
      z: city.z + z,
      r,
      y: city.y + y,
      b: b === undefined ? undefined : city.y + b,
      m: 'You hit a building in Meridane',
    });
  for (const b of plan) S(b.x, b.z, b.w, b.h + 3);
  for (let k = 0; k < 280; k++) {
    const a = (k * PI) / 140,
      x = cos(a) * 600,
      z = sin(a) * 600;
    if (min(abs(x), abs(z)) > 66) S(x, z, 10, 52);
  }
  for (let g = 0; g < 4; g++) {
    const c = [1, 0, -1, 0][g],
      d = [0, 1, 0, -1][g];
    for (const R of [262, 430])
      for (let k = -5; k <= 5; k++) S(c * R + d * k * 9, d * R + c * k * 9, 5.5, 90, 78);
    for (let k = -4; k <= 4; k++)
      for (const R of [590, 612]) S(c * R - d * k * 14, d * R + c * k * 14, 10, 141, 115);
    const e = PI / 4 + (g * PI) / 2;
    for (let k = 0; k <= 16; k++) {
      const t = k / 16,
        R = lerp(124, 30, t ** 0.7);
      S(cos(e) * R, sin(e) * R, 5.5, t * 262 + 11, t * 262 - 11);
    }
  }
  for (let k = 0; k < 14; k++) S(cos(k * 0.449) * 30, sin(k * 0.449) * 30, 6, 270, 252);
  S(0, 0, 4, 336, 268);
}
