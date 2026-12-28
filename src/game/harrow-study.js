/* Study panel (key I) and observation camera (key R) for the harrows */
import { V3, clamp, cos, exp, hypot, sin } from '../core/util.js';
import { S, look, state } from '../core/state.js';
import { say } from '../core/messages.js';
import { gAt, hAt, wrap } from '../world/terrain.js';
import { dredges } from '../world/dredge.js';
import { Q } from '../aircraft/data.js';
import { hour, setHour } from '../world/time.js';
import { CFG } from '../world/harrow/config.js';
import { STATES, along, away, layPath } from '../world/harrow/sim.js';
import { clearAt } from '../world/harrow/habitat.js';
import { sources } from '../world/harrow/tremor.js';
import { events, surfaceAt, trails, win } from '../world/harrow/shift.js';
import { info } from '../world/harrow/body.js';
import { load } from '../effects/harrow-sand.js';
import { addHarrow, clock, encounter, focus, force, herd } from '../world/harrow/manager.js';
import { nearDredge } from './flight.js';
import { panelClick, panelHtml, panelInput, panelTick } from './lift-study.js';
import { reset } from '../world/lift/fleet.js';
import { resetCrew } from '../world/lift/crew.js';
import { resetPatrol } from '../world/lift/patrol.js';

export const watch = { on: false, h: null };
export function toggleWatch() {
  if (state.sea) return say('No harrows live in the sea');
  watch.on = !watch.on;
  watch.h = null;
  look.x = look.y = 0;
  say(
    watch.on
      ? 'Watching a harrow. Drag to turn, wheel to zoom. The aircraft still flies'
      : 'Back to the aircraft',
  );
}
const at = V3(),
  o = { x: 0, y: 0, z: 0 };
/* Places the camera beside the animal. Returns false when there is nothing to watch */
export function watchCam(cam, dt, zoom) {
  if (!watch.on || state.sea || !herd.length) return (watch.on = false);
  const jump = !herd.includes(watch.h);
  if (jump)
    watch.h = [...herd].sort(
      (a, b) => (b.prey || b.br ? 1 : 0) - (a.prey || a.br ? 1 : 0) || away(a, S.p) - away(b, S.p),
    )[0];
  const h = watch.h,
    R = clamp(620 * h.k * zoom, 90, 6000),
    a = h.yaw + 2.2 + look.x,
    e = clamp(0.3 + look.y, 0.03, 1.4);
  along(h, h.L * 0.2, o);
  const x = S.p.x + wrap(o.x - S.p.x),
    z = S.p.z + wrap(o.z - S.p.z);
  if (jump || hypot(at.x - x, at.z - z) > 900) at.set(x, h.g, z);
  at.lerp(V3(x, h.g + 8 * h.k, z), 1 - exp(-dt * 1.4));
  cam.position.set(at.x + sin(a) * cos(e) * R, at.y + sin(e) * R, at.z + cos(a) * cos(e) * R);
  cam.position.y = Math.max(cam.position.y, gAt(cam.position.x, cam.position.z) + 3);
  cam.up.set(0, 1, 0);
  cam.lookAt(at);
  return true;
}
/* The fixed test scene (seed 417): 500 m up, a shallow harrow crosses 1 km ahead, a dredge works 2 km from it */
export function proof() {
  const h = encounter(2000);
  if (!h) return say('No room for the test scene here');
  reset();
  resetCrew();
  resetPatrol();
  h.dep = h.depWant = h.Hh + 10 * h.k;
  const d = dredges[0],
    dx = wrap(d.x - h.x),
    dz = wrap(d.z - h.z);
  h.yaw = Math.atan2(-dx, -dz);
  h.g = hAt(h.x, h.z);
  layPath(h);
  force.feed(h);
  // across its way, 1 km to the side of the point that it reaches in 20 seconds
  const l = hypot(dx, dz),
    x = h.x + (dx / l) * 320 + (dz / l) * 1000,
    z = h.z + (dz / l) * 320 - (dx / l) * 1000,
    m = (v) => ((v % 32768) + 32768) % 32768;
  S.dead = 0;
  S.landed = false;
  S.p.set(m(x), Math.max(hAt(x, z), hAt(h.x, h.z)) + 500, m(z));
  S.q.setFromAxisAngle(V3(0, 1, 0), Math.atan2(dz / l, -dx / l));
  S.v.set(-dz / l, 0, dx / l).multiplyScalar(Q.heli ? 25 : 120);
  S.w.set(0, 0, 0);
  S.pow = Math.max(S.pow, 0.6);
  watch.h = null;
  say('Test scene 417: a harrow crosses 1 km ahead');
  return h;
}
export function startEncounter() {
  if (!encounter()) return say('No room for the encounter here');
  reset();
  resetCrew();
  resetPatrol();
  nearDredge();
  S.dead = 0;
  watch.h = null;
  say('One dredge at work, one adult harrow 2 km away');
}
let box = null,
  out = null,
  map = null;
