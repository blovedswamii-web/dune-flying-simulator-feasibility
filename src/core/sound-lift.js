/* Sound of a Drover: slow paddles, deep engines, winches, cables under load. Single sounds follow real events */
import { $, clamp, hypot, sin, ss } from './util.js';
import { S, ST, state } from './state.js';
import { AC, au } from './sound.js';
import { cam } from './renderer.js';
import { nearF, nearFD } from '../world/lift/draw.js';

let V = null,
  last = 0,
  rel = 0,
  creak = 3,
  was = {};
function make() {
  const o = AC.createGain(),
    far = AC.createBiquadFilter(),
    pan = AC.createStereoPanner();
  far.type = 'lowpass';
  o.gain.value = 0;
  o.connect(far).connect(pan).connect(au.out);
  const nz = (ty, f, q, r = 1) => {
      const s = AC.createBufferSource(),
        b = AC.createBiquadFilter(),
        g = AC.createGain();
      s.buffer = au.noise;
      s.loop = true;
      s.playbackRate.value = r;
      b.type = ty;
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = 0;
      s.connect(b).connect(g).connect(o);
      s.start(0, Math.random() * 2);
      return { b, g };
    },
    os = (t, f, cut) => {
      const s = AC.createOscillator(),
        b = AC.createBiquadFilter(),
        g = AC.createGain();
      s.type = t;
      s.frequency.value = f;
      b.type = 'lowpass';
      b.frequency.value = cut;
      g.gain.value = 0;
      s.connect(b).connect(g).connect(o);
      s.start();
      return { o: s, g, f };
    };
  return {
    out: o,
    far,
    pan,
    eng: [os('sawtooth', 21, 95), os('sawtooth', 31.6, 120), os('triangle', 42.4, 240)],
    air: nz('lowpass', 240, 0.9, 0.7), // the paddles
    cool: nz('bandpass', 900, 0.7),
    winch: os('sawtooth', 118, 640),
    strain: nz('bandpass', 170, 7, 0.5), // cables under load
    sand: nz('highpass', 1700, 0.4),
  };
}
function strike(f, g, len, wait = 0) {
  const t = AC.currentTime + wait;
  for (const k of [1, 2.31, 3.94, 6.1]) {
    const o = AC.createOscillator(),
      a = AC.createGain();
    o.frequency.setValueAtTime(f * k, t);
    o.frequency.exponentialRampToValueAtTime(f * k * 0.9, t + len);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(g / k, t + 0.008);
    a.gain.exponentialRampToValueAtTime(0.0006, t + len / Math.sqrt(k));
    o.connect(a).connect(V.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }
}
export function liftSound(dt) {
  if (!au || !dt) return;
  const F = nearF,
    D = nearFD,
    on = F && !state.sea && D < 7000;
  if (!V) {
    if (!on) return;
    V = make();
  }
  const t = AC.currentTime,
    s = (p, v, k = 0.12) => isFinite(v) && p.setTargetAtTime(v, t, k);
  if (!on || !$('snd').checked) return s(V.out.gain, 0);
  rel += (clamp((last - D) / dt, -340, 340) - rel) * Math.min(1, dt * 2);
  last = D;
  const inside = state.view == 1 ? 0.5 : 1,
    dop = 1 / (1 - clamp(rel / 340, -0.6, 0.6)),
    held = F.hung ? clamp(F.hung.held) : 0,
    e = F.effort || 0.4;
  s(V.out.gain, ((1.15 * inside) / (1 + (D / 210) ** 1.3)) * (state.playing ? 1 : 0));
  // only the deep part crosses the desert, and dust takes even more of the high part
  s(V.far.frequency, (150 + 7500 * Math.exp((-D / 480) * (1 + 1.5 * ST.near))) * (0.4 + 0.6 * inside));
  const r = cam.matrixWorld.elements,
    dx = F.vx1 - cam.position.x,
    dz = F.vz1 - cam.position.z;
  s(V.pan.pan, clamp((dx * r[0] + dz * r[2]) / (hypot(dx, dz) + 90), -0.8, 0.8));
  V.eng.forEach((g, i) => {
    s(g.o.frequency, g.f * (0.8 + 0.2 * e - 0.1 * held) * dop);
    s(g.g.gain, (0.12 + 0.16 * e + 0.12 * held) * (i == 2 ? 0.5 : 1));
  });
  const beat = 0.5 + 0.5 * sin(F.ra * 6);
  s(V.air.g.gain, (0.18 + 0.4 * e) * (0.55 + 0.45 * beat), 0.05);
  s(V.air.b.frequency, (170 + 120 * beat + 60 * e) * dop, 0.05);
  s(V.cool.g.gain, 0.035 * e + 0.03 * held);
  let move = 0;
  F.clamps.forEach((c, i) => {
    const w = (was[F.id * 4 + i] ??= { q: c.q, spin: c.spin });
    move += Math.abs(c.spin - w.spin) / dt;
    w.spin = c.spin;
    if (w.q == c.q) return;
    if (D < 2500) {
      if (c.q == 'close') strike(88, 0.24, 0.7); // the clamp meets the socket
      if (c.q == 'shut') (strike(57, 0.42, 1.5), strike(140, 0.16, 0.4, 0.09)); // the jaws lock
      if (c.q == 'fault') (strike(210, 0.2, 0.3), strike(190, 0.2, 0.3, 0.22));
      if (c.q == 'up' && w.q == 'shut') strike(74, 0.22, 0.6);
    }
    w.q = c.q;
  });
  s(V.winch.g.gain, clamp(move * 0.02, 0, 0.09));
  s(V.winch.o.frequency, (92 + clamp(move * 7, 0, 90) - 24 * held) * dop);
  const pull = F.st == 'tensioning' ? 1 : F.st == 'lifting' ? 0.55 : 0.16;
  s(V.strain.g.gain, held * pull * 0.5 * (0.7 + 0.3 * sin(t * 5)));
  s(V.strain.b.frequency, 120 + 130 * held + 12 * sin(t * 3));
  s(V.sand.g.gain, 0.06 * (F.job?.shed || 0));
  creak -= dt * (held > 0.05 ? 0.25 + 2.2 * pull : 0);
  if (creak < 0) {
    creak = 1.2 + Math.random() * 3;
    if (D < 1800) strike(30 + Math.random() * 26, 0.16 + 0.16 * pull, 2.2);
  }
}
/* Low vibration that reaches the pilot below or beside a Drover, 0-1 */
export const liftShake = () =>
  nearF && !state.sea ? ss(260, 70, nearFD) * (0.3 + 0.7 * (nearF.effort || 0)) * (S.landed ? 1 : 0.7) : 0;
