/* The herd: makes the animals, runs them near and far, connects them to the dredges and the player */
import { clamp, cos, hypot, max, min, sin, ss } from '../../core/util.js';
import { S, ST, state } from '../../core/state.js';
import { say } from '../../core/messages.js';
import { P, fields, hAt, hBase, oreAt, wrap } from '../terrain.js';
import { onPad } from '../landing.js';
import { strip } from '../runway.js';
import { U, cam } from '../../core/renderer.js';
import { Q } from '../../aircraft/data.js';
import { dredges } from '../dredge.js';
import { makeDredge, shaking } from '../dredge/sim.js';
import { CFG, HERD, KINDS, SENSE } from './config.js';
import { buildHabitat, clearAt } from './habitat.js';
import { sources, tremor } from './tremor.js';
import {
  LAG,
  away,
  countFrom,
  findHome,
  layPath,
  makeHarrow,
  moveHarrow,
  readRidge,
  rise,
  think,
  trailOf,
} from './sim.js';
import { blend, clearShift, keepPit, leave, pits, shiftTick, trails, wideTick, win } from './shift.js';
import { drawHarrow } from './body.js';
import { clearHoles, holeTick } from './opening.js';
import { buildWalls, drawWalls } from './pit-wall.js';
import { clearGrains, harrowSand, scrapBurst } from '../../effects/harrow-sand.js';

export const herd = [];
export let focus = null, // the animal that is drawn and that moves the ground
  focusD = 1e9; // its distance from the camera
let seed = 41;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 5; i++) rand();
const scars = []; // places where the ground was broken open
export function buildHerd() {
  buildHabitat(strip());
  buildWalls();
  for (const k of HERD) {
    const p = findHome(rand, herd, fields, 52 * (KINDS[k].L[0] / 420));
    if (p) herd.push(makeHarrow(k, p.x, p.z, 100 + herd.length * 37));
  }
}
/* Where the ground shakes now */
let thud = 0,
  wasDown = true;
function listen(dt) {
  dredges.forEach((d, i) => tremor('dredge' + i, d.x, d.z, shaking(d), 0.95, 1, SENSE.range, d));
  thud *= Math.exp(-dt * 0.12);
  if (S.landed && !wasDown) thud = 0.35 * clamp((S.sink || 1) / 2, 0.5, 1.4);
  wasDown = S.landed;
  const sand = !state.sea && clearAt(S.p.x, S.p.z) > 0 && !onPad(),
    run = Q.heli ? min(S.hz / 8, 1) : S.eff;
  let p = 0;
  if (S.dead || !sand) p = 0;
  else if (S.landed) p = max(0.4 * ss(0.03, 0.4, run), thud);
  else if (S.agl < 30 && S.v.length() < 25) p = 0.15 * ss(30, 5, S.agl);
  else if (S.agl < 60) p = 0.03;
  tremor('aircraft', S.p.x, S.p.z, p, Q.heli ? 1 : 0.75, 1, 750);
}
function warn(d) {
  d.lost = false;
  if (hypot(wrap(S.p.x - d.x), wrap(S.p.z - d.z)) < 7000)
    say('Dredge ' + (d.i + 1) + ' is sinking: something moves below it');
}
/* A dredge hears the ground before it moves. It stops its drums, if there is time */
function dredgesTick(dt) {
  for (const d of dredges) {
    const f = d.founder;
    let near = 1e9;
    for (const h of herd) if (h.tgt?.thing == d && h.sure > 0.5) near = min(near, away(h, d));
    if (near < 1150 && !d.alarm && !f && d.st != 'gone') {
      d.alarm = 1;
      if (hypot(wrap(S.p.x - d.x), wrap(S.p.z - d.z)) < 7000)
        say('Dredge ' + (d.i + 1) + ' reports tremors. O: call a Drover');
    }
    if (d.alarm && !f) {
      d.quiet = near < 1500 ? 100 : (d.quiet || 0) - dt;
      if (d.quiet < 0) d.alarm = d.quiet = 0;
      else d.warn = max(d.warn, 0.6);
    }
    if (!f) continue;
    const h = f.h,
      D = away(h, d);
    f.dir = Math.atan2(-wrap(h.x - d.x), -wrap(h.z - d.z));
    const was = f.eat;
    f.eat = f.eat || (h.br && D < 150 * h.k + 40);
    if (f.eat && !was) scrapBurst(d.x, d.z, 45);
    if (d.st == 'gone' && !d.lost) {
      d.lost = true;
      h.eaten++;
      if (hypot(wrap(S.p.x - d.x), wrap(S.p.z - d.z)) < 9000) say('Dredge ' + (d.i + 1) + ' is a wreck');
      for (const o of dredges) if (o != d && o.st != 'gone' && !o.founder) o.wary = 150; // the other crew stops work
    }
    // it turned away: the sand becomes firm again
    if (!h.br && h.prey != d && d.st != 'gone' && !f.eat) d.founder = null;
  }
}
let pn = 0;
function pitTick(dt) {
  for (let i = pits.length - 1; i >= 0; i--) {
    const p = pits[i],
      h = p.h;
    p.t += dt;
    if (!p.own && p.h) {
      // the ground goes first on the side where the animal is
      p.x0 ??= p.x;
      p.z0 ??= p.z;
      const dx = wrap(p.h.x - p.x0),
        dz = wrap(p.h.z - p.z0),
        l = Math.max(hypot(dx, dz), 1),
        q = 1 - Math.exp(-dt * 0.25);
      p.x += (p.x0 + (dx / l) * 24 - p.x) * q;
      p.z += (p.z0 + (dz / l) * 24 - p.z) * q;
    }
    const goal = p.own
      ? p.want
      : h.br && h.br.q > 0.25
        ? p.want * 1.5
        : h.prey || h.br
          ? p.want
          : p.fed
            ? p.want * 1.3
            : 0;
    if (!p.own && h.br?.feed && h.br.q > 0.4) p.fed = true;
    p.d += clamp(goal - p.d, -0.5 * dt, 0.62 * (p.own ? 1 : h.k) * dt);
    if (p.fed && (p.own || !h.br) && p.t > 70) {
      keepPit(p); // from now on it is part of the terrain
      scars.push({ x: p.x, z: p.z, r: p.r, d: p.d });
      if (scars.length > 24) scars.shift();
      pits.splice(i, 1);
    } else if (!p.fed && !h.prey && p.d < 0.1 && p.t > 5) pits.splice(i, 1);
  }
}
let acc = 0,
  tick = 0, // 60 a second. Everything below is counted in ticks, so the picture rate changes nothing
  pub = 0, // tick of the last ground step
  per = 3,
  told = 0;
