/* The rig Morrow: concrete legs, three work floors, a main deck with its buildings, and small things at human size */
import { PI, abs, cos, hypot, sin } from '../../core/util.js';
import {
  BLOCKS,
  BRACES,
  CELLAR,
  COLUMNS,
  CRANES,
  DERRICK,
  DY,
  FLARE,
  HX,
  HZ,
  LEG,
  MAIN,
  PROD,
  legR,
} from './plan.js';
import { ball, bar, boom, box, can, lattice, letters, rail, stairs, tank } from './kit.js';

export const C = {
  steel: [0.2, 0.21, 0.21],
  dark: [0.07, 0.075, 0.08],
  deck: [0.115, 0.135, 0.125],
  yellow: [0.5, 0.3, 0.06],
  red: [0.34, 0.075, 0.05],
  white: [0.62, 0.62, 0.58],
  cream: [0.46, 0.44, 0.37],
  grey: [0.34, 0.35, 0.35],
  conc: [0.36, 0.35, 0.32],
  orange: [0.66, 0.18, 0.04],
  blue: [0.05, 0.12, 0.2],
  line: [0.75, 0.75, 0.7],
  lamp: [5, 3.7, 2.1],
  beacon: [9, 1.1, 1.1],
};
let sd = 5;
const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
  pick = (a) => a[Math.floor(rn() * a.length)];
const free = (x, z, m) =>
  !BLOCKS.some((b) => b.y0 == DY && abs(x - b.x) < b.hx + m && abs(z - b.z) < b.hz + m) &&
  !CRANES.some((c) => hypot(x - c.x, z - c.z) < 9 + m);

