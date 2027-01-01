/* Voice of the helicopters: the blades slap the air four times in each turn, the tail rotor hums, the turbines whine */
import { clamp, min, ss } from './util.js';

export function makeRotorSound(AC, noise, out) {
  const bus = AC.createGain(),
    lp = AC.createBiquadFilter(),
    comp = AC.createDynamicsCompressor();
  lp.type = 'lowpass';
  comp.threshold.value = -20;
  comp.ratio.value = 5;
  bus.gain.value = 0;
  bus.connect(lp).connect(comp).connect(out);
  const gain = (v) => {
      const g = AC.createGain();
      g.gain.value = v;
      return g;
    },
    fil = (t, f, q) => {
      const b = AC.createBiquadFilter();
      b.type = t;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    },
    osc = (t, f) => {
      const o = AC.createOscillator();
      typeof t == 'string' ? (o.type = t) : o.setPeriodicWave(t);
      o.frequency.value = f;
      o.start();
      return o;
    },
    nz = (r) => {
      const n = AC.createBufferSource();
      n.buffer = noise;
      n.loop = true;
      n.playbackRate.value = r;
      n.start(0, Math.random() * 2);
      return n;
    },
    wave = (k) => {
      const re = new Float32Array(30),
        im = new Float32Array(30);
      for (let i = 1; i < 30; i++) re[i] = Math.exp(-i * k);
      return AC.createPeriodicWave(re, im);
    };
  const beat = osc(wave(0.3), 17),
    slapO = osc(wave(0.06), 17),
    parts = {};
  // a noise layer that the blades open and close
  const pulse = (k, rate, f, gate) => {
    const a = gain(0.3),
      g = gain(0),
      d = gain(0.7);
    nz(rate).connect(f).connect(a).connect(g).connect(bus);
    gate.connect(d).connect(a.gain);
    parts[k] = g.gain;
  };
  pulse('wop', 0.5, fil('lowpass', 210, 1.2), beat);
  pulse('swish', 1, fil('bandpass', 720, 0.7), beat);
  pulse('slap', 1.3, fil('bandpass', 1300, 0.9), slapO);
  const tone = (k, o, f) => {
    const g = gain(0);
    o.connect(f).connect(g).connect(bus);
    parts[k] = g.gain;
    return o;
  };
  const thump = tone('thump', osc(wave(0.5), 17), fil('lowpass', 120, 0.8)),
    tail = tone('tail', osc(wave(0.55), 79), fil('lowpass', 620, 0.8)),
    gear = tone('gear', osc('triangle', 900), fil('bandpass', 1000, 2)),
    tur = tone('tur', osc('sine', 4200), fil('highpass', 500, 0.5)),
    hiss = gain(0);
  nz(1.5)
    .connect(fil('bandpass', 2600, 0.6))
    .connect(hiss)
    .connect(bus);
  parts.hiss = hiss.gain;
  /* R: rotor state, W: speeds of both rotors */
  return (on, dist, R, tu, V, inside) => {
    const t = AC.currentTime,
      s = (p, v) => isFinite(v) && p.setTargetAtTime(v, t, 0.06);
    s(bus.gain, on * min(1.5, 34 / (dist + 12)) * (inside ? 0.8 : 1));
    if (!on) return;
    s(lp.frequency, inside ? 1100 : 9000 * Math.exp(-dist / 900));
    const f = (R.om * tu.W0 * tu.N) / 6.283,
      w = R.om ** 2,
      load = clamp(R.pw / tu.Pc, 0, 1.3),
      hit = clamp(ss(50, 84, V) * 0.6 + R.vrs + R.brs + ss(10, 16, V) * ss(28, 18, V) * 0.35, 0, 1.2);
    for (const o of [beat, slapO, thump]) s(o.frequency, Math.max(f, 0.5));
    s(parts.wop, w * (0.9 + 0.9 * load));
    s(parts.swish, w * (0.16 + 0.12 * load));
    s(parts.slap, w * (0.03 + 0.5 * hit));
    s(parts.thump, w * (0.32 + 0.3 * load + 0.3 * hit));
    s(tail.frequency, Math.max(1, (R.om * tu.tail.W * tu.tail.N) / 6.283));
    s(parts.tail, w * 0.09 * (inside ? 0.5 : 1));
    const e = clamp(R.pe / tu.P, 0, 1.2);
    s(gear.frequency, 200 + 760 * R.om);
    s(parts.gear, w * (inside ? 0.09 : 0.03) * (0.5 + load * 0.5));
    s(tur.frequency, 1500 + 2600 * R.om + 700 * e);
    s(parts.tur, R.om * (inside ? 0.03 : 0.012));
    s(parts.hiss, R.om * (0.03 + 0.1 * e));
  };
}
