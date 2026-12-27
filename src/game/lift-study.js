/* Lift panel (a part of the study panel), three test scenarios, cameras and the crew actions */
import { $, V3, clamp, cos, exp, hypot, max, sin } from '../core/util.js';
import { S, look, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { P, gAt, wrap } from '../world/terrain.js';
import { Q, kind } from '../aircraft/data.js';
import { dredges } from '../world/dredge.js';
import { NAMES, callLift } from '../world/dredge/sim.js';
import { encounter, herd } from '../world/harrow/manager.js';
import { CAP, CORNER, LC, OVER, STATES } from '../world/lift/config.js';
import { drovers, reseed, reset, yards } from '../world/lift/fleet.js';
import { patrolPlaces, resetPatrol } from '../world/lift/patrol.js';
import { cabin, evacuate, markZone, resetCrew, seats, sleds, zone } from '../world/lift/crew.js';
import { buildLarks, larks } from '../world/lift/larks.js';
import { needed, threat } from '../world/lift/threat.js';
import { quiet } from '../world/lift/radio.js';
import { nearDredge } from './flight.js';
import { watch } from './harrow-study.js';

const D2 = (a, b) => hypot(wrap(a.x - b.x), wrap(a.z - b.z)),
  mod = (v) => ((v % P) + P) % P;
/* The lift that matters now: a working Drover, or else the nearest one */
export const active = () =>
  [...drovers].sort((a, b) => (b.job ? 1 : 0) - (a.job ? 1 : 0) || D2(a, S.p) - D2(b, S.p))[0];

/* ---- cameras: 0 off, 1 beside the lift, 2 below the Drover, 3 from the ground ---- */
export const eye = { on: 0, F: null };
const VIEWS = [
  'Back to the aircraft',
  'Lift view: drag to turn, wheel to zoom',
  'Docking camera',
  'View from the ground',
];
export function nextEye() {
  if (state.sea) return say('No Drovers work over the sea');
  eye.on = (eye.on + 1) % 4;
  eye.F = null;
  watch.on = false;
  look.x = look.y = 0;
  say(VIEWS[eye.on]);
}
const at = V3();
export function liftCam(cam, dt, zoom) {
  if (!eye.on || state.sea || !drovers.length) return 0;
  const jump = !eye.F || (!eye.F.job && active().job);
  if (jump) eye.F = active();
  const F = eye.F,
    d = F.job,
    X = (x) => S.p.x + wrap(x - S.p.x),
    Z = (z) => S.p.z + wrap(z - S.p.z);
  if (eye.on == 2) {
    // fixed below the bridge, a little in front of the middle
    const c = cos(F.yaw),
      s = sin(F.yaw),
      p = (x, y, z, o) => o.set(X(F.x) + c * x + s * z, F.y + y, Z(F.z) - s * x + c * z);
    p(21, -9.5, 0, cam.position);
    cam.up.set(-s, 0, -c);
    cam.lookAt(p(-2 + look.x * 30, -80, look.y * 30, at));
    return 88;
  }
  const y = d ? (F.y + d.y + d.air + 20) / 2 : F.y;
  const goal = V3(X(d ? d.x : F.x), d && D2(F, d) < 500 ? y : F.y, Z(d ? d.z : F.z));
  if (d && D2(F, d) >= 500) goal.set(X(F.x), F.y, Z(F.z));
  if (jump || at.distanceTo(goal) > 700) at.copy(goal);
  at.lerp(goal, 1 - exp(-dt * 2.5));
  cam.up.set(0, 1, 0);
  if (eye.on == 1) {
    const R = clamp(300 * zoom, 60, 3000),
      a = F.yaw + 2.4 + look.x,
      e = clamp(0.14 + look.y, -0.3, 1.4);
    cam.position.set(at.x + sin(a) * cos(e) * R, at.y + sin(e) * R, at.z + cos(a) * cos(e) * R);
  } else {
    const o = d || F,
      a = o.yaw + 2.7 + look.x;
    cam.position.set(X(o.x) + sin(a) * 135 * zoom, 0, Z(o.z) + cos(a) * 135 * zoom);
    cam.position.y = -1e4;
  }
  cam.position.y = max(cam.position.y, gAt(cam.position.x, cam.position.z) + 1.8);
  cam.lookAt(at);
  return eye.on == 3 ? 72 : 50;
}

/* ---- the same three starts each time; what follows is simulation ---- */
export function scenario(k) {
  if (state.sea) return say('The lift tests work over Tevaar');
  LC.fault = 'none';
  LC.clamp = 2;
  LC.auto = true;
  if (!encounter(3300)) return say('No room for the test here');
  quiet();
  resetCrew();
  reset();
  reseed({ A: 11, B: 23, C: 37 }[k]);
  const d = dredges[0],
    F = drovers[0];
  for (const e of dredges)
    Object.assign(e, { trip: '', yard: 0, left: 0, alert: null, cover: 0, shed: 0, noted: 0 });
  buildLarks();
  resetPatrol();
  const place = (R, a) =>
    Object.assign(F, {
      x: mod(d.x + sin(a) * R),
      z: mod(d.z + cos(a) * R),
      y: d.y + OVER + 180,
      yaw: a,
    });
  if (k == 'A') {
    // no harrow near: a planned lift to new ground
    herd.shift();
    place(1700, 1);
    d.wants = 1;
    d.trip = 'field';
  } else {
    const h = herd[0],
      a = Math.atan2(wrap(h.x - d.x), wrap(h.z - d.z));
    // the Drover comes back from another trip on the far side
    place(k == 'B' ? 800 : 900, a + Math.PI);
    // it has already heard the drums
    Object.assign(h, { sure: 0.5, st: 'detecting', t: 0 });
    F.post = { x: F.x, z: F.z, t: 400 };
    if (k == 'C') LC.fault = 'jam';
  }
  nearDredge();
  S.dead = 0;
  watch.h = null;
  eye.F = null;
  say(
    {
      A: 'Test A: a planned lift to new ground',
      B: 'Test B: a harrow comes, and a Drover is not far away',
      C: 'Test C: a harrow comes, and one clamp is jammed',
    }[k],
  );
  return d;
}

/* ---- actions for the pilot: only those that make sense now ---- */
let box = null,
  list = [],
  sig = '';
const near = () => dredges.filter((d) => D2(d, S.p) < 6000).sort((a, b) => D2(a, S.p) - D2(b, S.p))[0];
export function actions() {
  const L = [],
    d = near(),
    o = sleds.filter((o) => /drive|wait|board/.test(o.st)).sort((a, b) => D2(a, S.p) - D2(b, S.p))[0],
    t = d && threat(d),
    cap = CAP[kind] || 0;
  if (state.sea || S.dead) return L;
  if (d && t && !d.drover && !d.founder && d.st != 'gone' && !d.yard && !d.left)
    L.push(['Request a lift', () => say(callLift(d))]);
  if (d && !d.left && !d.hung && d.air < 0.5 && (t || d.founder))
    L.push(['Tell the crew to leave', () => evacuate(d)]);
  if (o || (d && (t || d.founder)))
    if (cap && !cabin.goal && !cabin.aboard && S.agl < 400 && !(o && S.landed && D2(o, S.p) < 130))
      L.push([
        'Mark landing zone here',
        () => markZone() && say('Landing zone marked. The sled comes to you'),
      ]);
  if (o && S.landed && D2(o, S.p) < 130) {
    if (!cap)
      L.push([
        'No seats in the ' + Q.name,
        () => say('Change to the Khamsin or the Sirocco with C before you land'),
      ]);
    else if (!cabin.goal) L.push(['Open boarding step', () => (cabin.goal = 1)]);
    else if (o.st == 'wait' && !cabin.go && seats() > 0)
      L.push(['Take the crew aboard', () => (cabin.go = true)]);
  }
  if (cabin.goal && o?.st != 'board')
    L.push([
      cabin.aboard ? 'Close step and depart' : 'Close boarding step',
      () => {
        cabin.goal = 0;
        cabin.go = false;
        if (cabin.aboard) say(cabin.aboard + ' people aboard. Fly to a pad, to the yard or to hard rock');
      },
    ]);
  return L.slice(0, 4);
}
export function act(i) {
  list[i]?.[1]();
}
function status() {
  const d = near();
  if (!d || state.sea) return '';
  const t = threat(d),
    F = d.drover,
    s = [];
  if (t && !d.yard)
    s.push(
      d.founder
        ? 'The dredge is sinking'
        : `Harrow ${(t.D / 1000).toFixed(1)} km ${t.dir}, ${Math.round(t.t)} s`,
    );
  if (F) {
    const n = needed(F, d);
    s.push(
      `Drover ${F.id + 1}: ${STATES[F.st].toLowerCase()}${n > 0 && t ? `\nTime to hold it: ${Math.round(n)} s` : ''}`,
    );
    const bad = F.clamps.find((c) => c.q == 'fault');
    if (bad) s.push('Fault: ' + CORNER[bad.i] + ' clamp');
  } else if (d.lost2 && t) s.push('Lift stopped: ' + d.lost2);
  if (cabin.aboard) s.push(cabin.aboard + ' people aboard');
  return s.join('\n');
}
export function opsTick() {
  if (!box) {
    box = $('ops');
    box.onclick = (e) => {
      const i = e.target.dataset?.i;
      if (i !== undefined) {
        act(+i);
        e.target.blur();
      }
    };
  }
  list = state.playing ? actions() : [];
  const t = state.playing ? status() : '',
    n = t + '|' + list.map((l) => l[0]).join('|');
  if (n == sig) return;
  sig = n;
  box.hidden = !t && !list.length;
  box.replaceChildren();
  if (t) box.append(Object.assign(document.createElement('p'), { textContent: t }));
  list.forEach(([name], i) => {
    const b = document.createElement('button');
    b.dataset.i = i;
    b.textContent = i + 1 + '  ' + name;
    box.append(b);
  });
}

/* ---- part of the study panel ---- */
export const panelHtml = () =>
  '<b>Lift tests</b><div class="g"><button data-l="A">A planned</button><button data-l="B">B rescue</button><button data-l="C">C jammed</button></div>' +
  '<button data-l="cam">Lift cameras</button>' +
  '<label>Clamp fault<select data-l="fault"><option value="chance">By chance</option><option value="none">None</option><option value="jam">Winch jams</option><option value="align">Out of line</option><option value="socket">Socket damaged</option></select></label>' +
  `<label>Which clamp<select data-l="clamp">${CORNER.map((c, i) => `<option value="${i}">${c}</option>`).join('')}</select></label>` +
  ['gust', 'speed', 'dust']
    .map(
      (k, i) =>
        `<label>${['Wind on the clamps', 'Drover speed', 'Drover dust'][i]}<output>1.00</output><input type="range" data-l="${k}" min="${[0, 0.3, 0][i]}" max="${[4, 2, 2][i]}" step="0.05" value="1"></label>`,
    )
    .join('') +
  '<label class="c"><input type="checkbox" data-l="auto" checked>Dredges call for help themselves</label>' +
  '<label class="c"><input type="checkbox" data-l="marks">Cable loads and lines</label><pre data-l="out"></pre>';
export function panelClick(k) {
  if (k == 'cam') return nextEye();
  if (/^[ABC]$/.test(k)) scenario(k);
}
export function panelInput(e) {
  const k = e.dataset.l;
  if (e.type == 'checkbox') LC[k] = e.checked;
  else if (e.type == 'range') {
    LC[k] = +e.value;
    e.previousElementSibling.textContent = LC[k].toFixed(2);
  } else LC[k] = k == 'clamp' ? +e.value : e.value;
}
export function panelTick(root) {
  for (const k of ['fault', 'clamp', 'auto']) {
    const e = root.querySelector(`[data-l="${k}"]`);
    if (document.activeElement != e) e.type == 'checkbox' ? (e.checked = LC[k]) : (e.value = LC[k]);
  }
  const F = active(),
    d = F?.job;
  if (!F) return;
  root.querySelector('pre[data-l]').textContent =
    `Drover ${F.id + 1}: ${STATES[F.st]}\n${(F.slip * 3.6).toFixed(0)} km/h, ${(F.y - gAt(F.x, F.z)).toFixed(0)} m up\n` +
    `off ${F.off.toFixed(1)} m, turn ${(F.turn * 57.3).toFixed(1)}°\n` +
    F.clamps
      .map((c) => `${CORNER[c.i]}: ${c.q}${F.hung ? ' ' + (F.hung.T[c.i] / 9.81e6).toFixed(1) + ' kt' : ''}`)
      .join('\n') +
    (d ? `\ndredge ${d.i + 1}: ${NAMES[d.st]}, ${Math.round((d.held || 0) * 100)} % held` : '');
}
/* Lines from the clamps to the sockets, and lark views */
export function liftHud(g, pr) {
  if (!LC.marks || state.sea) return;
  const W = (o) => pr(V3(S.p.x + wrap(o.x - S.p.x), o.y, S.p.z + wrap(o.z - S.p.z)));
  g.save();
  g.font = '500 13px "Saira Semi Condensed",sans-serif';
  g.fillStyle = g.strokeStyle = '#ffdfb8';
  for (const F of drovers) {
    const q = W({ x: F.x, y: F.y + 45, z: F.z });
    if (q.f) g.fillText(`Drover ${F.id + 1}, ${STATES[F.st]}`, q.x, q.y);
    for (const c of F.clamps) {
      const p = W({ x: c.px, y: c.py, z: c.pz });
      if (c.q != 'in' && p.f)
        g.fillText(F.hung ? (F.hung.T[c.i] / 9.81e6).toFixed(1) + ' kt' : c.q, p.x, p.y - 12);
    }
  }
  for (const L of larks) {
    const q = W({ x: L.x, y: L.y + 6, z: L.z });
    if (q.f) g.fillText(`Lark ${L.d.i + 1}, ${L.st}`, q.x, q.y);
  }
  g.restore();
}
/* Squares on the display: the Drover that works for a near dredge, the sled and the marked zone */
export function liftPlaces() {
  const L = [];
  for (const F of drovers)
    if (F.job && D2(F, S.p) < 12000) L.push({ x: F.x, y: F.y + 48, z: F.z, n: 'Drover', m: 350 });
  for (const e of patrolPlaces()) if (D2(e, S.p) < e.far) L.push(e);
  for (const o of sleds)
    if (/drive|wait|board/.test(o.st))
      L.push({ x: o.x, y: o.y + 9, z: o.z, n: `Crew, ${o.seats + o.men.length}`, m: 60, w: 1 });
  if (zone.on && sleds.length)
    L.push({ x: zone.x, y: gAt(zone.x, zone.z) + 2, z: zone.z, n: 'Landing zone', m: 90 });
  if (cabin.aboard)
    for (const y of yards) if (D2(y, S.p) < 7000) L.push({ x: y.x, y: y.y + 15, z: y.z, n: 'Yard', m: 300 });
  return L;
}
