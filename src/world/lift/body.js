/* Physics of the Drover and of the dredge below it. Two bodies, four cables that can only pull, and the ground.
   Nothing is attached by hand: the dredge leaves the sand when the cables pull harder than its weight */
import { abs, clamp, cos, exp, hypot, max, min, sin, sqrt } from '../../core/util.js';
import { wrap } from '../terrain.js';
import { FRAMES, LUGS, LUGY } from '../dredge/model.js';
import { FLY, MASS, WINCH } from './config.js';

const G = 9.81,
  M = MASS.dredge,
  COM = 14, // height of the centre of mass of the dredge
  K = (M * G) / 4 / 0.5, // half a metre of stretch under the full load
  C = 2 * 0.22 * sqrt(K * (M / 4)),
  IP = (M / 12) * (120 ** 2 + 30 ** 2),
  IR = (M / 12) * (65 ** 2 + 30 ** 2),
  IY = (M / 12) * (120 ** 2 + 65 ** 2),
  EASE = 1; // travel of the crawler springs in metres
/* Turns a point of a body into the world: yaw first, then pitch and roll (they stay small) */
export function out(b, x, y, z, o) {
  const cb = cos(b.ro),
    sb = sin(b.ro),
    ca = cos(b.pi),
    sa = sin(b.pi),
    X = x * cb - y * sb,
    Y0 = x * sb + y * cb,
    Y = Y0 * ca - z * sa,
    Z = Y0 * sa + z * ca,
    c = cos(b.yaw),
    s = sin(b.yaw);
  o.x = b.x + c * X + s * Z;
  o.y = b.y + Y;
  o.z = b.z - s * X + c * Z;
  return o;
}
/* The dredge becomes a free body. It starts exactly where it stands */
export function free(d) {
  return {
    x: d.x,
    y: d.y,
    z: d.z,
    yaw: d.yaw,
    pi: d.pi,
    ro: d.ro,
    vx: 0,
    vy: 0,
    vz: 0,
    wp: 0,
    wr: 0,
    wy: 0,
    T: [0, 0, 0, 0], // pull of each cable, N
    held: 0, // share of the weight on the cables
    feet: 1, // share of the weight on the ground
  };
}
const a = { x: 0, y: 0, z: 0 },
  b = { x: 0, y: 0, z: 0 };