export const clock = {
  get tick() {
    return tick;
  },
  once: 0,
};
/* The animals and the ground. Runs before the aircraft moves, so that wheels meet the ground that is drawn */
let due = false;
export function herdStep(dt) {
  if (state.sea || !state.playing || !(dt > 0)) return;
  let n = 0;
  if (CFG.freeze) {
    n = clock.once; // one ground step for each push of the button
    clock.once = 0;
    if (!n) return;
  } else {
    acc = min(acc + dt, 0.3);
    n = Math.floor(acc * 60 + 1e-6);
    acc -= n / 60;
  }
  for (let i = 0; i < n; i++) one();
  blend(CFG.freeze ? 1 : (tick - pub + acc * 60) / per);
}
function one() {
  const T = 1 / 60;
  tick++;
  if (tick % 12 == 0) listen(0.2);
  for (const h of herd) {
    if (tick % 30 == h.id % 30 || h.near === undefined) {
      const D = min(away(h, S.p), away(h, cam.position));
      h.near = D < 9000 || !!h.br || !!h.prey || h == focus;
    }
    if (h.near) moveHarrow(h, T);
    else if (tick % 30 == h.id % 30) for (let i = 0; i < 4; i++) moveHarrow(h, 0.125);
    trailOf(h, leave);
    const e = h.near ? 12 : 42;
    if (tick % e == h.id % e) think(h, e / 60, warn);
  }
  dredgesTick(T);
  pitTick(T);
  if (tick % 3 == 0) {
    const h = herd.find((h) => h.br && h.near) || null;
    holeTick(herd, h, 1 / 20, h ? hBase(h.x, h.z) - h.y : 0, h?.g, (o) => {
      // it closes, and a shallow bowl stays
      pits.push({
        id: ++pn,
        x: o.x,
        z: o.z,
        r: o.a * 1.45,
        d: 0,
        want: (4.5 * o.a) / 61,
        h: null,
        t: 0,
        fed: true,
        own: true,
      });
    });
  }
  if (tick % 15 == 0) {
    choose();
    due = true;
  }
  // the wide layer goes on a tick without a fine step, so that no picture pays for both
  if (due && (!focus || focusD >= 16000 || (tick - pub) % per == 1)) {
    due = false;
    for (const h of herd) if (!h.near || h != focus) readRidge(h);
    wideTick(herd);
  }
  if (focus && tick - pub >= per && focusD < 16000) {
    focus.far = focusD > 5000;
    per = focus.far ? 9 : 3;
    for (const h of herd) if (h.near && away(h, focus) < 4000) readRidge(h);
    shiftTick(
      (tick - pub) / 60 > 0.5 ? per / 60 : (tick - pub) / 60,
      focus,
      herd.filter((h) => h.near && away(h, focus) < 4000),
      1 + 2.5 * ST.i,
    );
    pub = tick;
  }
}
/* One animal has the fine ground: the nearest, and it keeps the place until another is clearly nearer */
function choose() {
  let b = null,
    q = 1e9;
  for (const h of herd) {
    const D = away(h, cam.position) * (h == focus ? 0.7 : 1) * (h.br || h.prey ? 0.5 : 1);
    if (D < q) {
      q = D;
      b = h;
    }
  }
  focus = b;
  focusD = b ? hypot(away(b, cam.position), cam.position.y - b.g) : 1e9;
}
/* Pictures of what herdStep did: body, sand in the air */
export function herdTick(dt) {
  if (state.sea) return;
  const go = state.playing && dt > 0 && !CFG.freeze;
  U.uWm.value = CFG.view;
  if (!focus || !herd.includes(focus)) choose();
  const b = focus;
  if (!b) return void drawHarrow(null, 0);
  focusD = hypot(away(b, cam.position), cam.position.y - b.g);
  b.lag = b.v * LAG;
  const mid = b.ridge[14];
  U.uHw.value.set(mid.x, mid.z, b.L * 0.75 + 120, focusD < 5000 && b.ridge.some((r) => r.a > 0.6) ? 1 : 0);
  if (go || CFG.xray || CFG.freeze) drawHarrow(focusD < 15000 ? b : null, go ? dt : 0);
  drawWalls();
  harrowSand(b, go ? dt : 0);
  // a pilot on the sand feels it long before it arrives
  if (
    go &&
    S.landed &&
    !S.dead &&
    (told -= dt) < 0 &&
    away(b, S.p) < 620 * b.k + 200 &&
    b.dep < 90 * b.k &&
    clearAt(S.p.x, S.p.z) > 0
  ) {
    told = 60;
    say('The ground trembles. Something large is coming');
  }
}
/* Shaking that reaches the pilot, 0-1: through the wheels on the ground, through the air only near a break-out */
export function harrowShake() {
  if (!focus || state.sea) return 0;
  const h = focus,
    D = hypot(wrap(cam.position.x - h.x), wrap(cam.position.z - h.z), cam.position.y - h.g),
    power =
      ss(0.3, 8 * h.k, h.ridge[8].a) + (h.br ? ss(0.12, 0.35, h.br.q) * (1 - ss(0.6, 0.95, h.br.q)) : 0);
  return S.landed && state.view != 3
    ? clamp(power * ss(1000 * h.k + 100, 60, D) * 0.8)
    : clamp(power * ss(230 * h.k, 60 * h.k, D) * 0.35);
}