/* s: steel, w: walls with windows, c: concrete, n: fine parts for close views */
export function rigParts() {
  sd = 5;
  const s = [],
    w = [],
    c = [],
    n = [];
  legs(s, c, n);
  floors(s, n);
  mainDeck(s, w, n);
  topside(s, n);
  return { s, w, c, n };
}
function legs(s, c, n) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = a * LEG.x,
        z = b * LEG.z;
      can(c, legR(0) + 1.3, legR(640), 672, x, -32, z, C.conc, 48);
      for (const y of [160, 270, 390, 510, 612]) {
        // ring platforms with rails, and the stair tower between them
        const r = legR(y) + 5;
        can(s, r, r, 1.2, x, y, z, C.steel, 40);
        for (let i = 0; i < 20; i++) {
          const t = (i * PI) / 10,
            v = ((i + 1) * PI) / 10;
          rail(n, x + cos(t) * r, z + sin(t) * r, x + cos(v) * r, z + sin(v) * r, y + 1.2, C.yellow, 3.4);
          if (i % 5 == 0) box(n, 0.7, 0.7, 0.7, x + cos(t) * r, y + 2.6, z + sin(t) * r, C.lamp);
        }
      }
      stairs(n, x + a * (legR(300) + 9), z, 160, 640, 11, 6, C.yellow, 0, 6);
      for (let y = 180; y < 640; y += 30)
        bar(s, [x + a * legR(y), y, z], [x + a * (legR(300) + 6), y, z], 0.5, C.steel);
      // pipes on the leg, with clamps
      for (let i = 0; i < 5; i++) {
        const t = (b > 0 ? 1 : -1) * (0.9 + i * 0.13) + (a > 0 ? 0 : PI),
          p = (y) => [x + cos(t) * (legR(y) + 2.4), y, z + sin(t) * (legR(y) + 2.4)];
        bar(s, p(20), p(642), 1.1, pick([C.red, C.grey, C.yellow, C.steel]), 10);
        for (let y = 60; y < 640; y += 40) {
          const q = p(y);
          box(s, 3.2, 1.2, 3.2, q[0], y, q[2], C.dark);
        }
      }
      // height marks in metres above the bed
      for (let y = 100; y < 600; y += 25)
        for (const e of [-1, 1])
          box(s, 10 - (y % 50 ? 5 : 0), 1.6, 1, x, y, z + e * (legR(y) + 0.2), y % 100 ? C.white : C.red);
      can(s, legR(630) + 6, legR(640) + 13, 16, x, 618, z, C.yellow, 40);
    }
  for (const [p, q, r] of BRACES) {
    bar(s, p, q, r, C.yellow, 20);
    const m = p.map((v, i) => (v + q[i]) / 2);
    ball(s, r * 1.5, ...m, C.yellow);
  }
  // drill pipes from the sea bed, held by three frames
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 4; k++)
      bar(s, [-37.5 + i * 7, -20, -10.5 + k * 7], [-37.5 + i * 7, 660, -10.5 + k * 7], 1.35, C.steel, 12);
  for (const y of [210, 340, 470, 590]) {
    for (let i = 0; i < 7; i++) box(s, 1, 4, 30, -41 + i * 7, y, 0, C.yellow);
    for (let i = 0; i < 5; i++) box(s, 44, 4, 1, -20, y, -14 + i * 7, C.yellow);
  }
}
function floors(s, n) {
  // deep girders under the lowest floor
  for (let z = -HZ; z <= HZ; z += 42) {
    box(s, HX * 2, 2.4, 2.2, 0, CELLAR - 1.2, z, C.yellow);
    box(s, HX * 2, 2, 2, 0, CELLAR - 13, z, C.yellow);
    for (let x = -HX, i = 0; x < HX - 1; x += 31, i++)
      bar(s, [x, CELLAR - (i % 2 ? 1 : 13), z], [x + 31, CELLAR - (i % 2 ? 13 : 1), z], 0.8, C.yellow, 6);
  }
  for (let x = -HX; x <= HX; x += 62) box(s, 2, 12, 1.6 + HZ * 2, x, CELLAR - 7, 0, C.dark);
  for (const y of [CELLAR, PROD, MAIN]) {
    box(s, HX * 2, 1.6, HZ * 2, 0, y + 0.8, 0, C.deck);
    for (const e of [-1, 1]) {
      box(s, HX * 2 + 1, 2.6, 0.8, 0, y + 0.7, e * HZ, C.yellow);
      box(s, 0.8, 2.6, HZ * 2 + 1, e * HX, y + 0.7, 0, C.yellow);
      rail(n, -HX, e * HZ, HX, e * HZ, y + 1.6, C.yellow);
      rail(n, e * HX, -HZ, e * HX, HZ, y + 1.6, C.yellow);
    }
    const top = y == MAIN ? DY - 3 : y + 24;
    // columns and wind braces round the edge
    for (const e of [-1, 1]) {
      for (let x = -HX, i = 0; x <= HX; x += 31, i++) {
        box(s, 1.8, top - y, 1.8, x, (y + top) / 2, e * (HZ - 1.4), C.yellow);
        if (i % 4 == 1) {
          bar(s, [x, y + 1, e * (HZ - 1.4)], [x + 31, top, e * (HZ - 1.4)], 0.6, C.yellow);
          bar(s, [x + 31, y + 1, e * (HZ - 1.4)], [x, top, e * (HZ - 1.4)], 0.6, C.yellow);
        }
      }
      for (let z = -HZ; z <= HZ; z += 42)
        box(s, 1.8, top - y, 1.8, e * (HX - 1.4), (y + top) / 2, z, C.yellow);
    }
    // plant on the open floors: tanks, pumps, coolers, cabinets
    for (const e of [-1, 1])
      for (let x = -HX + 22; x < HX - 20; x += 24 + rn() * 14) {
        const z = e * (HZ - 20 - rn() * 10),
          k = rn(),
          l = 14 + rn() * 6;
        if (k < 0.36) {
          const r = 3.4 + rn() * 3.4;
          tank(s, r, l, x, y + 3.4 + r, z, pick([C.white, C.cream, C.grey, C.red]));
          for (const q of [-1, 1]) box(s, 1.2, 4, r * 1.7, x + q * l * 0.35, y + 3, z, C.steel);
        } else if (k < 0.62) {
          box(s, l, 9 + rn() * 7, 13, x, y + 7, z, pick([C.cream, C.grey, C.blue, C.white]));
          for (let q = -2; q < 3; q++) box(n, 1.6, 4, 0.3, x + q * 2.8, y + 7, z + e * 6.7, C.dark);
        } else if (k < 0.8) {
          for (let q = -1; q < 2; q++) {
            can(s, 2.4, 2.4, 12 + rn() * 5, x + q * 6, y + 1.6, z, pick([C.white, C.yellow, C.grey]), 16);
            ball(s, 2.4, x + q * 6, y + 14, z, C.grey, 0.6);
          }
        } else
          for (let q = 0; q < 5; q++)
            tank(s, 1.1, l, x, y + 3.5 + q * 3.2, z, pick([C.red, C.grey, C.yellow]));
      }
    for (const e of [-1, 1])
      for (let z = -HZ + 40; z < HZ - 40; z += 30) {
        const x = e * (HX - 17);
        if (rn() < 0.5) tank(s, 5, 14, x, y + 9, z, pick([C.white, C.grey, C.cream]), PI / 2);
        else box(s, 13, 12, 15, x, y + 7.6, z, pick([C.cream, C.grey, C.blue]));
      }
    // long pipe runs with brackets
    for (const e of [-1, 1])
      for (let i = 0; i < 9; i++)
        bar(
          s,
          [-HX + 4, top - 4 - (i % 3) * 1.7, e * (HZ - 7 - Math.floor(i / 3) * 1.9)],
          [HX - 4, top - 4 - (i % 3) * 1.7, e * (HZ - 7 - Math.floor(i / 3) * 1.9)],
          0.4 + (i % 4) * 0.13,
          [C.red, C.grey, C.yellow, C.white, C.steel][i % 5],
          8,
        );
    for (let x = -HX + 12; x < HX; x += 15.5)
      for (const e of [-1, 1]) box(n, 0.8, 1, 0.8, x, y + 4.4, e * (HZ - 0.6), C.lamp);
    // stairs outside, between the floors
    for (const [x, z] of [
      [-150, HZ + 4],
      [90, HZ + 4],
      [-30, -HZ - 4],
      [200, -HZ - 4],
    ])
      stairs(n, x, z, y + 1.6, y == MAIN ? DY : y + 25.6, 11, 6, C.yellow);
  }
}
function mainDeck(s, w, n) {
  box(s, HX * 2, 3, HZ * 2, 0, DY - 1.5, 0, C.deck);
  for (const e of [-1, 1]) {
    box(s, HX * 2 + 1.5, 5, 1, 0, DY - 2.6, e * HZ, C.yellow);
    if (e > 0) box(s, 1, 5, HZ * 2 + 1.5, HX, DY - 2.6, 0, C.yellow);
  }
  box(s, 1, 5, 248, -HX, DY - 2.6, 86, C.yellow);
  rail(n, -HX, HZ, HX, HZ, DY, C.yellow);
  rail(n, HX, -HZ, HX, HZ, DY, C.yellow);
  rail(n, -HX, -38, -HX, HZ, DY, C.yellow);
  rail(n, -165, -HZ, HX, -HZ, DY, C.yellow);
  letters(s, 'MORROW', 13, 0, DY - 7, HZ + 1.4, 1, C.white);
  letters(s, 'MORROW', 13, 0, DY - 7, -HZ - 1.4, -1, C.white);

  // flight deck: part of it hangs over the sea on struts
  box(s, 120, 5, 164, -365, DY - 2.55, -120, C.dark);
  for (let z = -196; z < -40; z += 25) {
    bar(s, [-HX, CELLAR + 14, z], [-418, DY - 5, z], 1.5, C.yellow, 10);
    bar(s, [-HX, MAIN, z], [-364, DY - 5, z], 1, C.yellow, 8);
  }
  box(s, 252, 0.1, 162, -298, DY + 0.03, -120, C.dark);
  const y = DY + 0.12;
  for (const [r, t] of [
    [34, 1.6],
    [15, 1],
  ])
    for (let i = 0; i < 72; i++) {
      const a = (i * PI) / 36;
      box(s, r * 0.088, 0.06, t, -300 + cos(a) * r, y, -120 + sin(a) * r, C.line, -a + PI / 2);
    }
  for (const e of [-1, 1]) {
    box(s, 70, 0.06, 1, -300 + e * 70, y, -120, C.line);
    box(s, 1, 0.06, 40, -300, y, -120 + e * 56, C.line);
    box(s, 250, 0.06, 0.9, -298, y, -120 + e * 79, C.yellow);
    box(s, 0.9, 0.06, 158, -298 + e * 124.5, y, -120, C.yellow);
    for (let x = -422; x < -174; x += 8) box(n, 0.5, 0.35, 0.5, x, y + 0.1, -120 + e * 80.6, C.lamp);
    // safety net round the open edge
    box(n, 124, 0.12, 3.5, -363, DY - 1, -120 + e * 84.5, C.steel);
  }
  for (let z = -200; z < -40; z += 8) box(n, 0.5, 0.35, 0.5, -424, y + 0.1, z, C.lamp);

  for (const b of BLOCKS) {
    const g = /quarters|offices|bridge/.test(b.n) ? w : s,
      h = b.y1 - b.y0,
      col =
        { quarters: C.cream, offices: C.grey, bridge: C.white, power: C.grey, stores: C.cream }[b.n] ||
        C.steel;
    box(g, b.hx * 2, h, b.hz * 2, b.x, b.y0 + h / 2, b.z, col);
    for (const e of [-1, 1]) {
      rail(n, b.x - b.hx, b.z + e * b.hz, b.x + b.hx, b.z + e * b.hz, b.y1, C.yellow);
      rail(n, b.x + e * b.hx, b.z - b.hz, b.x + e * b.hx, b.z + b.hz, b.y1, C.yellow);
    }
    if (g == w && b.n != 'bridge') {
      // galleries on every second floor, doors, and outside stairs
      for (let f = 6.8; f < h - 1; f += 6.8)
        for (const e of [-1, 1]) {
          const x = b.x + e * (b.hx + 0.9);
          box(s, 1.8, 0.25, b.hz * 2, x, b.y0 + f, b.z, C.steel);
          rail(
            n,
            b.x + e * (b.hx + 1.8),
            b.z - b.hz,
            b.x + e * (b.hx + 1.8),
            b.z + b.hz,
            b.y0 + f,
            C.yellow,
            4,
          );
          for (let z = -b.hz + 9; z < b.hz; z += 24)
            box(n, 0.2, 2.1, 1.1, b.x + e * (b.hx + 0.1), b.y0 + f + 1.2, b.z + z, C.red);
        }
      for (const e of [-1, 1]) stairs(n, b.x, b.z + e * (b.hz + 3.4), b.y0, b.y1, 10, 5, C.yellow, 0, 3.4);
    }
    if (g == s)
      for (let x = -b.hx + 6; x < b.hx - 3; x += 11)
        for (const e of [-1, 1]) {
          // shutters, ducts and doors
          box(s, 6.5, h * 0.42, 0.7, b.x + x, b.y0 + h * 0.62, b.z + e * (b.hz + 0.3), C.dark);
          for (let q = 0; q < 6; q++)
            box(n, 6.5, 0.25, 0.5, b.x + x, b.y0 + h * (0.44 + q * 0.07), b.z + e * (b.hz + 0.8), C.steel);
          if (rn() < 0.4) box(n, 1.1, 2.1, 0.2, b.x + x + 4.5, b.y0 + 1.1, b.z + e * (b.hz + 0.1), C.red);
        }
    if (g == s) {
      // ribs, a walkway half way up, pipes on the walls, and fans on the roof
      const mid = b.y0 + h * 0.36;
      for (const e of [-1, 1]) {
        for (let x = -b.hx + 1; x < b.hx; x += 11)
          box(s, 0.7, h, 0.9, b.x + x, b.y0 + h / 2, b.z + e * (b.hz + 0.4), col);
        for (let z = -b.hz + 1; z < b.hz; z += 9) {
          box(s, 0.9, h, 0.7, b.x + e * (b.hx + 0.4), b.y0 + h / 2, b.z + z, col);
          if (rn() < 0.7)
            box(s, 0.7, h * 0.3, 6, b.x + e * (b.hx + 0.3), b.y0 + h * 0.66, b.z + z + 4.5, C.dark);
          if (rn() < 0.5) box(n, 0.2, 2.1, 1.1, b.x + e * (b.hx + 0.1), b.y0 + 1.1, b.z + z + 3, C.red);
        }
        box(s, b.hx * 2 + 4, 0.25, 2, b.x, mid, b.z + e * (b.hz + 1), C.steel);
        box(s, 2, 0.25, b.hz * 2 + 4, b.x + e * (b.hx + 1), mid, b.z, C.steel);
        rail(n, b.x - b.hx - 2, b.z + e * (b.hz + 2), b.x + b.hx + 2, b.z + e * (b.hz + 2), mid, C.yellow, 3);
        rail(n, b.x + e * (b.hx + 2), b.z - b.hz - 2, b.x + e * (b.hx + 2), b.z + b.hz + 2, mid, C.yellow, 3);
        stairs(n, b.x + b.hx * 0.6 * e, b.z + e * (b.hz + 5), b.y0, mid, 10, 5, C.yellow, 0, 3.6);
        for (let i = 0; i < 6; i++) {
          const x = b.x - b.hx + 4 + rn() * (b.hx * 2 - 8),
            r = 0.25 + rn() * 0.4;
          bar(
            s,
            [x, b.y0, b.z + e * (b.hz + 1.3)],
            [x, b.y1 + 1, b.z + e * (b.hz + 1.3)],
            r,
            pick([C.red, C.white, C.grey, C.yellow]),
            8,
          );
          const z = b.z - b.hz + 4 + rn() * (b.hz * 2 - 8);
          bar(
            s,
            [b.x + e * (b.hx + 1.3), b.y0, z],
            [b.x + e * (b.hx + 1.3), b.y1 + 1, z],
            r,
            pick([C.red, C.white, C.grey]),
            8,
          );
        }
      }
      if (b.n != 'drill floor')
        for (let x = -b.hx + 9; x < b.hx - 6; x += 13)
          for (const z of [-0.62, 0.62]) {
            if (COLUMNS.some(([X, Z, r]) => hypot(X - b.x - x, Z - b.z - z * b.hz) < r + 7)) continue;
            box(s, 9, 3, 9, b.x + x, b.y1 + 1.5, b.z + z * b.hz, C.white);
            can(s, 3.6, 3.6, 1.2, b.x + x, b.y1 + 3, b.z + z * b.hz, C.dark, 20);
            for (const a of [0, PI / 3, -PI / 3])
              box(n, 6.6, 0.1, 0.7, b.x + x, b.y1 + 4.3, b.z + z * b.hz, C.grey, a);
          }
    }
  }
}
function topside(s, n) {
  // drill tower
  const D = DERRICK;
  lattice(s, D.x, D.z, D.y0, D.y1, D.b, D.t, 15, 0.62, C.red, 1.5);
  for (let i = 1; i < 15; i += 2) {
    const y = D.y0 + (D.y1 - D.y0) * (i / 15),
      r = D.b + (D.t - D.b) * (i / 15) + 1.6;
    for (const e of [-1, 1]) {
      box(s, r * 2, 0.3, 1.6, D.x, y, D.z + e * r, C.steel);
      box(s, 1.6, 0.3, r * 2, D.x + e * r, y, D.z, C.steel);
      rail(n, D.x - r, D.z + e * (r + 0.8), D.x + r, D.z + e * (r + 0.8), y, C.yellow, 4);
      rail(n, D.x + e * (r + 0.8), D.z - r, D.x + e * (r + 0.8), D.z + r, y, C.yellow, 4);
      box(n, 0.9, 0.9, 0.9, D.x + e * r, y + 1.6, D.z + e * r, i % 4 == 1 ? C.beacon : C.lamp);
    }
  }
  box(s, 20, 5, 20, D.x, D.y1 + 2, D.z, C.yellow);
  box(s, 7, 6, 12, D.x, D.y1 + 7, D.z, C.steel);
  box(s, 1.8, 1.8, 1.8, D.x, D.y1 + 11, D.z, C.beacon);
  for (const e of [-3, -1, 1, 3]) bar(s, [D.x + e, D.y0 + 60, D.z], [D.x + e, D.y1, D.z], 0.12, C.dark, 4);
  box(s, 9, 12, 7, D.x, D.y0 + 56, D.z, C.yellow);
  bar(s, [D.x, D.y0, D.z], [D.x, D.y0 + 50, D.z], 0.5, C.grey, 8);
  for (let i = 0; i < 60; i++)
    bar(
      s,
      [D.x - 24 + (i % 12) * 1.3, D.y0, D.z - 22 + Math.floor(i / 12) * 1.3],
      [D.x - 22 + (i % 12) * 1.2, D.y0 + 86, D.z - 20 + Math.floor(i / 12) * 1.2],
      0.25,
      C.dark,
      5,
    );
  box(s, 15, 11, 9, D.x + 26, D.y0 + 5.5, D.z + 28, C.white);

  // process towers with ladders, platforms and hoops
  for (const [x, z, r, a, b] of COLUMNS) {
    const stack = x < -150;
    can(s, r, stack ? r * 0.8 : r, b - a, x, a, z, stack ? C.dark : pick([C.white, C.grey, C.cream]), 24);
    if (!stack) ball(s, r, x, b, z, C.grey, 0.5);
    for (let y = a + 14; y < b; y += 15) {
      can(s, r + 2, r + 2, 0.4, x, y, z, C.steel, 20);
      for (let i = 0; i < 12; i++) {
        const t = (i * PI) / 6,
          v = ((i + 1) * PI) / 6;
        rail(
          n,
          x + cos(t) * (r + 2),
          z + sin(t) * (r + 2),
          x + cos(v) * (r + 2),
          z + sin(v) * (r + 2),
          y + 0.4,
          C.yellow,
          3,
        );
      }
      box(n, 0.7, 0.7, 0.7, x + r + 1.6, y + 2.2, z, C.lamp);
    }
    bar(s, [x + r + 1, a, z - 1], [x + r + 1, b, z - 1], 0.5, C.red, 8);
    for (let y = a; y < b; y += 0.9) box(n, 0.08, 0.08, 0.7, x - r - 0.4, y, z, C.yellow);
  }
  // pipe bridge along the middle of the deck
  for (let x = -150; x <= 270; x += 21) {
    box(s, 1, 22, 1, x, DY + 11, 70, C.yellow);
    box(s, 1, 22, 1, x, DY + 11, 92, C.yellow);
    for (const h of [9, 15, 21.5]) box(s, 1, 1, 23, x, DY + h, 81, C.yellow);
  }
  for (let i = 0; i < 27; i++) {
    const y = DY + [10, 16, 22.5][i % 3],
      z = 72 + Math.floor(i / 3) * 2.3;
    bar(
      s,
      [-152, y, z],
      [272, y, z],
      0.45 + ((i * 7) % 5) * 0.12,
      [C.grey, C.red, C.white, C.yellow, C.steel][i % 5],
      8,
    );
    if (i % 4 == 0) {
      const x = -120 + ((i * 53) % 340);
      bar(s, [x, y, z], [x, y, 108], 0.6, C.grey, 8);
    }
  }
  // cranes: the fixed part
  for (const c of CRANES) {
    can(s, 5, 4.2, c.y - DY, c.x, DY, c.z, C.yellow, 20);
    can(s, 7, 7, 1.4, c.x, c.y - 5, c.z, C.steel, 24);
  }
  // flare boom
  boom(s, FLARE.a, FLARE.b, 7, 18, 0.5, C.red);
  bar(s, FLARE.a, FLARE.b, 1.2, C.steel, 10);
  can(s, 2.2, 3.4, 9, FLARE.b[0], FLARE.b[1] - 3, FLARE.b[2], C.dark, 14);
  // helicopter deck on struts, dishes and masts on the quarters
  box(s, 60, 1.6, 60, 262, 803.2, -178, C.dark);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      bar(s, [262 + a * 26, 802, -178 + b * 26], [262 + a * 20, 789, -178 + b * 9 + 4], 0.8, C.yellow, 8);
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24;
    box(s, 2.7, 0.06, 0.9, 262 + cos(a) * 20, 804.06, -178 + sin(a) * 20, C.line, -a + PI / 2);
  }
  for (const e of [-1, 1]) {
    box(s, 1.6, 0.06, 13, 262 + e * 4.5, 804.06, -178, C.line);
    box(n, 60, 0.1, 3, 262, 803, -178 + e * 31.4, C.steel);
    box(n, 3, 0.1, 60, 262 + e * 31.4, 803, -178, C.steel);
  }
  box(s, 9, 0.06, 1.6, 262, 804.06, -178, C.line);
  lattice(s, 262, 10, 790, 846, 3, 1, 9, 0.16, C.red, 0.3);
  box(s, 1.2, 1.2, 1.2, 262, 847, 10, C.beacon);
  ball(s, 7, 228, 820, -44, C.white);
  ball(s, 4.4, 228, 817, 4, C.white);
  for (const z of [-140, -100, -60, 20]) box(s, 20, 6, 14, 270, 793, z, C.grey);

  // lifeboats on both long sides
  for (let i = 0; i < 9; i++)
    for (const e of [-1, 1]) {
      const x = 40 + i * 28,
        z = e * (HZ + 5);
      tank(s, 2, 8, x, DY - 9, z, C.orange);
      box(s, 5, 1.6, 2.4, x, DY - 6.8, z, C.orange);
      for (const k of [-4, 4]) {
        bar(s, [x + k, DY - 1, e * HZ], [x + k, DY - 2.5, z], 0.3, C.white, 6);
        bar(s, [x + k, DY - 2.5, z], [x + k, DY - 7, z], 0.08, C.dark, 4);
      }
    }
  // containers: 6 m boxes, the size of a small truck
  const cols = [C.red, C.blue, C.orange, C.grey, C.white, [0.08, 0.2, 0.12]];
  for (const [x0, z0, nx, nz] of [
    [-150, -110, 9, 7],
    [40, -150, 8, 5],
    [60, 10, 8, 6],
    [-150, 20, 7, 4],
  ])
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const x = x0 + i * 7.4,
          z = z0 + k * 3.6 + (k % 2 ? 0.4 : 0);
        if (!free(x, z, 5) || rn() < 0.16) continue;
        const h = 1 + Math.floor(rn() * 3.4);
        for (let q = 0; q < h; q++) {
          box(s, 6.06, 2.6, 2.44, x, DY + 1.3 + q * 2.62, z, pick(cols));
          for (let r = -4; r < 5; r++)
            box(n, 0.12, 2.2, 0.08, x + r * 0.65, DY + 1.3 + q * 2.62, z - 1.26, C.dark);
        }
      }
  // racks of drill pipe
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 90; i++)
      bar(
        s,
        [-140 + k * 34, DY + 0.8 + Math.floor(i / 18) * 0.62, -60 + (i % 18) * 0.66],
        [-112 + k * 34, DY + 0.8 + Math.floor(i / 18) * 0.62, -60 + (i % 18) * 0.66],
        0.28,
        i % 7 ? C.steel : C.dark,
        6,
      );
  // painted walkways on the deck
  for (const z of [-196, -34, 58, 196])
    for (const e of [-1.6, 1.6]) box(s, 440, 0.05, 0.25, 75, DY + 0.03, z + e, C.yellow);
  for (const x of [-90, 98])
    for (const e of [-1.6, 1.6]) box(s, 0.25, 0.05, 150, x + e, DY + 0.03, -118, C.yellow);
  // lamp posts, vents, trucks and the crew: a person is 1.8 m
  for (let x = -150; x < 300; x += 38)
    for (const z of [-198, -30, 60, 200]) {
      if (!free(x, z, 2)) continue;
      box(s, 0.35, 13, 0.35, x, DY + 6.5, z, C.steel);
      box(s, 2.6, 0.7, 1.2, x, DY + 13, z, C.lamp);
    }
  const man = (x, y, z) => {
    const c = pick([C.orange, C.orange, C.yellow, C.blue]);
    box(n, 0.32, 0.85, 0.3, x, y + 0.42, z, C.blue);
    box(n, 0.52, 0.66, 0.32, x, y + 1.15, z, c);
    ball(n, 0.17, x, y + 1.64, z, C.yellow);
  };
  for (let i = 0; i < 150; i++) {
    const x = -165 + rn() * 460,
      z = -200 + rn() * 400;
    if (free(x, z, 1.5) && !(x < -90 && z > -62 && z < -46)) man(x, DY, z);
  }
  for (let i = 0; i < 14; i++) man(-172 + rn() * 5, DY, -190 + rn() * 140);
  for (let i = 0; i < 90; i++)
    man(-HX + rn() * HX * 2, pick([CELLAR, PROD, MAIN]) + 1.6, (rn() < 0.5 ? -1 : 1) * (HZ - 3 - rn() * 2));
  for (let i = 0; i < 16; i++) {
    const x = -160 + rn() * 440,
      z = -190 + rn() * 240;
    if (!free(x, z, 4)) continue;
    box(n, 3.4, 1.1, 1.7, x, DY + 0.9, z, C.yellow);
    box(n, 1.3, 1.3, 1.5, x - 0.8, DY + 2, z, C.dark);
    box(n, 0.15, 2.8, 1.2, x + 1.8, DY + 1.6, z, C.steel);
  }
  for (let i = 0; i < 70; i++) {
    const x = -160 + rn() * 450,
      z = -200 + rn() * 400;
    if (free(x, z, 3)) box(s, 1.5 + rn() * 4, 1 + rn() * 3, 1.5 + rn() * 3, x, DY + 1, z, pick(cols));
  }
}
/* The part of a crane that turns, with the boom along +x and the turning point at 0 */
export function craneParts(l, el) {
  const s = [],
    e = [cos(el) * l, sin(el) * l, 0],
    top = [-9, 24, 0];
  box(s, 17, 9, 10, -4, 3, 0, C.yellow);
  box(s, 6, 6, 5, 6, 3, 7, C.white);
  box(s, 6.1, 2.6, 5.1, 6.3, 4.2, 7, C.dark);
  box(s, 8, 7, 12, -14, 3, 0, C.dark);
  boom(s, [6, 3, 0], e, 3, 16, 0.24, C.yellow);
  for (const z of [-4, 4]) {
    bar(s, [2, 7, z], [top[0], top[1], z * 0.4], 0.5, C.yellow, 8);
    bar(s, [-14, 6, z], [top[0], top[1], z * 0.4], 0.4, C.yellow, 8);
    bar(s, [top[0], top[1], z * 0.4], [e[0], e[1] + 1, z * 0.3], 0.16, C.dark, 5);
  }
  box(s, 1.5, 1.5, 1.5, e[0], e[1] + 3, 0, C.beacon);
  const d = 52;
  for (const z of [-0.7, 0.7]) bar(s, [e[0], e[1], z], [e[0], e[1] - d, z], 0.12, C.dark, 4);
  box(s, 2.4, 4, 2.4, e[0], e[1] - d - 2, 0, C.yellow);
  bar(s, [e[0], e[1] - d - 4, 0], [e[0], e[1] - d - 9, 0], 0.35, C.dark, 6);
  return s;
}
