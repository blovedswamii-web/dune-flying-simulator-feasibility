/* The Khamsin's voice: a dense, low, pulsing buzz with blades that cut the air and joints that knock.
   One voice is for the pilot's aircraft, and one is for the nearest patrol aircraft.
   update(on, dist, o, s, inside): o is the state of the wing system, s holds fold, gear, gld and jt */
import { abs, clamp, lerp, max, min, ss } from './util.js';

export function makeHeavy(AC, noise, out) {
  const bus = AC.createGain(),
    lp = AC.createBiquadFilter(),
    pan = AC.createStereoPanner(),
    comp = AC.createDynamicsCompressor();
  lp.type = 'lowpass';
  comp.threshold.value = -18;
  comp.ratio.value = 6;
  bus.connect(lp).connect(comp).connect(pan).connect(out);
  bus.gain.value = 0;
  const gain = (v = 0) => {
      const g = AC.createGain();
      g.gain.value = v;
      return g;
    },
    fil = (type, f, q) => {
      const b = AC.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    },
    osc = (type, f) => {
      const o = AC.createOscillator();
      typeof type == 'string' ? (o.type = type) : o.setPeriodicWave(type);
      o.frequency.value = f;
      o.start();
      return o;
    },
    nz = (rate) => {
      const n = AC.createBufferSource();
      n.buffer = noise;
      n.loop = true;
      n.playbackRate.value = rate;
      n.start(0, Math.random() * 2);
      return n;
    },
    wave = (k) => {
      const re = new Float32Array(28),
        im = new Float32Array(28);
      for (let i = 1; i < 28; i++) re[i] = Math.exp(-i * k);
      return AC.createPeriodicWave(re, im);
    };
  /* Each layer: a source, and a gate that the wing stroke opens. floor: what stays between two strokes */
  const beat = osc(wave(0.24), 3), // broad pulse: the push of the blades
    snap = osc(wave(0.07), 3); // short pulse: the ends of the stroke
  const layer = (src, filter, gate) => {
    const a = gain(0),
      g = gain(0),
      d = gain(0);
    src.forEach((x) => x.connect(filter));
    filter.connect(a).connect(g).connect(bus);
    gate.connect(d).connect(a.gain);
    return { f: filter, floor: a.gain, depth: d.gain, g: g.gain };
  };
  const sub = [osc('sine', 40), osc('triangle', 61)],
    saw = [osc('sawtooth', 56), osc('sawtooth', 56.6), osc('square', 28)],
    push = layer([nz(0.55)], fil('lowpass', 190, 1.3), beat),
    blow = layer(sub, fil('lowpass', 150, 0.8), beat),
    buzz = layer(saw, fil('lowpass', 360, 3), beat),
    cut = layer([nz(1.2)], fil('bandpass', 1500, 1.4), beat),
    knock = layer([nz(1)], fil('bandpass', 640, 9), snap),
    clank = layer([nz(1.4)], fil('bandpass', 2150, 14), snap);
  // engines, hydraulics, frame and boosters do not follow the stroke
  const plain = (src, filter) => {
      const g = gain(0);
      src.forEach((x) => x.connect(filter));
      filter.connect(g).connect(bus);
      return { f: filter, g: g.gain };
    },
    e1 = osc('sawtooth', 33),
    e2 = osc('sawtooth', 49.7),
    e3 = osc('triangle', 214),
    eng = plain([e1, e2], fil('lowpass', 170, 2)),
    gearb = plain([e3], fil('bandpass', 260, 2)),
    hyd = plain([nz(0.8)], fil('bandpass', 480, 3)),
    s1 = osc('sine', 27),
    frame = plain([s1], fil('lowpass', 90, 0.7)),
    boost = plain([nz(0.7)], fil('lowpass', 260, 0.8));
  let last = [0, 0];
  return (on, dist, o, s0, inside, side = 0) => {
    const t = AC.currentTime,
      s = (p, v, k = 0.06) => isFinite(v) && p.setTargetAtTime(v, t, k),
      f = o.f,
      load = clamp(o.load, 0, 1.4),
      amp = clamp(o.A / 0.5, 0, 1.4),
      far = inside ? 1 : clamp(40 / max(dist, 22), 0.03, 1.4),
      elec = ss(0.02, 0.2, o.boot),
      merge = ss(4, 10, f), // beats become a roar
      mv = min(1, (abs(s0.fold - last[0]) + abs(s0.gear - last[1])) * 50);
    last = [s0.fold, s0.gear];
    s(bus.gain, on * far, 0.08);
    s(pan.pan, side);
    s(lp.frequency, inside ? 330 + 240 * load : 250 + 7600 * Math.exp(-dist / 420), 0.1);
    for (const b of [beat, snap]) s(b.frequency, max(0.5, f * 2), 0.03);
    for (const [L, a, b, c, d] of [
      [push, 0.1, 0.36, 0.75, 0.42],
      [blow, 0.05, 0.3, 0.8, 0.5],
      [buzz, 0.0, 0.34, 0.5, 0.4],
      [cut, 0.02, 0.16, 0.5, 0.34],
      [knock, 0, 0, 0.5, 0.42],
      [clank, 0, 0, 0.42, 0.3],
    ]) {
      s(L.floor, lerp(a, b, merge));
      s(L.depth, lerp(c, d, merge));
    }
    s(push.f.frequency, 130 + 190 * load + 70 * merge);
    s(push.g, amp * (1.1 + 1.1 * load) * (inside ? 0.7 : 1));
    s(sub[0].frequency, 30 + f * 1.15);
    s(sub[1].frequency, 46 + f * 1.7);
    s(blow.g, amp * (0.55 + 0.4 * load));
    s(saw[0].frequency, max(8, f * 6));
    s(saw[1].frequency, max(8, f * 6 * 1.011 + 0.5));
    s(saw[2].frequency, max(6, f * 3));
    s(buzz.f.frequency, 170 + 420 * load + 16 * f);
    s(buzz.g, ss(2.5, 9, f) * amp * (0.13 + 0.2 * load));
    s(cut.f.frequency, 900 + 95 * f + 700 * load);
    s(cut.g, amp * merge * (0.12 + 0.2 * load + 0.1 * (o.fast || 0)));
    s(knock.g, amp * elec * (0.5 + 0.6 * load));
    s(clank.g, amp * elec * (0.18 + 0.5 * (o.act || 0) + 0.2 * load));
    s(e1.frequency, 22 + 11 * elec + 0.9 * f + 5 * load);
    s(e2.frequency, 33 + 16.7 * elec + 1.35 * f + 7 * load);
    s(e3.frequency, 90 + 124 * elec + 11 * f);
    s(eng.g, elec * (0.1 + 0.15 * load) * (s0.gld > 0.5 ? 0.3 : 1));
    s(gearb.g, elec * (0.02 + 0.04 * load) * (inside ? 1.6 : 1) * (s0.gld > 0.5 ? 0.2 : 1));
    s(hyd.g, elec * mv * 0.75, 0.1);
    s(s1.frequency, 22 + f);
    s(frame.g, inside * (0.14 * amp * (0.5 + load) + 0.05 * elec));
    s(boost.g, (s0.jt || 0) * 0.95);
    s(boost.f.frequency, 170 + 300 * (s0.jt || 0));
  };
}
