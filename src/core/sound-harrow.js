/* Sound of a harrow: pressure in the ground, grinding sand, the beat of the fringe. No roar.
   What comes through the air arrives late, one second for each 340 m. What comes through the wheels does not */
import { $, clamp, sin, ss } from './util.js';
import { S, ST, state } from './state.js';
import { AC, au } from './sound.js';
import { cam } from './renderer.js';
import { slides } from '../world/harrow/shift.js';
import { focus, focusD } from '../world/harrow/manager.js';

let V = null,
  who = 0,
  sigh = 8;
function make() {
  const out = AC.createGain(),
    late = AC.createDelay(14),
    far = AC.createBiquadFilter(),
    body = AC.createGain(); // through the wheels and the seat
  far.type = 'lowpass';
  out.gain.value = body.gain.value = 0;
  out.connect(late).connect(far).connect(au.out);
  body.connect(au.out);
  const nz = (to, ty, f, q, rate) => {
    const s = AC.createBufferSource(),
      b = AC.createBiquadFilter(),
      g = AC.createGain();
    s.buffer = au.noise;
    s.loop = true;
    s.playbackRate.value = rate;
    b.type = ty;
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.value = 0;
    s.connect(b).connect(g).connect(to);
    s.start(0, Math.random() * 2);
    return { s, b, g };
  };
  return {
    out,
    late,
    far,
    body,
    deep: nz(out, 'lowpass', 62, 1.5, 0.35),
    grind: nz(out, 'bandpass', 240, 0.7, 0.5),
    beat: nz(out, 'lowpass', 120, 3, 0.45), // pressure of the fringe
    grain: nz(out, 'bandpass', 1700, 0.5, 0.8),
    fall: nz(out, 'highpass', 2300, 0.4, 1),
    skin: nz(out, 'bandpass', 420, 9, 0.6), // plates that slide on each other
    seat: nz(body, 'lowpass', 55, 2, 0.4),
  };
}
/* A long, low breath of air */
function breath(g, k) {
  const t = AC.currentTime;
  for (const f of [31, 46.5, 64]) {
    const o = AC.createOscillator(),
      a = AC.createGain(),
      l = AC.createBiquadFilter();
    o.type = 'triangle';
    l.type = 'lowpass';
    l.frequency.value = 180;
    o.frequency.setValueAtTime(f / Math.sqrt(k), t);
    o.frequency.linearRampToValueAtTime((f * 0.8) / Math.sqrt(k), t + 5);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(g, t + 1.6);
    a.gain.exponentialRampToValueAtTime(0.0005, t + 5.5);
    o.connect(l).connect(a).connect(V.out);
    o.start(t);
    o.stop(t + 5.6);
  }
}
export function harrowSound(dt) {
  if (!au || !dt) return;
  const h = focus,
    on = h && !state.sea && focusD < 9000 && state.playing;
  if (!V) {
    if (!on) return;
    V = make();
  }
  const t = AC.currentTime,
    s = (p, v, k = 0.25) => isFinite(v) && p.setTargetAtTime(v, t, k);
  if (!on || !$('snd').checked) {
    s(V.out.gain, 0);
    return s(V.body.gain, 0);
  }
  const D = focusD,
    delay = clamp(D / 340, 0, 13.5);
  // another animal: its sound starts at its own distance, without a slide in pitch
  if (who != h.id) {
    who = h.id;
    V.late.delayTime.cancelScheduledValues(t);
    V.late.delayTime.setValueAtTime(delay, t);
  } else s(V.late.delayTime, delay, 1.2);
  const cab = state.view == 1 ? 0.5 : 1,
    ridge = Math.max(...h.ridge.map((q) => q.a)) / (8 * h.k),
    open = Math.max(...h.ridge.map((q) => q.o)),
    q = 1 / (1 + (D / (330 * h.k + 90)) ** 1.5),
    e = h.br ? ss(0.12, 0.33, h.br.q) * (1 - ss(0.62, 1, h.br.q)) : 0,
    act = clamp(ridge * 0.6 + 0.2) * clamp(0.3 + h.v / 16);
  s(V.out.gain, 1.7 * q * cab * (1 - 0.45 * ST.near));
  s(V.far.frequency, (120 + 7000 * Math.exp(-D / 650)) * cab);
  s(V.deep.g.gain, 0.5 * act + 0.7 * e);
  s(V.grind.g.gain, 0.24 * act * (0.8 + 0.2 * sin(t * 0.7)) + 0.5 * e);
  s(V.beat.g.gain, (0.2 + 0.5 * act) * (0.5 + 0.5 * sin(h.phase * 3)) ** 2, 0.06);
  s(V.grain.g.gain, 0.1 * clamp(ridge) + 0.34 * open);
  s(V.fall.g.gain, 0.09 * (h.shed || 0) + 0.02 * clamp(slides.n / 60) + 0.1 * e);
  s(V.skin.g.gain, 0.14 * open * clamp(Math.abs(h.w) * 60 + 0.25) * (0.5 + 0.5 * sin(t * 2.3)));
  s(V.skin.b.frequency, 330 + 140 * sin(t * 0.31));
  // the wheels stand on the ground that shakes
  const w = S.landed && state.view != 3 ? ss(1100 * h.k + 100, 60, D) * (0.25 + clamp(ridge)) : 0;
  s(V.body.gain, w * (state.view == 1 ? 1.2 : 0.7));
  s(V.seat.g.gain, 0.6 * (0.6 + 0.4 * sin(h.phase * 3)));
  sigh -= dt * (open > 0.3 ? 1.5 : 0.12);
  if (sigh < 0) {
    sigh = 9 + Math.random() * 9;
    if (D < 5000) breath(0.05 + 0.14 * e, h.k);
  }
}
