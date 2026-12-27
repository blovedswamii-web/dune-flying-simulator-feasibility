/* The architecture of Meridane. Landmarks are drawn one by one; houses follow the rules of their district */
import { PI, abs, cos, floor, hypot, lerp, max, min, sin } from '../../core/util.js';
import { ROCK, CELL, at as cellAt, city } from '../terrain.js';
import { C, M, at, box, cyl, pipe, vault } from './kit.js';
import { END, free, gy, inside, pads, roadD, rw, wall } from './layout.js';

let sd = 71;
export const q = () => {
  sd = (sd * 16807) % 2147483647;
  return sd / 2147483647;
};
const mixC = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)),
  dim = (a, k) => a.map((v) => v * k),
  S = { s: 1 },
  D = { det: 1 };
const low = (x, z, r) => min(gy(x, z), gy(x + r, z), gy(x - r, z), gy(x, z + r), gy(x, z - r)),
  high = (x, z, r) => max(gy(x, z), gy(x + r, z), gy(x - r, z), gy(x, z + r), gy(x, z - r));
export const stacks = []; // chimneys that give off dust: local x, y, z

/* ---------- landing pads ---------- */
export function pad(x, z, r, y, o = {}) {
  const top = y ?? high(x, z, r) + 1.7;
  at(x, z, o.a || 0, top);
  cyl(0, -14, 0, r + 4, r + 2, 13.4, C.conc, M.mass, 32);
  cyl(0, -0.6, 0, r - 3, r - 3, 0.4, [0.1, 0.09, 0.085], M.paint, 32);
  for (let k = 0; k < 40; k++) {
    // a broken ring, and a bar across: Tevaar's landing mark
    if (k % 5 == 4) continue;
    const a = (k * PI) / 20;
    at(x + cos(a) * r * 0.66, z + sin(a) * r * 0.66, -a, top);
    box(0, -0.3, 0, 0.7, r * 0.05, 0.36, C.white, M.paint, D);
  }
  at(x, z, o.a || 0, top);
  box(0, -0.3, 0, r * 0.3, 0.8, 0.38, C.white, M.paint, D);
  for (const s of [-1, 1]) box(s * r * 0.3, -0.3, 0, 0.8, r * 0.15, 0.38, C.white, M.paint, D);
  for (let k = 0; k < 16; k++) {
    const a = (k * PI) / 8;
    box(
      cos(a) * (r - 0.4),
      0,
      sin(a) * (r - 0.4),
      0.35,
      0.35,
      0.35,
      k % 4 ? C.lamp : C.amb,
      k % 4 ? M.lamp : M.amber,
      D,
    );
  }
  pads.push({ x: city.x + x, z: city.z + z, y: top, r: r + 1 });
  if (o.gear) {
    // fuel post, cargo and a service crane
    const a = o.gear;
    at(x + cos(a) * (r + 12), z + sin(a) * (r + 12), -a, gy(x + cos(a) * (r + 12), z + sin(a) * (r + 12)));
    box(0, -2, -9, 2.2, 1.6, 5, C.steel, M.metal, { s: 1, det: 1 });
    pipe([0, 1, -9], [-10, 1.2, -4], 0.25, C.dark, M.metal, 5, D);
    box(0, -2, 6, 0.9, 0.9, 15, C.rust, M.metal, { s: 1, det: 1, t: 0.7 });
    box(-5, 12, 6, 7, 0.6, 1, C.rust, M.metal, D);
    for (let k = 0; k < 7; k++)
      box(
        6 + (k % 3) * 3.4,
        k > 5 ? 2.6 : -0.4,
        -2 + floor(k / 3) * 7,
        1.4,
        3,
        3,
        [C.rust, C.steel, C.ochre][k % 3],
        M.metal,
        D,
      );
  }
}
/* ---------- walls that fall back in terraces ---------- */
/* One tier: battered wall, a deep shaded gallery, a heavy cap, and fins that carry it */
function tier(x, y, z, w, d, h, col, o = {}) {
  const cap = min(6, h * 0.16),
    gal = o.gal ?? min(7, h * 0.18),
    t = o.t ?? 0.95,
    b = h - cap - gal,
    m = o.m ?? M.mass;
  box(x, y, z, w, d, b, col, m, { s: 1, t });
  box(x, y + b, z, w * t - 3.5, d * t - 3.5, gal, C.dark, M.dark, S);
  box(x, y + b + gal, z, w * t + 0.6, d * t + 0.6, cap, mixC(col, C.lime, 0.35), M.mass, { s: 1, bot: 1 });
  const st = o.fin ?? 26;
  if (!st) return;
  for (const s of [-1, 1]) {
    const n = max(1, floor((2 * w) / st)),
      k2 = max(1, floor((2 * d) / st));
    for (let k = 0; k < n; k++) {
      const X = ((k + 0.5) / n - 0.5) * 2 * w * 0.96;
      box(x + X, y, z + s * (d - 0.5), 2.1, 3.2, h - cap, col, M.mass, { t: 0.72, u: 0.42 });
    }
    for (let k = 0; k < k2; k++) {
      const Z = ((k + 0.5) / k2 - 0.5) * 2 * d * 0.96;
      if (o.gap && s > 0 && abs(Z) < o.gap) continue;
      box(x + s * (w - 0.5), y, z + Z, 3.2, 2.1, h - cap, col, M.mass, { t: 0.42, u: 0.72 });
    }
  }
}
/* A door that is as deep as a room: stepped frames around darkness. It faces +x */
function portal(x, y, z, w, h, col) {
  for (let k = 0; k < 4; k++) {
    const g = w + 3.5 + k * 3.2,
      H = h + 4 + k * 4.4,
      X = x - k * 2.6 + 6;
    for (const s of [-1, 1]) box(X, y, z + s * g, 1.6, 1.9, H, mixC(col, C.lime, 0.12 * k), M.mass);
    box(X, y + H, z, 1.6, g + 1.9, 3.6, mixC(col, C.lime, 0.12 * k), M.mass, { bot: 1 });
  }
  box(x + 0.6, y, z, 0.8, w, h, C.dark, M.dark);
  box(x + 1.6, y + h * 0.985, z, 0.3, w * 0.7, 0.5, C.lamp, M.lamp, { det: 1, bot: 1 });
}
/* ---------- citadel ---------- */
export function citadel() {
  const X = -820,
    base = low(X, 0, 380) - 4,
    y0 = city.y - base,
    col = [0.4, 0.325, 0.245],
    dk = mixC(col, C.brown, 0.45);
  at(X, 0, 0, base);
  // three great steps, 1,200 m long
  tier(0, 0, 0, 380, 600, y0 + 40, dk, { fin: 40, t: 0.985, gal: 5, gap: 72 });
  const y1 = y0 + 40;
  tier(-10, y1, 0, 300, 500, 46, col, { fin: 34, t: 0.96, gap: 64 });
  const y2 = y1 + 46;
  tier(-30, y2, 0, 226, 392, 48, mixC(col, C.sand, 0.3), { fin: 30, t: 0.95, gap: 52 });
  const y3 = y2 + 48;
  tier(-46, y3, 0, 158, 268, 38, col, { fin: 26, t: 0.95, gap: 46 });
  const y4 = y3 + 38;
  // the crown: two leaning masses with a cleft between them, and a hall that hangs in the gap
  for (const s of [-1, 1]) {
    box(-52, y4, s * 128, 112, 94, 88, mixC(col, C.lime, 0.2), M.slit, { s: 1, t: 0.74, u: 0.66 });
    box(-52, y4 + 88, s * 128, 86, 65, 6, C.lime, M.mass, { s: 1, t: 0.97 });
    box(-52, y4 + 94, s * 120, 60, 40, 24, dk, M.mass, { s: 1, t: 0.8, sl: 5 });
    for (let k = -4; k <= 4; k++) box(-52 + k * 23, y4, s * 219, 3, 9, 84, col, M.mass, { t: 0.8, u: 0.2 });
    for (const e of [-1, 1]) box(-52 + e * 108, y4, s * 128, 9, 46, 70, dk, M.mass, { t: 0.25, u: 0.9 });
    // blade towers at the shoulders
    box(-52, y4 + 94, s * 128, 9, 26, 62, col, M.mass, { s: 1, t: 0.5, u: 0.5 });
    box(-52, y4 + 156, s * 128, 1.2, 1.2, 2, C.amb, M.amber);
  }
  box(-52, y4 + 34, 0, 66, 44, 26, C.bas, M.basalt, { s: 1, t: 0.94, u: 1, bot: 1 });
  box(-52, y4 + 44, 0, 66.6, 44, 3, C.lamp, M.lamp, { det: 1, t: 0.995, u: 1 });
  box(-52, y4 - 0.5, 0, 100, 36, 1, C.dark, M.dark);
  // the front: a gate hall between two pylons, above the great stair
  for (const s of [-1, 1]) {
    box(372, y0, s * 88, 36, 26, 112, dk, M.mass, { s: 1, t: 0.7, u: 0.74 });
    box(372, y0 + 112, s * 88, 27, 21, 5, C.lime, M.mass, S);
    for (const e of [-0.5, 0.5])
      box(405, y0, s * 88 + e * 26, 3, 2.4, 108, col, M.mass, { t: 0.4, u: 0.8, e: -8.6 });
    box(400.5, y0 + 26, s * 88, 1.2, 1.1, 66, C.dark, M.dark, { e: -5 });
    box(300, y1, s * 88, 40, 22, 60, dk, M.mass, { s: 1, t: 0.9 });
  }
  box(330, y1 + 60, 0, 34, 70, 14, C.bas, M.basalt, { s: 1, bot: 1 });
  box(364.4, y1 + 65, 0, 0.6, 58, 1.4, C.lamp, M.lamp, D);
  portal(290, y1, 0, 25, 34, col);
  portal(196, y2, 0, 18, 30, col);
  // stair: 26 steps of 1.6 m, 120 m wide, with walls that carry lamps
  at(-440, 0, 0, city.y);
  for (let k = 0; k < 26; k++)
    box(
      (205 - k * 7.9) / 2 + 2,
      -6,
      0,
      (205 - k * 7.9) / 2,
      60,
      6 + (k + 1) * (40 / 26),
      dim(C.lime, 0.86 + 0.1 * (k % 2)),
      M.mass,
      S,
    );
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++)
      box(100 - k * 20 + 20, -6, s * 67, 88 - k * 20 + 20, 7, 18 + k * 8.6, dk, M.mass, S);
    for (let k = 0; k < 5; k++) box(196 - k * 40, 12 + k * 8.6, s * 67, 1, 1, 1.2, C.lamp, M.lamp, D);
  }
  // administrative towers along both flanks
  [-250, -120, 20, 150].forEach((x, i) => {
    for (const s of [-1, 1]) {
      const h = 150 + ((i * 37 + (s + 1) * 11) % 46);
      at(X + x, s * 446, 0, base + y1 + 46);
      box(0, -46, 0, 27, 22, h, i % 2 ? col : dk, M.slit, { s: 1, t: 0.66, u: 0.62 });
      box(0, h - 46, 0, 16, 12, 8, C.dark, M.dark);
      box(0, h - 38, 0, 19.5, 15.5, 5, C.lime, M.mass, { s: 1, bot: 1 });
      box(0, h - 33, 0, 7, 11, 16, dk, M.mass, { s: 1, t: 0.7, sl: 3 });
      box(24, -46, 0, 6, 3, h * 0.7, col, M.mass, { t: 0.2 });
    }
  });
  // raised courts with low halls, and three landing decks on the terraces
  for (const s of [-1, 1])
    for (let k = 0; k < 5; k++) {
      at(X - 290 + k * 128, s * 548, 0, base + y1);
      if (k != 3) {
        box(0, 0, 0, 34, 17, 13, k % 2 ? col : C.lime, M.slit, { s: 1, t: 0.94 });
        box(0, 13, 0, 27, 11, 5, dk, M.mass, { s: 1, t: 0.9 });
      }
      box(64, 0, 0, 2, 26, 9, col, M.mass, S);
    }
  pad(X + 94, 548, 29, base + y1 + 1.2);
  pad(X + 94, -548, 29, base + y1 + 1.2);
  pad(X + 330, 330, 27, base + y1 + 1.2);
  at(X + 330, -330, 0, base + y1);
  box(0, 0, 0, 20, 60, 16, C.lime, M.slit, { s: 1, t: 0.92 });
  // causeway from the back of the citadel into the mountain
  const r = 2230,
    ye = gy(-r, 0) + 24;
  for (let k = 0; k < 12; k++) {
    const x = -1215 - ((r - 1215) * (k + 0.5)) / 12,
      y = lerp(base + y1, ye, (k + 0.5) / 12);
    at(x, 0, 0, y);
    box(0, -90, 0, 44, 19, 88, dk, M.mass, { s: 1, u: 0.7 });
    box(0, -2, 0, 44, 21, 5, col, M.mass, S);
    box(0, -90, 0, 5, 27, 86, col, M.mass, { t: 0.5, u: 0.6 });
  }
}
/* ---------- state buildings around the plaza ---------- */
function hall(x, z, a, w, d, h, kind) {
  at(x, z, a, low(x, z, max(w, d)) - 1);
  const col = [mixC(C.conc, C.ochre, 0.3), C.conc, mixC(C.conc, C.lime, 0.4)][kind % 3];
  if (kind == 0) {
    // stepped mass
    tier(0, 0, 0, w, d, h * 0.45, col, { fin: 22, gap: 15 });
    tier(-w * 0.12, h * 0.45, 0, w * 0.72, d * 0.74, h * 0.32, mixC(col, C.lime, 0.2), { fin: 20 });
    tier(-w * 0.2, h * 0.77, 0, w * 0.42, d * 0.44, h * 0.23, col, { fin: 0 });
    portal(w, 0, 0, 9, h * 0.24, col);
  } else if (kind == 1) {
    // leaning slab on a plinth, split by one line of light
    box(0, 0, 0, w * 1.05, d * 1.05, 9, C.bas, M.basalt, { s: 1, t: 0.97 });
    for (const s of [-1, 1])
      box(0, 9, s * d * 0.5, w * 0.84, d * 0.45, h, col, M.slit, { s: 1, t: 0.6, u: 0.86, e: -w * 0.16 });
    box(-w * 0.08, 9, 0, w * 0.6, d * 0.08, h * 0.9, C.dark, M.dark, { t: 0.6, e: -w * 0.14 });
    box(-w * 0.04, 14, 0, w * 0.7, 0.5, h * 0.72, C.lamp, M.lamp, { t: 0.6, e: -w * 0.1 });
    for (let k = -3; k <= 3; k++)
      k && box(w * 0.86, 0, k * d * 0.27, 7, 2, h * 0.62, col, M.mass, { t: 0.3, e: -8 });
    portal(w * 0.98, 0, 0, 8, 16, col);
  } else {
    // a drum fortress: heavy ribs around a sunken court
    cyl(0, 0, 0, w, w * 0.88, h * 0.62, col, M.mass, 20, { s: 1 });
    cyl(0, h * 0.62, 0, w * 0.8, w * 0.78, 6, C.dark, M.dark, 20);
    cyl(0, h * 0.62 + 6, 0, w * 0.92, w * 0.9, 6, C.lime, M.mass, 20, { s: 1 });
    cyl(0, h * 0.62 + 12, 0, w * 0.5, w * 0.38, h * 0.3, col, M.slit, 12, { s: 1 });
    for (let k = 0; k < 20; k++) {
      const t = (k * PI) / 10;
      at(x + cos(t) * w, z + sin(t) * w, -t, low(x, z, w) - 1);
      box(0, 0, 0, 7, 2.4, h * 0.6, mixC(col, C.brown, 0.3), M.mass, { t: 0.35, e: -4 });
    }
    at(x + cos(-a) * w * 0.97, z + sin(-a) * w * 0.97, a, low(x, z, w) - 1);
    portal(0, 0, 0, 8, 15, col);
  }
}
export function stateQuarter() {
  const L = [
    [0.62, 345, 50, 58, 92, 0],
    [1.12, 330, 40, 52, 120, 1],
    [1.62, 345, 54, 54, 78, 2],
    [2.12, 330, 46, 50, 104, 0],
  ];
  for (const s of [-1, 1])
    L.forEach(([t, R, w, d, h, k], i) => {
      if (abs(t - 1.5708) < 0.2) t += 0.12; // leave the north and south roads open
      const x = cos(t) * R,
        z = s * sin(t) * R;
      hall(x, z, Math.atan2(z, -x), w, d, h * (s > 0 ? 1 : 0.88) + i, s > 0 ? k : (k + 1) % 3);
    });
  // plaza: a paved octagon, low guard walls, lamps and a tall pair of steles at the avenue
  for (let k = 0; k < 28; k++) {
    const t = ((k + 0.5) / 28) * 2 * PI,
      x = cos(t) * 236,
      z = sin(t) * 236;
    if (x < -120 || roadD(x, z) < 12 || abs(z) < 62) continue;
    at(x, z, -t, gy(x, z));
    box(0, -3, 0, 3.5, 22, 9, C.conc, M.mass, { s: 1, t: 0.6 });
    box(-3.4, 1.4, 0, 0.2, 12, 0.4, C.lamp, M.lamp, D);
  }
  for (const s of [-1, 1]) {
    at(262, s * 66, 0, gy(262, s * 66));
    box(0, -4, 0, 9, 7, 92, C.bas, M.basalt, { s: 1, t: 0.55, u: 0.4 });
    box(0, 88, 0, 1, 1, 1.6, C.amb, M.amber);
  }
  for (let x = 330; x < 1640; x += 74)
    for (const s of [-1, 1]) {
      if (roadD(x, s * 62) < 8) continue;
      at(x, s * 54, 0, gy(x, s * 54));
      box(0, -3, 0, 3.4, 3.4, 15, C.conc, M.mass, { s: 1, t: 0.6 });
      box(0, 12, 0, 1.4, 1.4, 1.4, C.lamp, M.lamp, D);
    }
}
/* ---------- houses ---------- */
const PAL = [
  C.sand,
  C.ochre,
  C.brown,
  C.lime,
  C.conc,
  mixC(C.sand, C.ivory, 0.5),
  mixC(C.ochre, C.brown, 0.5),
  C.sand,
];
function house(x, z, a, w, d, h, tone, age) {
  const g = low(x, z, max(w, d)) - 1.5,
    col = dim(mixC(PAL[floor(tone * 7.99)], C.brown, age * 0.35), 0.86 + q() * 0.26),
    u = floor(q() * 40) * 37 * 0.1,
    t = 0.9 + q() * 0.08;
  at(x, z, a, g, u);
  box(0, 0, 0, w, d, h + 1.5, col, M.house, { s: 1, t });
  const W = w * t,
    E = d * t,
    H = h + 1.5,
    rim = q() < 0.35 ? C.lime : mixC(col, C.lime, 0.25);
  // parapet and roof terrace
  box(0, H, 0, W + 0.12, E + 0.12, 1, rim, M.mass, D);
  box(0, H + 1, 0, W - 0.7, E - 0.7, 0.03, dim(col, 0.62), M.mass, D);
  let k = q();
  if (k < 0.42) {
    // a room on the roof, sometimes with its own shade
    const e = 0.34 + q() * 0.25,
      s = q() < 0.5 ? 1 : -1;
    box(
      s * W * (0.95 - e),
      H,
      (q() - 0.5) * E * 0.6,
      W * e,
      E * 0.45,
      3.4 + (q() < 0.3 ? 3.3 : 0),
      dim(col, 1.06),
      M.house,
      { s: 1, t: 0.96 },
    );
    if (q() < 0.5)
      box(
        -s * W * 0.4,
        H + 3,
        0,
        W * 0.4,
        E * 0.6,
        0.12,
        [
          [0.36, 0.13, 0.07],
          [0.42, 0.3, 0.17],
          [0.16, 0.15, 0.15],
        ][floor(q() * 3)],
        M.cloth,
        { det: 1, bot: 1, sl: 0.5 },
      );
  } else if (k < 0.62) {
    // wind shaft that cools the house
    const s = 1.3 + q();
    box(W * 0.5, H, E * 0.4, s, s, 6 + q() * 5, col, M.mass, { s: 1, t: 0.86 });
    box(W * 0.5, H + 4, E * 0.4, s * 0.98, s * 0.5, 2.4, C.dark, M.dark, D);
  } else if (k < 0.72)
    for (let i = 0; i < 3; i++) cyl(W * (0.5 - i * 0.4), H + 1, -E * 0.4, 0.9, 0.9, 2, C.rust, M.metal, 6, D);
  k = q();
  if (k < 0.3) box(w * 0.99, 0, (q() - 0.5) * d, 1.6, 1.1, H * 0.7, col, M.mass, { t: 0.2, e: -1.2 });
  if (k > 0.55) box(0, 0, d * 0.99, 1.2, 1.7, H * 0.6, col, M.mass, { t: 0.8, u: 0.2 });
  if (q() < 0.22) {
    const s = q() < 0.5 ? 1 : -1; // awning over the door
    box(
      (q() - 0.5) * w,
      4.2,
      s * (d + 1.3),
      2.6,
      1.5,
      0.15,
      [
        [0.4, 0.15, 0.08],
        [0.45, 0.33, 0.2],
        [0.13, 0.16, 0.2],
      ][floor(q() * 3)],
      M.cloth,
      { det: 1, bot: 1 },
    );
  }
  if (q() < 0.12) box(0, 5.2, d * 0.97 + 0.4, 0.3, 0.3, 0.4, C.lamp, M.lamp, D);
}
/* Blocks: houses share walls around a closed court. Each sector has its own grain, so the streets never line up */
const BASE = [0.24, -0.33, -0.12, 0.42];
export function houses() {
  let n = 0;
  for (let s = 0; s < 4; s++) {
    const b = BASE[s],
      c = cos(b),
      e = sin(b);
    for (let i = -28; i <= 28; i++)
      for (let j = -34; j <= 34; j++) {
        const u = i * 74 + (j % 2) * 19,
          v = j * 59,
          bend = 60 * sin(v / 410 + s) + 28 * sin(u / 230 + s * 2),
          bnd2 = 52 * sin(u / 470 + s * 1.7),
          X = (u + bend) * c - (v + bnd2) * e,
          Z = (u + bend) * e + (v + bnd2) * c;
        if ((X >= 0 ? 0 : 2) + (Z >= 0 ? 1 : 0) != s || !free(X, Z, 12)) continue;
        const a = -b - Math.atan((52 / 470) * cos(u / 470 + s * 1.7)),
          R = hypot(X, Z),
          tone = q(),
          age = q(),
          mid = lerp(24, 10, min(1, (R - 420) / 1150)) * (0.75 + q() * 0.5),
          ca = cos(a),
          sa = sin(a),
          put = (x, z, w, d, h) => {
            const px = X + x * ca + z * sa,
              pz = Z - x * sa + z * ca;
            if (!free(px, pz, max(w, d) * 0.92)) return;
            house(px, pz, a, w, d, max(6.6, h), min(0.999, max(0, tone + (q() - 0.5) * 0.45)), age);
            n++;
          };
        const kind = q();
        if (kind < 0.62) {
          // closed court
          let x = -33;
          while (x < 27) {
            const w = 6 + q() * 5.5;
            put(x + w, -17.5 + q() * 2, w, 8 + q() * 1.6, mid * (0.6 + q() * 0.8));
            x += w * 2 - 0.4;
          }
          x = -33;
          while (x < 27) {
            const w = 6 + q() * 5.5;
            put(x + w, 17.5 - q() * 2, w, 8 + q() * 1.6, mid * (0.6 + q() * 0.8));
            x += w * 2 - 0.4;
          }
          put(-27, 0, 6.5, 10, mid * (0.5 + q() * 0.6));
          if (q() < 0.7) put(26, 0, 6.5, 10, mid * (0.5 + q() * 0.6));
        } else if (kind < 0.82) {
          // long terraces that step down to the lee
          for (let k = 0; k < 3; k++)
            for (const x of [-17, 16]) put(x, -19 + k * 17.5, 15.5, 8.4, mid * (1.45 - k * 0.42) + q() * 3);
        } else if (kind < 0.93) {
          // tower houses
          for (const [x, z] of [
            [-22, -14],
            [0, -16],
            [21, -11],
            [-17, 13],
            [6, 12],
            [25, 15],
          ])
            put(x + q() * 3, z + q() * 3, 8 + q() * 2.5, 8 + q() * 2.5, mid * (1.1 + q() * 1.1));
        } else if (free(X, Z, 34)) {
          // market court with cloth roofs
          at(X, Z, a, gy(X, Z));
          for (const s of [-1, 1]) {
            box(0, -2, s * 23, 32, 3.2, 9, dim(C.sand, 0.9), M.house, S);
            box(s * 31, -2, 0, 3.2, 12, 9, dim(C.ochre, 0.9), M.house, S);
          }
          for (let k = 0; k < 14; k++)
            box(
              -24 + (k % 7) * 8,
              3 + q() * 0.8,
              k < 7 ? -8 : 8,
              3.3,
              5.5,
              0.12,
              [
                [0.42, 0.14, 0.07],
                [0.5, 0.36, 0.2],
                [0.14, 0.17, 0.23],
                [0.4, 0.28, 0.16],
              ][floor(q() * 4)],
              M.cloth,
              { det: 1, bot: 1, sl: 0.4 },
            );
        }
        // covered passages join some blocks above the street
        if (q() < 0.3) {
          const px = X + 37 * ca,
            pz = Z - 37 * sa;
          if (free(px, pz, 9)) {
            at(px, pz, a, gy(px, pz));
            box(0, 5, (q() - 0.5) * 24, 8, 4.5 + q() * 4, 5, dim(C.ochre, 0.95), M.house, { s: 1, bot: 1 });
          }
        }
      }
  }
  return n;
}
/* ---------- wall and gates ---------- */
function gate(x, z, a, gap, h, big) {
  at(x, z, a, low(x, z, 30) - 4);
  const col = mixC(C.conc, C.brown, 0.4);
  for (const s of [-1, 1]) {
    const w = big ? 34 : 20,
      d = big ? 30 : 17,
      Z = s * (gap + d);
    box(0, 0, Z, w, d, h, col, M.mass, { s: 1, t: 0.66, u: 0.78 });
    box(0, h, Z, w * 0.72, d * 0.84, 5, C.lime, M.mass, S);
    box(0, h + 5, Z, w * 0.4, d * 0.5, h * 0.12, col, M.slit, { s: 1, t: 0.8 });
    box(0, h * 1.12 + 5, Z, 0.9, 0.9, 1.6, C.amb, M.amber);
    for (const e of [-1, 1]) {
      box(e * w * 0.98, 0, Z - d * 0.45, 4, 2.4, h * 0.94, col, M.mass, { t: 0.3, e: -e * w * 0.3 });
      box(e * w * 0.98, 0, Z + d * 0.45, 4, 2.4, h * 0.94, col, M.mass, { t: 0.3, e: -e * w * 0.3 });
      box(e * w * 0.86, h * 0.2, Z, 1.2, 1.1, h * 0.6, C.dark, M.dark, { e: -e * w * 0.2 });
    }
    // steel leaves of the gate, folded open
    box(0, 0, s * (gap - 1.4), w * 0.9, 1.6, h * 0.5, C.steel, M.metal, S);
    for (let k = -3; k <= 3; k++)
      box(k * w * 0.25, 0, s * (gap - 3.2), 0.7, 0.7, h * 0.5, C.rust, M.metal, D);
    box(-w * 0.5, 7, s * (gap - 3.4), 1.2, 0.5, 0.6, C.lamp, M.lamp, D);
    // checkpoint and floodlights
    box(-w - 18, 3, s * (gap - 6), 6, 4, 6, C.conc, M.slit, { s: 1 });
    box(-w - 18, 9, s * (gap - 6), 7, 5, 0.7, C.steel, M.metal, { det: 1, bot: 1 });
  }
  box(0, h * 0.66, 0, big ? 21 : 13, gap + 8, h * 0.2, mixC(col, C.ochre, 0.4), M.mass, {
    s: 1,
    bot: 1,
    t: 1.06,
    u: 1,
  });
  box(0, h * 0.66 - 0.6, 0, big ? 15 : 9, gap - 2, 0.7, C.lamp, M.lamp, { det: 1, bot: 1 });
}
export function defences() {
  const col = mixC(C.conc, C.brown, 0.3);
  let n = 0;
  for (let i = 1; i < wall.length; i++) {
    const [ax, az] = wall[i - 1],
      [bx, bz] = wall[i],
      L = hypot(bx - ax, bz - az),
      m = Math.ceil(L / 46),
      a = Math.atan2(-(bz - az), bx - ax);
    for (let k = 0; k < m; k++, n++) {
      const t = (k + 0.5) / m,
        x = lerp(ax, bx, t),
        z = lerp(az, bz, t);
      if (roadD(x, z) < (abs(z) < 200 ? 52 : 42)) continue;
      const g = low(x, z, 24) - 6,
        h = 52 + (high(x, z, 20) - g - 6) * 0.6,
        l = L / m / 2;
      at(x, z, a, g);
      box(0, 0, 0, l + 1.5, 15, h, col, M.mass, { s: 1, t: 1, u: 0.6 });
      box(0, h, 0, l + 1, 10, 2.2, C.lime, M.mass, D);
      for (const s of [-1, 1]) {
        box(0, h + 2.2, s * 8.8, l + 1, 1, 2.6, col, M.mass, D);
        box(-l * 0.5, 0, s * 14.4, 3, 5, h * 0.93, col, M.mass, { t: 0.7, u: 0.22 });
        box(l * 0.5, h * 0.3, s * 12.4, 0.9, 1.2, h * 0.4, C.dark, M.dark, D);
      }
      if (n % 6 == 0) {
        box(0, 0, 0, 16, 21, h + 26, mixC(col, C.brown, 0.4), M.slit, { s: 1, t: 0.68, u: 0.68 });
        box(0, h + 26, 0, 13, 16.5, 4, C.lime, M.mass, { s: 1, bot: 1 });
        box(0, h + 30, 0, 5, 5, 7, C.steel, M.metal, { det: 1, t: 0.7 });
        box(0, h + 37, 0, 0.8, 0.8, 1.2, C.amb, M.amber);
      }
    }
  }
  gate(1700, 0, 0, 64, 148, 1);
  gate(320, -rw(-1.385) + 24, PI / 2, 27, 86, 0);
  gate(326, rw(1.375) - 24, PI / 2, 27, 86, 0);
  // watch posts on the crests, and hangars cut into the cliffs
  for (let k = 0; k < 13; k++) {
    const t = -2.9 + k * 0.483;
    if (abs(t) < 0.35) continue;
    let b = [0, 0, 0];
    for (let r = 2700; r < 4300; r += 40)
      for (const e of [-0.1, 0, 0.1]) {
        const x = cos(t + e) * r,
          z = sin(t + e) * r,
          y = gy(x, z) - r * 0.12;
        if (y > b[2]) b = [x, z, y];
      }
    at(b[0], b[1], -t, low(b[0], b[1], 14) - 6);
    box(0, 0, 0, 13, 11, 34, C.conc, M.slit, { s: 1, t: 0.7 });
    box(-3, 34, 0, 14, 11, 7, C.bas, M.basalt, { s: 1, bot: 1 });
    box(-17.1, 36.5, 0, 0.3, 8, 2, C.lamp, M.lamp);
    box(2, 41, 0, 1, 1, 22, C.steel, M.metal, { t: 0.4 });
    box(2, 63, 0, 1, 1, 1.5, C.amb, M.amber);
  }
  for (const t of [-2.42, -2.1, -1.85, 1.9, 2.2, 2.5]) {
    let r = 1700;
    while (
      r < 3300 &&
      cellAt(ROCK, floor((city.x + cos(t) * r) / CELL), floor((city.z + sin(t) * r) / CELL)) < 0.55
    )
      r += 12;
    const x = cos(t) * (r + 20),
      z = sin(t) * (r + 20);
    at(x, z, PI - t, gy(cos(t) * (r - 45), sin(t) * (r - 45)) - 2);
    box(-34, -14, 0, 64, 58, 66, mixC(C.conc, C.brown, 0.3), M.mass, { s: 1, t: 0.9 });
    box(30, -4, 0, 1.2, 40, 31, C.dark, M.dark);
    for (const s of [-1, 1]) box(31, -4, s * 46, 7, 7, 44, C.conc, M.mass, { s: 1, t: 0.6 });
    box(31, 27, 0, 7, 48, 9, C.lime, M.mass, { s: 1, bot: 1 });
    box(33, 26.4, 0, 1, 36, 0.5, C.lamp, M.lamp, { det: 1, bot: 1 });
    for (let k = -2; k <= 2; k++) box(31.4, -4, k * 16, 0.6, 0.8, 31, C.steel, M.metal, D);
    box(70, -12, 0, 42, 44, 12.4, C.conc, M.mass, S);
  }
}
/* ---------- working districts ---------- */
export function military() {
  for (const [x, z] of [
    [-560, -960],
    [-560, -1130],
    [-760, -1210],
    [-960, -1130],
  ])
    pad(x, z, 31, undefined, { gear: x < -900 ? PI : -0.6 });
  const L = [
    [-760, -1010, 0.1],
    [-1130, -940, -0.5],
    [-1230, -760, -0.25],
  ];
  for (const [x, z, a] of L) {
    // hangar under a sloped shell, with a deep mouth
    at(x, z, a, low(x, z, 60) - 2);
    box(0, 0, 0, 62, 44, 27, C.conc, M.mass, { s: 1, t: 0.72, u: 0.8 });
    box(0, 27, 0, 45, 35, 3, C.bas, M.basalt, S);
    box(61, 0, 0, 3, 30, 19, C.dark, M.dark, { e: -4 });
    for (const s of [-1, 1]) box(62, 0, s * 36, 7, 5, 25, C.brown, M.mass, { s: 1, t: 0.6 });
    box(60, 19, 0, 5, 36, 6, C.lime, M.mass, { s: 1, bot: 1 });
    for (let k = -2; k <= 2; k++) box(k * 17, 30, 0, 2.4, 22, 2.5, C.steel, M.metal, D);
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const x = -1080 + i * 74,
        z = -850 + j * 40 - i * 8;
      if (roadD(x, z) < 34 || i > 3) continue;
      at(x, z, 0.1, low(x, z, 28) - 1);
      box(0, 0, 0, 29, 9, 12, mixC(C.conc, C.brown, 0.25), M.slit, { s: 1, t: 0.94 });
      box(0, 12, 0, 24, 6.5, 3, C.bas, M.basalt, { s: 1, t: 0.9 });
    }
  at(-420, -1010, 0, low(-420, -1010, 26) - 2);
  box(0, 0, 0, 24, 24, 74, C.brown, M.slit, { s: 1, t: 0.6 });
  box(0, 74, 0, 18, 18, 9, C.bas, M.basalt, { s: 1, bot: 1, t: 1.08 });
  box(0, 78, 0, 19.2, 19.2, 1.4, C.lamp, M.lamp, D);
  box(0, 83, 0, 1.2, 1.2, 20, C.steel, M.metal, { t: 0.4 });
}
export function water() {
  // sealed cisterns: only their insulated roofs show
  for (const [x, z, r] of [
    [-560, 960, 58],
    [-700, 1080, 46],
    [-560, 1160, 40],
  ]) {
    at(x, z, 0, low(x, z, r) - 2);
    cyl(0, 0, 0, r, r * 0.95, 9, C.conc, M.mass, 24, { s: 1 });
    cyl(0, 9, 0, r * 0.93, r * 0.6, 7, C.ivory, M.mass, 24, { s: 1 });
    cyl(0, 16, 0, r * 0.6, r * 0.2, 4, C.ivory, M.mass, 24, S);
    cyl(0, 20, 0, r * 0.14, r * 0.12, 5, C.steel, M.metal, 12);
    for (let k = 0; k < 12; k++) {
      const t = (k * PI) / 6;
      at(x + cos(t) * r, z + sin(t) * r, -t, low(x, z, r) - 2);
      box(0, 0, 0, 4.5, 2, 13, C.brown, M.mass, { t: 0.4, e: -2.4 });
    }
  }
  // towers that take water from the night air: tall fins around a dark core
  for (const [x, z, h] of [
    [-870, 930, 96],
    [-930, 1040, 112],
    [-1010, 950, 88],
    [-800, 1220, 104],
    [-1100, 1060, 92],
    [-420, 1090, 84],
  ]) {
    const g = low(x, z, 16) - 2;
    at(x, z, 0, g);
    cyl(0, 0, 0, 15, 13, 14, C.conc, M.mass, 12, { s: 1 });
    cyl(0, 14, 0, 6, 5, h - 14, C.dark, M.dark, 8, { s: 1 });
    cyl(0, h, 0, 11, 13, 5, C.lime, M.mass, 12, { s: 1 });
    for (let k = 0; k < 12; k++) {
      const t = (k * PI) / 6;
      at(x + cos(t) * 8.5, z + sin(t) * 8.5, -t, g);
      box(0, 12, 0, 4.6, 0.8, h - 12, C.ivory, M.mass, { t: 0.8 });
    }
    at(x, z, 0, g);
    box(0, h + 5, 0, 0.8, 0.8, 1.2, C.amb, M.amber);
    pipe([14, 3, 0], [44, 3, 0], 1.2, C.lime, M.mass, 6, D);
  }
  // closed growing halls
  for (let k = 0; k < 6; k++) {
    const x = -1240 + (k % 3) * 26,
      z = 800 + k * 46 - (k % 2) * 5;
    if (roadD(x, z) < 24) continue;
    at(x, z, 0.12, low(x, z, 50) - 1);
    box(0, 0, 0, 78, 15, 6, C.conc, M.mass, S);
    vault(0, 6, 0, 78, 15, 11, C.ivory, M.mass, 8, S);
    for (let i = -4; i <= 4; i++) vault(i * 18, 6, 0, 1.1, 16, 12.2, C.brown, M.mass, 8);
    box(80, 0, 0, 4, 9, 13, C.brown, M.mass, S);
  }
  at(0, 0, 0, city.y);
  const P = [
    [-480, 1010],
    [-330, 860],
    [-215, 700],
  ];
  for (let k = 1; k < P.length; k++)
    pipe(
      [P[k - 1][0], 5 + gy(...P[k - 1]) - city.y, P[k - 1][1]],
      [P[k][0], 5 + gy(...P[k]) - city.y, P[k][1]],
      1.7,
      C.ivory,
      M.mass,
      8,
    );
}
export function industry() {
  // silos for the mineral
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = 1080 + i * 62,
        z = 560 + j * 66;
      if (roadD(x, z) < 30) continue;
      at(x, z, 0, low(x, z, 28) - 2);
      cyl(0, 0, 0, 27, 25, 42, C.conc, M.mass, 18, { s: 1 });
      cyl(0, 42, 0, 25, 9, 9, C.steel, M.metal, 18, S);
      for (const y of [10, 22, 34]) cyl(0, y, 0, 27.3, 27, 1.4, C.rust, M.metal, 18, D);
      if (i) pipe([-62, 52, 0], [0, 52, 0], 2.4, C.rust, M.metal);
    }
  // two refineries: process halls, coolers, stacks, pipes and conveyors in the open
  for (const [x, z, a] of [
    [1130, 250, 0.05],
    [1130, 420, -0.04],
  ]) {
    const g = low(x, z, 70) - 2;
    at(x, z, a, g);
    box(0, 0, 0, 76, 26, 24, C.steel, M.metal, S);
    box(-10, 24, 0, 60, 20, 13, C.conc, M.slit, { s: 1, t: 0.96 });
    box(-34, 37, 0, 22, 16, 18, C.rust, M.metal, S);
    for (let k = 0; k < 7; k++) {
      box(-66 + k * 22, 0, 27, 1.3, 3, 24, C.rust, M.metal, D);
      box(-66 + k * 22, 0, -27, 1.3, 3, 24, C.rust, M.metal, D);
    }
    for (let k = 0; k < 3; k++) {
      const X = 24 + k * 17,
        h = 84 - k * 12;
      cyl(X, 24, -12, 4.2, 3, h - 24, C.steel, M.metal, 12, { s: 1 });
      cyl(X, h - 3, -12, 3.5, 3.5, 2, C.dark, M.dark, 12);
      for (const y of [44, 60]) y < h && cyl(X, y, -12, 4.6, 4.6, 0.8, C.rust, M.metal, 12, D);
      box(X, h, -12, 0.6, 0.6, 1, C.amb, M.amber, D);
      stacks.push([x + X * cos(a) - 12 * sin(a), g + h + 2, z - X * sin(a) - 12 * cos(a)]);
    }
    for (let k = 0; k < 4; k++) {
      cyl(-60 + k * 20, 0, 44, 8.6, 7.2, 13, C.conc, M.mass, 12, { s: 1 });
      cyl(-60 + k * 20, 13, 44, 6.4, 7.8, 5, C.steel, M.metal, 12, D);
      pipe([-60 + k * 20, 9, 44], [-60 + k * 20, 9, 26], 1.1, C.rust, M.metal, 6, D);
    }
    for (const [y, Z, r] of [
      [7, 32, 1.4],
      [11, 32.5, 0.9],
      [15, -31, 1.7],
      [28, 22, 1],
    ])
      pipe([-80, y, Z], [84, y, Z], r, r > 1.2 ? C.lime : C.rust, M.metal, 8, D);
    pipe([-34, 52, 0], [-34, 60, 0], 5, C.steel, M.metal, 8);
    // covered conveyor from the loading yard
    box(118, 0, 6, 3, 3, 15, C.steel, M.metal, { det: 1 });
    pipe([172, 7, 6], [72, 31, 6], 3.2, C.rust, M.metal, 4);
  }
  // garages for crawler vehicles, open to the yard
  for (let k = 0; k < 3; k++) {
    const x = 1300 - k * 10,
      z = 700 + k * 92;
    if (roadD(x, z) < 40) continue;
    at(x, z, 0.12, low(x, z, 50) - 2);
    box(0, 0, 0, 50, 38, 34, C.conc, M.mass, { s: 1, t: 0.92 });
    box(0, 34, 0, 40, 30, 5, C.steel, M.metal, S);
    for (const s of [-1, 1]) {
      box(50, 0, s * 17, 1, 13, 24, C.dark, M.dark, { e: -2 });
      box(51, 0, s * 33, 4, 3, 32, C.brown, M.mass, { t: 0.5, e: -3 });
    }
    box(51, 0, 0, 4, 3, 32, C.brown, M.mass, { t: 0.5, e: -3 });
    box(49, 25, 0, 3, 34, 3, C.ochre, M.metal, { det: 1, bot: 1 });
  }
  pad(1600, 250, 38, undefined, { gear: 2.2 });
  pad(1575, 640, 34, undefined, { gear: 0.4 });
  // containers and drums in the yard
  for (let k = 0; k < 90; k++) {
    const x = 1290 + q() * 170,
      z = 180 + q() * 420;
    if (roadD(x, z) < 9) continue;
    at(x, z, floor(q() * 2) * 1.57 + 0.05, gy(x, z));
    const c = [C.rust, C.steel, C.ochre, C.brown][floor(q() * 4)];
    if (q() < 0.8) {
      box(0, -0.5, 0, 6.2, 1.5, 3.4, c, M.metal, { det: 1, s: 1 });
      if (q() < 0.4)
        box(0.4, 2.9, 0.1, 6.2, 1.5, 2.9, [C.rust, C.steel, C.ochre][floor(q() * 3)], M.metal, {
          det: 1,
          s: 1,
        });
    } else for (let i = 0; i < 4; i++) cyl(i * 2.2, -0.3, 0, 1, 1, 2.6, c, M.metal, 8, D);
  }
}
export function transit() {
  for (const [x, z] of [
    [1130, -250],
    [1130, -430],
    [1290, -340],
    [1290, -560],
    [1120, -620],
  ])
    pad(x, z, 36, undefined, { gear: x > 1200 ? 0.3 : PI });
  // terminal: a low, thick roof over a deep hall
  at(1400, -230, 0, low(1400, -230, 60) - 2);
  box(0, 0, 0, 30, 78, 16, C.dark, M.dark, S);
  box(0, 16, 0, 42, 92, 9, C.lime, M.mass, { s: 1, bot: 1, t: 0.94 });
  for (let k = -5; k <= 5; k++)
    for (const s of [-1, 1]) box(s * 35, 0, k * 15.5, 4, 3, 16, C.conc, M.mass, { s: 1, t: 0.7, u: 1.6 });
  box(-6, 25, 0, 14, 40, 14, C.conc, M.slit, { s: 1, t: 0.85 });
  at(1390, -640, 0, low(1390, -640, 50) - 2);
  box(0, 0, 0, 46, 40, 24, C.conc, M.mass, { s: 1, t: 0.8 });
  box(-46, 0, 0, 2, 27, 17, C.dark, M.dark, { e: 3 });
  box(-45, 17, 0, 4, 31, 5, C.lime, M.mass, { s: 1, bot: 1 });
  // stations of the railway below the city: a ramp, a mouth and a light
  for (const [x, z, a] of [
    [640, 130, 0],
    [640, -130, 0],
    [-60, 640, 1.2],
    [150, -720, 1.4],
    [1060, 1040, 0.8],
    [-620, -700, 0],
  ]) {
    if (roadD(x, z) < 4) continue;
    at(x, z, a, gy(x, z));
    box(-8, -3, 0, 14, 10, 13, C.bas, M.basalt, { s: 1, t: 0.8, e: -3 });
    box(6, -0.5, 0, 0.6, 7, 7.5, C.dark, M.dark, { e: -1.2 });
    box(6.6, 7, 0, 1.4, 8, 1.4, C.lime, M.mass, { bot: 1 });
    box(7, 6.6, 0, 0.3, 6, 0.4, C.lamp, M.lamp, { det: 1, bot: 1 });
    for (const s of [-1, 1]) box(16, -3, s * 9, 12, 1.2, 5, C.conc, M.mass, { s: 1 });
  }
}
/* Outside the wall: aprons, observation huts, marker posts and machines that nobody came back for */
export function outskirts() {
  pad(1960, 250, 40, undefined, { gear: PI });
  pad(1960, -330, 34, undefined, { gear: PI });
  for (let k = 0; k < 16; k++) {
    const x = 2050 + k * 260,
      z = -260 * sin(x / 1500) + 24;
    at(x, z, 0.2 * sin(k), gy(x, z));
    box(0, -4, 0, 1.4, 1.4, 15, C.conc, M.mass, { s: 1, t: 0.5 });
    box(0, 11, 0, 0.5, 0.5, 0.9, C.amb, M.amber);
  }
  for (const [x, z] of [
    [3400, 900],
    [4300, -1100],
    [5200, 700],
    [2900, -1150],
  ]) {
    at(x, z, x * 0.01, low(x, z, 14) - 2);
    box(0, 0, 0, 13, 10, 13, C.conc, M.slit, { s: 1, t: 0.8 });
    box(0, 13, 0, 12, 9.5, 2, C.lime, M.mass, { s: 1, bot: 1 });
    cyl(5, 15, 0, 1, 0.5, 26, C.steel, M.metal, 6);
    box(5, 41, 0, 0.6, 0.6, 1, C.amb, M.amber);
  }
  for (let k = 0; k < 9; k++) {
    const x = 2300 + q() * 2600,
      z = (q() - 0.5) * 1300,
      t = q() * 6.3;
    if (roadD(x, z) < 40) continue;
    // a dead hauler: cab, frame, two wheels, half in the sand
    at(x, z, t, gy(x, z) - 2.4);
    const s = 1 + q() * 1.2;
    box(0, 1.5 * s, 0, 14 * s, 3.4 * s, 2 * s, C.rust, M.metal, { s: 1, sl: 1.4 });
    box(10 * s, 3 * s, 0, 3.6 * s, 3.2 * s, 5 * s, C.rust, M.metal, { s: 1, t: 0.7 });
    box(13 * s, 5 * s, 0, 0.8 * s, 2 * s, 1.6 * s, C.dark, M.dark, D);
    for (let i = 0; i < 6; i++)
      box((-11 + i * 3.6) * s, 3.4 * s, 0, 0.35, 3.4 * s, (4.5 - i * 0.4) * s, C.steel, M.metal, D);
    for (const e of [-1, 1])
      pipe([-8 * s, 2 * s, e * 3.6 * s], [-8 * s, 2 * s, e * 5 * s], 3 * s, C.dark, M.metal, 10);
  }
}