/* One step. F: the Drover, h: the free dredge, len: four cable lengths, on: which clamps hold */
export function stepBodies(F, h, d, len, on, wind, dt) {
  let fx = 0,
    fy = -M * G,
    fz = 0,
    tp = 0,
    tr = 0,
    ty = 0,
    lx = 0,
    ly = 0,
    lz = 0,
    up = 0;
  const c = cos(h.yaw),
    s = sin(h.yaw);
  const push = (px, py, pz, X, Y, Z) => {
    // px, py, pz: arm from the centre of mass, in the turned frame of the dredge
    const u = c * X - s * Z,
      w = s * X + c * Z;
    fx += X;
    fy += Y;
    fz += Z;
    tp += py * w - pz * Y;
    ty += pz * u - px * w;
    tr += px * Y - py * u;
  };
  for (let i = 0; i < 4; i++) {
    h.T[i] = 0;
    if (!on[i]) continue;
    out(F, ...WINCH[i], a);
    out(h, LUGS[i][0], LUGY, LUGS[i][1], b);
    const dx = wrap(a.x - b.x),
      dy = a.y - b.y,
      dz = wrap(a.z - b.z),
      L = hypot(dx, dy, dz),
      px = LUGS[i][0],
      pz = LUGS[i][1],
      // speed at which the two ends move apart
      v =
        ((F.vx - h.vx - h.wy * (c * pz - s * px)) * dx +
          (F.vy - h.vy + h.wp * pz - h.wr * px) * dy +
          (F.vz - h.vz + h.wy * (s * pz + c * px)) * dz) /
        L,
      e = L - len[i];
    if (e <= 0) continue;
    const T = clamp(K * e + C * v * min(1, e / 0.1), 0, M * G * 0.8);
    h.T[i] = T;
    const X = (T * dx) / L,
      Y = (T * dy) / L,
      Z = (T * dz) / L;
    push(px, LUGY - COM, pz, X, Y, Z);
    lx -= X;
    ly -= Y;
    lz -= Z;
    up += Y;
  }
  // the four frames on the ground: soft springs first, then hard
  let feet = 0;
  FRAMES.forEach(([x, z], i) => {
    out(h, x, 0, z, b);
    const e = clamp((d.fr[i].g - 0.34 - d.bury + EASE - b.y) / EASE, 0, 3);
    if (e <= 0) return;
    const vy = h.vy - h.wp * z + h.wr * x,
      N = max(0, ((M * G) / 4) * (e < 1 ? e : 1 + (e - 1) * 3) - 5.2e6 * vy * min(e, 1));
    feet += N;
    push(x, -COM, z, 0, N, 0);
  });
  h.feet = feet / (M * G);
  h.held = up / (M * G);
  // sand holds the tracks until almost all of the weight is gone
  const grip = clamp(h.feet * 4),
    air = 1 - grip;
  fx += wind.x * 9e4 * air;
  fz += wind.z * 9e4 * air;
  h.vx += (fx / M) * dt;
  h.vy += (fy / M) * dt;
  h.vz += (fz / M) * dt;
  h.wp += (tp / IP) * dt;
  h.wr += (tr / IR) * dt;
  h.wy += (ty / IY) * dt;
  // the winches work against the swing
  const slow = exp(-dt * (grip * 9 + 0.05)),
    q = exp(-dt * 0.16 * air);
  h.vx = F.vx * air * (1 - q) + h.vx * slow * (air ? q : 1);
  h.vz = F.vz * air * (1 - q) + h.vz * slow * (air ? q : 1);
  h.wy *= exp(-dt * (0.25 + grip * 9));
  h.wp *= exp(-dt * 0.5);
  h.wr *= exp(-dt * 0.5);
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  h.z += h.vz * dt;
  h.yaw += h.wy * dt;
  h.pi = clamp(h.pi + h.wp * dt, -0.35, 0.35);
  h.ro = clamp(h.ro + h.wr * dt, -0.35, 0.35);
  F.lx = lx;
  F.ly = ly;
  F.lz = lz;
}
const near = (v, m) => clamp(v, -m, m);
/* The Drover flies to F.goal {x, y, z, yaw}. Its drums can only give a limited acceleration */
export function stepDrover(F, dt, wind, top, storm) {
  const load = F.hung ? clamp(F.hung.held) : 0,
    A = load > 0.5 ? FLY.aLoad : FLY.a,
    V = min(top, load > 0.5 ? FLY.vLoad : FLY.v),
    dx = wrap(F.goal.x - F.x),
    dz = wrap(F.goal.z - F.z),
    D = hypot(dx, dz),
    // it starts to brake early enough to stop at the goal
    want = min(V, sqrt(2 * A * 0.55 * D), D * 0.32),
    gx = D > 0.01 ? (dx / D) * want : 0,
    gz = D > 0.01 ? (dz / D) * want : 0;
  let ax = (gx - F.vx) * 0.55,
    az = (gz - F.vz) * 0.55;
  const am = hypot(ax, az);
  if (am > A) {
    ax *= A / am;
    az *= A / am;
  }
  // the commanded acceleration follows slowly: thousands of tonnes
  const k = 1 - exp(-dt * 1.1);
  F.ax += (ax - F.ax) * k;
  F.az += (az - F.az) * k;
  const up = load > 0.5 ? FLY.upLoad : FLY.up,
    vy = near((F.goal.y - F.y) * 0.3, min(up, F.goal.vy ?? up)),
    ay = near((vy - F.vy) * 0.8, 0.9);
  // the drums answer the pull of the cables a little late, so it sinks a little when it takes the load
  const q = 1 - exp(-dt * 1.6),
    m = MASS.drover;
  F.fy += (F.ly - F.fy) * q;
  F.fx += (F.lx - F.fx) * q;
  F.fz += (F.lz - F.fz) * q;
  F.vx += (F.ax + wind.x + (F.lx - F.fx) / m) * dt;
  F.vz += (F.az + wind.z + (F.lz - F.fz) / m) * dt;
  F.vy += (ay + wind.y + (F.ly - F.fy) / m) * dt;
  F.x += F.vx * dt;
  F.y += F.vy * dt;
  F.z += F.vz * dt;
  let e = F.goal.yaw - F.yaw;
  e -= 2 * Math.PI * Math.round(e / (2 * Math.PI));
  F.wy += near(near(e * 0.25, load > 0.5 ? 0.022 : 0.05) - F.wy, 0.012 * dt);
  F.yaw += F.wy * dt;
  // it leans into its acceleration, but never far
  const c = cos(F.yaw),
    s = sin(F.yaw),
    side = c * F.ax - s * F.az,
    back = s * F.ax + c * F.az,
    b = load > 0.5 ? FLY.bankLoad : FLY.bank,
    r = 1 - exp(-dt * 0.5);
  F.pi += (near(back * 0.07, b) + 0.02 * storm * sin(F.t * 0.9) - F.pi) * r;
  F.ro += (near(-side * 0.07, b) + 0.02 * storm * sin(F.t * 0.7 + 1) - F.ro) * r;
  F.off = D;
  F.slip = hypot(F.vx, F.vz);
  F.turn = abs(e);
}
