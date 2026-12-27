/* Sound of the dredge: each system has its own voice and stops at its own rate */
import { $, clamp, sin, ss } from './util.js';
import { S, state } from './state.js';
import { AC, au } from './sound.js';
import { cam } from './renderer.js';
import { nearD, nearest } from '../world/dredge.js';

let V = null,
  hit = 0,
  creak = 6,
  last = 0,
  rel = 0;
function make() {
  const out = AC.createGain(),
    far = AC.createBiquadFilter();
  far.type = 'lowpass';
  out.gain.value = 0;
  out.connect(far).connect(au.out);
  const nz = (ty, f, q, rate = 1) => {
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
      s.connect(b).connect(g).connect(out);
      s.start(0, Math.random() * 2);
      return { s, b, g };
    },
    os = (t, f, cut) => {
      const o = AC.createOscillator(),
        b = AC.createBiquadFilter(),
        g = AC.createGain();
      o.type = t;
      o.frequency.value = f;
      b.type = 'lowpass';
      b.frequency.value = cut;
      g.gain.value = 0;
      o.connect(b).connect(g).connect(out);
      o.start();
      return { o, g, f };
    };
  return {
    out,
    far,
    eng: [os('sawtooth', 27, 130), os('sawtooth', 27.7, 150), os('triangle', 54.3, 300)],
    pump: os('sawtooth', 148, 520), // hydraulic motors
    fan: nz('bandpass', 620, 0.8),
    drum: nz('lowpass', 210, 2.2, 0.6),
    grind: nz('bandpass', 1500, 0.6, 0.8), // sand on steel
    belt: nz('bandpass', 380, 3, 0.7),
    fall: nz('highpass', 1900, 0.4),
    lift: nz('lowpass', 330, 0.8),
  };
}
/* One short metal sound */
function clank(f, g, len) {
  const t = AC.currentTime;
  for (const k of [1, 2.76, 5.4]) {
    const o = AC.createOscillator(),
      a = AC.createGain();
    o.frequency.setValueAtTime(f * k, t);
    o.frequency.exponentialRampToValueAtTime(f * k * 0.93, t + len);
    a.gain.setValueAtTime(g / k, t);
    a.gain.exponentialRampToValueAtTime(0.0008, t + len / Math.sqrt(k));
    o.connect(a).connect(V.out);
    o.start(t);
    o.stop(t + len);
  }
}
export function dredgeSound(dt) {
  if (!au || !dt) return;
  const d = nearest,
    D = nearD,
    on = d && !state.sea && D < 5200;
  if (!V) {
    if (!on) return;
    V = make();
  }
  const t = AC.currentTime,
    s = (p, v, k = 0.12) => isFinite(v) && p.setTargetAtTime(v, t, k);
  if (!on || !$('snd').checked) return s(V.out.gain, 0);
  // loud near the machine; only the low rumble crosses the desert
  rel += (clamp((last - D) / dt, -340, 340) - rel) * Math.min(1, dt * 2);
  last = D;
  const q = 1 / (1 + (D / 170) ** 1.35),
    in1 = state.view == 1 ? 0.55 : 1,
    dop = 1 / (1 - clamp(rel / 340, -0.6, 0.6));
  s(V.out.gain, 1.5 * q * in1 * (state.playing ? 1 : 0));
  s(V.far.frequency, (180 + 9000 * Math.exp(-D / 420)) * in1);
  const T = d.fa,
    str = d.warn * (d.st == 'overload' ? 1 : 0.2);
  V.eng.forEach((e, i) => {
    s(
      e.o.frequency,
      e.f * (0.45 + 0.55 * d.pow + 0.12 * d.load) * (1 - 0.13 * str + 0.03 * str * sin(t * 9)) * dop,
    );
    s(e.g.gain, d.pow * (0.2 + 0.12 * d.load) * (i == 2 ? 0.6 : 1));
  });
  s(V.pump.o.frequency, (90 + 80 * d.pow + 40 * str) * dop);
  const move = Math.abs(d.intake - (d.li ?? d.intake)) / dt;
  d.li = d.intake;
  s(V.pump.g.gain, 0.012 * d.pow + Math.min(0.1, move * 0.9));
  s(V.fan.g.gain, 0.1 * d.pow * d.pow);
  s(V.fan.b.frequency, (260 + 480 * d.pow) * dop);
  s(V.drum.g.gain, d.drum * (0.3 + 0.5 * d.feed) * (1 + 0.35 * sin(d.da * 8)), 0.04);
  s(V.grind.g.gain, d.feed * 0.13 * (1 + 0.4 * str));
  s(V.belt.g.gain, d.belt * 0.1 * (1 + 0.5 * sin(d.ba * 3.9)), 0.03);
  s(V.fall.g.gain, d.waste * 0.035);
  const L = d.lifter;
  s(
    V.lift.g.gain,
    L
      ? (0.35 + 0.5 * L.ten) * ss(900, 60, Math.hypot(L.y - S.p.y, 40)) * (0.75 + 0.25 * sin(T * 2 + t * 38))
      : 0,
    0.03,
  );
  // track shoes strike the ground one after the other
  hit += (Math.abs(d.v) * dt) / 0.7;
  if (hit > 1) {
    hit = 0;
    if (D < 900 && d.air < 0.1) clank(70 + Math.random() * 60, 0.16 + 0.12 * Math.random(), 0.35);
  }
  creak -= dt * (0.5 + d.v + 2 * str + (L && L.q == 3 ? 4 : 0));
  if (creak < 0) {
    creak = 4 + Math.random() * 6;
    if (D < 1500) clank(38 + Math.random() * 22, 0.32, 1.9);
  }
}
/* Strong low vibration on the ground and in the air near the machine, 0-1 */
export const rumble = () =>
  nearest && !state.sea
    ? (nearest.drum * nearest.feed * 0.7 + nearest.pow * 0.3) *
      ss(230, 60, cam.position.distanceTo({ x: nearest.vx, y: nearest.y + 12, z: nearest.vz }))
    : 0;