const pick = () => watch.h || focus;
export function toggleStudy() {
  if (state.sea) return say('The harrow panel works over Tevaar');
  if (box) return void (box.hidden = !box.hidden);
  box = document.createElement('div');
  box.id = 'study';
  const S1 = [
    ['speed', 'Speed', 0.3, 2],
    ['depth', 'Depth', 0.3, 2],
    ['shift', 'Moving ground', 0, 2.5],
    ['dust', 'Sand and dust', 0, 2],
    ['size', 'Size of the next one', 0.5, 1.5],
    ['cover', 'Fixed sand above it, m (0 = free)', 0, 90, 1],
    ['wind', 'Wind on the flying sand', -2, 2],
    ['hour', 'Time of day', 5, 21],
  ];
  const btn = (id, n) => `<button data-k="${id}">${n}</button>`;
  box.innerHTML =
    '<b>Harrow study</b>' +
    btn('start', 'Start encounter') +
    btn('proof', 'Test scene 417') +
    '<div class="g">' +
    btn('young', 'Add young') +
    btn('adult', 'Add adult') +
    btn('ancient', 'Add ancient') +
    '</div><div class="g">' +
    btn('down', 'Go deep') +
    btn('near', 'Near surface') +
    btn('feed', 'Hunt dredge') +
    btn('skim', 'Show its back') +
    btn('rise', 'Break out') +
    btn('back', 'Go home') +
    btn('watch', 'Watch') +
    '</div>' +
    S1.map(
      ([k, n, a, b, st = 0.05]) =>
        `<label>${n}<output></output><input type="range" data-s="${k}" min="${a}" max="${b}" step="${st}" value="${k == 'hour' ? hour : CFG[k]}"></label>`,
    ).join('') +
    [
      ['freeze', 'Freeze the harrows and the ground'],
      ['xray', 'Show the body in the sand'],
      ['marks', 'Path, tremors and states'],
      ['habitat', 'Map of places it can live'],
    ]
      .map(([k, n]) => `<label class="c"><input type="checkbox" data-c="${k}">${n}</label>`)
      .join('') +
    `<div class="g">${btn('tick', 'One step')}</div><label>Ground<select data-v>${[
      'Normal',
      'Grey sand',
      'Height',
      'Support',
    ]
      .map((n, i) => `<option value="${i}">${n}</option>`)
      .join('')}</select></label>` +
    '<canvas width="220" height="220" hidden></canvas><pre></pre>' +
    panelHtml();
  document.body.append(box);
  out = box.querySelector('pre');
  map = box.querySelector('canvas');
  box.onclick = (e) => {
    const k = e.target.dataset?.k,
      l = e.target.dataset?.l;
    if (l && e.target.tagName == 'BUTTON') {
      e.target.blur();
      return panelClick(l);
    }
    if (!k) return;
    e.target.blur();
    if (k == 'start') return startEncounter();
    if (k == 'proof') return proof();
    if (k == 'tick') return void (clock.once = 3);
    if (k == 'watch') return toggleWatch();
    if (/young|adult|ancient/.test(k)) {
      const h = addHarrow(k);
      return say(
        h
          ? 'A harrow, ' + Math.round(h.L) + ' m long, 1.5 km away'
          : 'No deep sand near enough. Fly over the dunes',
      );
    }
    const h = pick();
    if (h) force[k](h);
  };
  box.oninput = (e) => {
    if (e.target.dataset.l) return panelInput(e.target);
    const { s, c, v } = e.target.dataset;
    if (v !== undefined) CFG.view = +e.target.value;
    if (s == 'hour') {
      setHour(+e.target.value);
      return void (e.target.previousElementSibling.textContent = (+e.target.value).toFixed(1));
    }
    if (s) {
      CFG[s] = +e.target.value;
      e.target.previousElementSibling.textContent = CFG[s].toFixed(2);
    }
    if (c) CFG[c] = e.target.checked;
    map.hidden = !CFG.habitat;
  };
  box.onchange = (e) => e.target.blur();
  box
    .querySelectorAll('[data-s]')
    .forEach(
      (i) =>
        (i.previousElementSibling.textContent = (i.dataset.s == 'hour' ? hour : CFG[i.dataset.s]).toFixed(2)),
    );
}
let mt = 0;
const under = {};
export function studyTick(dt) {
  if (!box || box.hidden) return;
  box.style.display = state.playing && !state.sea ? '' : 'none';
  panelTick(box);
  const h = pick();
  if (h)
    out.textContent =
      `${h.kind} ${h.id}, ${Math.round(h.L)} m long\n${STATES[h.st]}${h.br ? ' ' + Math.round(h.br.q * 100) + ' %' : ''}\n` +
      `speed ${(h.v * 3.6).toFixed(0)} km/h, depth ${h.dep.toFixed(0)} m\nridge ${Math.max(...h.ridge.map((q) => q.a)).toFixed(1)} m, sure ${(h.sure * 100).toFixed(0)} %\n` +
      `hears ${h.hears ? h.hears.s.id + ' ' + h.hears.q.toFixed(2) : 'nothing'}\nfrom you ${(away(h, S.p) / 1000).toFixed(1)} km\n` +
      `sand above it ${(h.dep - h.Hh).toFixed(0)} m\nmoved ${(events.rise / 1000).toFixed(1)} up, ${(events.spill / 1000).toFixed(1)} back,\n ${(events.slide / 1000).toFixed(1)} sliding (1000 m³/s)\nbelow you: support ${surfaceAt(S.p.x, S.p.z, under).support.toFixed(2)}\n` +
      `grains ${load.spray} spray, ${load.clump} clumps,\n ${load.dust} dust\nbody ${Math.round(info.tris / 1000)} k triangles\nground layer ${win.ms.toFixed(1)} ms a step\n ${win.kb | 0} kB sent, ${trails.length} old wakes`;
  if (CFG.habitat && (mt -= dt) < 0) {
    mt = 1;
    drawMap();
  }
}
function drawMap() {
  const g = map.getContext('2d'),
    n = 110,
    W = 16384;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const c = clearAt(S.p.x + ((i + 0.5) / n - 0.5) * W, S.p.z + ((j + 0.5) / n - 0.5) * W);
      g.fillStyle = c <= 0 ? '#3a3f45' : c < 170 ? '#8d6f4a' : '#d9a765';
      g.fillRect(i * 2, j * 2, 2, 2);
    }
  const dot = (x, z, c) => {
    g.fillStyle = c;
    g.fillRect(110 + (wrap(x - S.p.x) / W) * 220 - 3, 110 + (wrap(z - S.p.z) / W) * 220 - 3, 6, 6);
  };
  for (const s of sources.values()) dot(s.x, s.z, '#fff');
  for (const h of herd) dot(h.x, h.z, '#7a1f0c');
}
/* Path, sources and states over the picture. pr = projection to the screen */
export function studyHud(g, pr) {
  if (!CFG.marks || state.sea) return;
  const W = (x, y, z) => pr(V3(S.p.x + wrap(x - S.p.x), y, S.p.z + wrap(z - S.p.z)));
  g.save();
  g.font = '500 13px "Saira Semi Condensed",sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 2;
  for (const h of herd) {
    if (away(h, S.p) > 12000) continue;
    g.strokeStyle = '#ffb45c';
    g.beginPath();
    let pen = 0;
    for (let i = 0; i <= 24; i++) {
      along(h, (i / 24) * h.L, o);
      const q = W(o.x, gAt(o.x, o.z) + 2, o.z);
      q.f ? (pen++ ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)) : (pen = 0);
    }
    g.stroke();
    const a = W(h.x, h.g + 40, h.z),
      b = h.way && W(h.way.x, gAt(h.way.x, h.way.z) + 5, h.way.z);
    g.fillStyle = '#ffdfb8';
    if (a.f) g.fillText(STATES[h.st] + ', ' + Math.round(h.dep) + ' m deep', a.x, a.y);
    if (a.f && b?.f) {
      g.setLineDash([6, 6]);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
      g.setLineDash([]);
    }
  }
  for (const s of sources.values()) {
    const q = W(s.x, gAt(s.x, s.z) + 10, s.z);
    if (!q.f || s.id == 'aircraft') continue;
    g.strokeStyle = '#fff';
    g.beginPath();
    g.arc(q.x, q.y, 8 + 22 * s.power, 0, 7);
    g.stroke();
    g.fillText('Tremor ' + s.power.toFixed(2), q.x, q.y - 34);
  }
  g.restore();
}
