/* Sound, made in the browser */
import { $, abs, clamp, max, min, sin, ss } from './util.js';
import { S, ST, state } from './state.js';
import { U, cam } from './renderer.js';
import { makeWings } from './sound-wings.js';
import { makeHeavy } from './sound-heavy.js';
import { makeRotorSound } from './sound-rotor.js';
import { RO } from '../aircraft/heli/config.js';
import { TU } from '../aircraft/sirocco/tuning.js';
import { O } from '../aircraft/sirocco/tuning.js';
import { near } from '../world/lift/patrol.js';
import { stormEdge } from '../world/landing.js';
import { bigH, bigU } from '../world/waves.js';
import { flareFar, rigFar } from '../world/rig/rig.js';
import { ARMS, Q, kind } from '../aircraft/data.js';

export function noiseHit(f, g, len, delay = 0) {
  if (!au) return;
  const n = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    a = AC.createGain(),
    t = AC.currentTime + delay;
  n.buffer = au.noise;
  b.type = 'lowpass';
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(60, t + len);
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + len);
  n.connect(b).connect(a).connect(au.out);
  n.start(t, Math.random());
  n.stop(t + len);
}
/* For the checks: listen to the finished mix */
export const tap = () => {
  const a = AC.createAnalyser();
  a.fftSize = 32768;
  au.out.connect(a);
  return { AC, a };
};
export function gunSound(on) {
  if (!au) return;
  if (!au.gun) {
    const n = AC.createBufferSource(),
      b = AC.createBiquadFilter(),
      m = AC.createGain(),
      g = AC.createGain(),
      o = AC.createOscillator(),
      d = AC.createGain();
    n.buffer = au.noise;
    n.loop = true;
    b.type = 'lowpass';
    b.frequency.value = 1500;
    m.gain.value = 0.5;
    o.type = 'square';
    d.gain.value = 0.5;
    o.connect(d).connect(m.gain);
    g.gain.value = 0;
    n.connect(b).connect(m).connect(g).connect(au.out);
    n.start();
    o.start();
    au.gun = { g, o };
  }
  au.gun.o.frequency.value = ARMS[kind].rps;
  au.gun.g.gain.setTargetAtTime(on ? 1.5 : 0, AC.currentTime, on ? 0.01 : 0.05);
}
export function thunder(d) {
  if (!au || !$('snd').checked) return;
  const s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    g = AC.createGain(),
    t = AC.currentTime + d / 340;
  s.buffer = au.noise;
  s.loop = true;
  b.type = 'lowpass';
  b.frequency.setValueAtTime(260, t);
  b.frequency.exponentialRampToValueAtTime(50, t + 3);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(clamp(900 / d, 0.25, 1.3), t + 0.09);
  g.gain.exponentialRampToValueAtTime(0.001, t + 3.6);
  s.connect(b).connect(g).connect(au.out);
  s.start(t);
  s.stop(t + 3.8);
}
export let AC, au;
export function sound() {
  if (AC || !$('snd').checked) return;
  try {
    AC = new AudioContext();
    const n = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate),
      d = n.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      l = l * 0.94 + w * 0.06;
      d[i] = l * 3.2 + w * 0.12;
    }
    const out = AC.createGain();
    out.connect(AC.destination);
    out.gain.value = 0.55;
    const nz = (ty, f, q) => {
      const s = AC.createBufferSource(),
        b = AC.createBiquadFilter(),
        g = AC.createGain();
      s.buffer = n;
      s.loop = true;
      b.type = ty;
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = 0;
      s.connect(b).connect(g).connect(out);
      s.start(0, Math.random() * 2);
      return { b, g };
    };
    const os = (t, f) => {
      const o = AC.createOscillator(),
        g = AC.createGain();
      o.type = t;
      o.frequency.value = f;
      g.gain.value = 0;
      o.connect(g).connect(out);
      o.start();
      return { o, g };
    };
    au = {
      jet: nz('lowpass', 500, 0.5),
      fan: os('sine', 300),
      out,
      noise: n,
      wings: makeWings(AC, n, out),
      heavy: makeHeavy(AC, n, out),
      rotor: makeRotorSound(AC, n, out),
      other: makeHeavy(AC, n, out),
      roar: nz('lowpass', 420, 0.6),
      hiss: nz('highpass', 2600, 0.4),
      wind: nz('bandpass', 500, 0.5),
      rig: nz('lowpass', 170, 2.2),
      fire: nz('bandpass', 330, 0.7),
      surf: nz('lowpass', 620, 0.5),
      beat: nz('lowpass', 150, 1.2),
      tur: os('triangle', 160),
      tu2: os('sine', 610),
    };
  } catch (e) {
    AC = null;
  }
}
export function mix() {
  if (!au) return;
  const t = AC.currentTime,
    s = (p, v) => isFinite(v) && p.setTargetAtTime(v, t, 0.05),
    on = state.playing && $('snd').checked ? 1 : 0,
    V = S.ias || 0;
  s(au.out.gain, 0.55 * on);
  s(au.wind.b.frequency, 250 + min(V, 160) * 9);
  const q = max(
    ST.near,
    ST.i * 0.35 * ss(1500, 0, stormEdge()),
    state.sea ? 1.1 * ss(2600, 100, abs(bigU(S.p.x, S.p.z))) : 0,
  );
  s(au.roar.g.gain, q * (0.75 + 0.25 * sin(U.uTime.value * 1.3)));
  s(au.hiss.g.gain, ST.near * 0.11);
  // the engines of the rig and its flare, and the surf of the rollers
  const rd = state.sea ? rigFar(S.p) : 1e9,
    fd = state.sea ? flareFar(S.p) : 1e9,
    ear = state.view == 1 ? 0.45 : 1;
  s(au.rig.g.gain, 0.75 * ear * ss(1700, 260, rd));
  s(au.fire.g.gain, 0.9 * ear * ss(700, 60, fd) ** 2);
  s(au.surf.g.gain, state.sea ? ear * ss(420, 30, S.p.y) * (0.12 + 0.6 * ss(4, 40, bigH(S.p.x, S.p.z))) : 0);
  // the wind is louder in a dive, and it is all that remains in a glide
  s(
    au.wind.g.gain,
    clamp(V / 120 / Q.vs) ** 1.6 *
      0.5 *
      (1 + 0.9 * (S.tuck || 0) + 0.9 * (S.gld || 0)) *
      (state.view == 1 ? 0.6 : 1),
  );
  const j = Q.jet ? 1 : 0;
  const D = cam.position.distanceTo(S.p),
    inside = state.view == 1 && state.playing ? 1 : 0;
  au.wings(j || Q.heavy || Q.rotor ? 0 : on, D);
  au.heavy(Q.heavy ? on : 0, D, O, S, inside);
  au.rotor(Q.rotor ? on : 0, D, RO, TU, V, inside);
  if (near.e)
    au.other(
      near.D < 2600 && !state.sea ? on * (inside ? 0.4 : 0.8) : 0,
      near.D,
      near.e.o,
      near.e.s,
      0,
      near.side,
    );
  s(au.beat.g.gain, j * (S.ab * 1.3 + S.eff * 0.35));
  s(au.jet.g.gain, j * (0.12 + S.eff * 0.55 + S.ab * 0.6));
  s(au.jet.b.frequency, 260 + S.eff * 700);
  s(au.fan.o.frequency, 300 + S.hm * 1500 * (0.6 + 0.4 * min(S.eff, 1)));
  s(au.fan.g.gain, j * S.hm * 0.035);
  s(au.tur.o.frequency, 95 + (S.eff || 0) * 120);
  s(au.tur.g.gain, j * 0.02 + j * (S.eff || 0) * 0.035);
  s(au.tu2.o.frequency, 420 + (S.eff || 0) * 520);
  s(au.tu2.g.gain, j * (S.eff || 0) * 0.008);
}
/* A motor that runs up: start-up, landing gear, wing locks */
export function whine(len) {
  if (!au || !$('snd').checked) return;
  const o = AC.createOscillator(),
    f = AC.createBiquadFilter(),
    g = AC.createGain(),
    t = AC.currentTime;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(70, t);
  o.frequency.exponentialRampToValueAtTime(410, t + len * 0.7);
  o.frequency.exponentialRampToValueAtTime(240, t + len);
  f.type = 'bandpass';
  f.frequency.value = 900;
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.09, t + len * 0.3);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(f).connect(g).connect(au.out);
  o.start(t);
  o.stop(t + len);
}
export function thump(v) {
  if (!au || !$('snd').checked) return;
  const o = AC.createOscillator(),
    g = AC.createGain(),
    t = AC.currentTime;
  o.frequency.setValueAtTime(95, t);
  o.frequency.exponentialRampToValueAtTime(34, t + 0.25);
  g.gain.setValueAtTime(min(0.9, 0.2 + v * 0.2), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  o.connect(g).connect(au.out);
  o.start(t);
  o.stop(t + 0.45);
}
export function ping() {
  if (!au) return;
  [660, 990].forEach((f, i) => {
    const o = AC.createOscillator(),
      g = AC.createGain(),
      t = AC.currentTime + i * 0.14;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    o.connect(g).connect(au.out);
    o.start(t);
    o.stop(t + 1.2);
  });
}