/* ---- for the study panel and the tests ---- */
const mod = (v) => ((v % P) + P) % P;
export function addHarrow(kind, x = S.p.x, z = S.p.z, R = 1500, size = CFG.size) {
  const W = 52 * (KINDS[kind].L[0] / 420) * size;
  let b = null,
    q = 0;
  for (let i = 0; i < 48; i++) {
    const a = i * 2.4,
      X = x + cos(a) * R,
      Z = z + sin(a) * R;
    let c = 1e9;
    for (let j = 0; j <= 8; j++) c = min(c, clearAt(X + ((x - X) * j) / 8, Z + ((z - Z) * j) / 8));
    if (c > q) {
      q = c;
      b = { X, Z };
    }
  }
  if (!b || q < W * 1.1) return null;
  const h = makeHarrow(kind, mod(b.X), mod(b.Z), (rand() * 1e6) | 0, size);
  h.home = { x: mod(b.X), z: mod(b.Z) };
  h.yaw = Math.atan2(wrap(b.X - x), wrap(b.Z - z)) + 0.7;
  layPath(h);
  readRidge(h);
  herd.push(h);
  if (herd.length > 7)
    herd.splice(
      herd.findIndex((o) => o != h && !o.br && !o.prey),
      1,
    );
  return h;
}
export const force = {
  skim: (h) => !h.br && clearAt(h.x, h.z) > h.W * 1.2 && rise(h, 4, null),
  down: (h) => Object.assign(h, { st: 'recovering', t: 0, rest: 90, tgt: null, sure: 0, way: null }),
  near: (h) => {
    h.st = 'roaming';
    h.bask = 59; // it comes up to look during the next minute
    h.tgt = null;
    h.sure = 0;
  },
  rise: (h) => !h.br && clearAt(h.x, h.z) > h.W * 1.2 && rise(h, 27, null),
  feed: (h) => {
    const d = dredges.filter((d) => d.st != 'gone').sort((a, b) => away(h, a) - away(h, b))[0];
    if (!d || h.br) return;
    Object.assign(h, {
      tgt: { x: d.x, z: d.z, id: 'dredge' + d.i, seen: h.age, thing: d },
      sure: 1,
      rest: 0,
      st: 'investigating',
      t: 0,
    });
  },
  back: (h) => Object.assign(h, { st: 'retreating', t: 0, tgt: null, sure: 0 }),
};
/* The same start each time: dredge 1 at work, one adult 2 km away */
export function encounter(far0 = 2000) {
  const d = dredges[0];
  if (!d) return null;
  herd.length = pits.length = 0;
  sources.clear();
  clearShift();
  clearGrains();
  clearHoles();
  tick = pub = acc = 0;
  due = false;
  countFrom(0); // the same numbers, so the same decisions at the same ticks
  seed = 41;
  const f = d.f,
    far = (x, z) => min(1e9, ...scars.map((s) => hypot(wrap(s.x - x), wrap(s.z - z))));
  let b = null,
    q = -1;
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4,
      r = 300 * Math.sqrt(i / 60),
      x = f.x + cos(a) * r,
      z = f.z + sin(a) * r,
      v = min(far(x, z), 420) + 60 * oreAt(x, z);
    if (v > q) {
      q = v;
      b = { x, z };
    }
  }
  const { s, fr, seg, ...rest } = makeDredge(0);
  Object.assign(d, rest, {
    fr,
    seg,
    x: b.x,
    z: b.z,
    st: 'extract',
    t: 0,
    pow: 1,
    drum: 1,
    belt: 1,
    wash: 1,
    intake: 1,
    feed: 0.8,
    set: 0,
    base: hAt(b.x, b.z),
    y: hAt(b.x, b.z),
    wants: 0,
    hold: 0,
    founder: null,
    bury: 0,
    alarm: 0,
    quiet: 0,
    wary: 0,
    lost: false,
  });
  const h = addHarrow('adult', d.x, d.z, far0, 1);
  if (h) {
    h.seed = 4;
    h.home = { x: h.x, z: h.z };
  }
  for (const k of HERD.slice(1)) {
    const p = findHome(rand, herd, fields, 52 * (KINDS[k].L[0] / 420));
    if (p) herd.push(makeHarrow(k, p.x, p.z, 100 + herd.length * 37));
  }
  return h;
}
/* Saved with the flight, so that the animals stay where they are when the page reloads */
export const saveHerd = () => ({
  scars: scars.map((s) => [s.x, s.z, s.r, s.d].map((v) => +v.toFixed(1))),
  wx: win.wx,
  trails: trails.slice(-14).map((l) => ({
    id: herd.findIndex((h) => h.id == l.id),
    p: l.p.map((q) => [mod(q.x), mod(q.z), q.w, q.b, q.t, q.cut].map((v) => +v.toFixed(1))),
  })),
  h: herd.map((h) => ({
    kind: h.kind,
    seed: h.seed,
    L: h.L,
    x: mod(h.x),
    z: mod(h.z),
    yaw: h.yaw,
    dep: h.dep,
    v: h.v,
    rest: h.rest,
    eaten: h.eaten,
    home: h.home,
    st: h.br || h.prey ? 'recovering' : h.st,
  })),
  gone: dredges.map(
    (d) =>
      d.st == 'gone' && {
        x: d.x,
        z: d.z,
        yaw: d.yaw,
        y: d.y,
        base: d.base,
        pi: d.pi,
        ro: d.ro,
        bury: d.bury,
      },
  ),
});
export function loadHerd(s) {
  if (!s?.h) return;
  herd.length = 0;
  for (const o of s.h) {
    const h = makeHarrow(o.kind, o.x, o.z, o.seed, 1, o.L);
    const { L, ...r } = o;
    Object.assign(h, r);
    layPath(h);
    readRidge(h);
    herd.push(h);
  }
  for (const [x, z, r, d] of s.scars || [])
    if (!scars.some((q) => hypot(wrap(q.x - x), wrap(q.z - z)) < 1)) {
      keepPit({ x, z, r, d });
      scars.push({ x, z, r, d });
    }
  if (s.trails) {
    clearShift();
    win.wx = s.wx || 0;
    for (const l of s.trails)
      trails.push({
        id: herd[l.id]?.id ?? -1,
        gap: 1,
        p: l.p.map(([x, z, w, b, t, cut]) => ({ x, z, w, b, t, cut })),
      });
  }
  s.gone?.forEach((g, i) => g && dredges[i] && wreck(dredges[i], g));
}
/* A wreck stays where the harrow left it */
function wreck(d, g) {
  Object.assign(d, g, {
    st: 'gone',
    lost: true,
    pow: 0,
    drum: 0,
    belt: 0,
    wash: 0,
    warn: 0,
    heat: 0,
    feed: 0,
    waste: 0,
    v: 0,
    founder: { h: herd[0], t: 99, q: 1 },
  });
  for (const f of d.fr) f.y = g.y;
  for (const f of d.seg) f.y = g.y;
}
