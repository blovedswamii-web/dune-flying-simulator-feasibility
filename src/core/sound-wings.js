/* The Sirocco's voice: layers that follow the wingbeat, the load, the speed and the camera */
import { S, state } from './state.js';
import { abs, clamp, lerp, max, min, ss } from './util.js';
import { O } from '../aircraft/sirocco/tuning.js';

export function makeWings(AC, noise, out) {
  const bus = AC.createGain(),
    lp = AC.createBiquadFilter(), // muffles everything inside the cockpit
    comp = AC.createDynamicsCompressor();
  lp.type = 'lowpass';
  lp.frequency.value = 9000;
  comp.threshold.value = -16;
  comp.ratio.value = 5;
  bus.connect(lp).connect(comp).connect(out);
  bus.gain.value = 0;
  const gain = (v = 0) => {
      const g = AC.createGain();
      g.gain.value = v;
      return g;
    },
    fil = (type, f, q = 0.7) => {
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
    nz = (rate = 1) => {
      const n = AC.createBufferSource();
      n.buffer = noise;
      n.loop = true;
      n.playbackRate.value = rate;
      n.start(0, Math.random() * 2);
      return n;
    };
  // one pulse for each stroke: narrow, so that single beats are heard when the wings are slow
  const re = new Float32Array(20),
    im = new Float32Array(20);
  for (let i = 1; i < 20; i++) re[i] = Math.exp(-i * 0.16);
  const pulse = AC.createPeriodicWave(re, im),
    beat = osc(pulse, 4),
    depth = gain(1);
  beat.connect(depth);
  // flutter: air torn by the blades
  const fl = fil('lowpass', 260, 1.1),
    flA = gain(0),
    flG = gain(0);
  nz(0.7).connect(fl).connect(flA).connect(flG).connect(bus);
  depth.connect(flA.gain);
  // body blow: a low tone that each stroke strikes
  const lo = osc('sine', 44),
    loA = gain(0),
    loG = gain(0);
  lo.connect(loA).connect(loG).connect(bus);
  depth.connect(loA.gain);
  // buzz: the six wings together, only when they are fast
  const b1 = osc('sawtooth', 50),
    b2 = osc('sawtooth', 51),
    bzF = fil('lowpass', 420, 2.2),
    bzG = gain(0);
  b1.connect(bzF);
  b2.connect(bzF);
  bzF.connect(bzG).connect(bus);
  // gearbox and motor hum
  const m1 = osc('triangle', 120),
    m2 = osc('square', 181),
    mF = fil('bandpass', 320, 1.6),
    mG = gain(0);
  m1.connect(mF);
  m2.connect(mF);
  mF.connect(mG).connect(bus);
  // actuators: thin metallic noise. Hydraulics: a hiss while something large moves
  const ac = fil('bandpass', 2700, 5),
    acG = gain(0),
    hy = fil('bandpass', 760, 2.4),
    hyG = gain(0);
  nz(1.3).connect(ac).connect(acG).connect(bus);
  nz(1).connect(hy).connect(hyG).connect(bus);
  // structure: what the pilot feels through the seat
  const s1 = osc('sine', 37),
    stG = gain(0);
  s1.connect(stG).connect(bus);
  // boosters
  const bo = fil('lowpass', 380, 0.7),
    boG = gain(0);
  nz(0.9).connect(bo).connect(boG).connect(bus);
  let last = [0, 0];
  return (on, dist) => {
    const t = AC.currentTime,
      s = (p, v, k = 0.06) => isFinite(v) && p.setTargetAtTime(v, t, k),
      f = O.f,
      load = clamp(O.load, 0, 1.4),
      amp = clamp(S.amp, 0, 1.4),
      inside = state.view == 1 && state.playing ? 1 : 0,
      far = inside ? 1 : clamp(26 / max(dist, 14), 0.08, 1.35),
      elec = ss(0.02, 0.16, O.boot),
      fast = ss(4.5, 9, f),
      mv = min(1, (abs(S.fold - last[0]) + abs(S.gear - last[1])) * 40);
    last = [S.fold, S.gear];
    s(bus.gain, on * far, 0.08);
    s(lp.frequency, inside ? 480 + 260 * load : 7500);
    s(beat.frequency, max(0.5, f * 2), 0.03);
    s(depth.gain, lerp(0.62, 0.4, fast));
    s(flA.gain, 0.12 + 0.3 * fast);
    s(loA.gain, 0.1 * fast);
    s(fl.frequency, 170 + 330 * load + 160 * fast);
    s(flG.gain, amp * (0.9 + 0.9 * load) * (inside ? 0.55 : 1));
    s(lo.frequency, 38 + f * 1.3);
    s(loG.gain, amp * (0.5 + 0.35 * load));
    s(b1.frequency, max(8, f * 6));
    s(b2.frequency, max(8, f * 6 * 1.008 + 0.7));
    s(bzF.frequency, 200 + 620 * load + 25 * f);
    s(bzG.gain, fast * amp * (0.1 + 0.16 * load));
    s(m1.frequency, 60 + 62 * elec + 9 * f);
    s(m2.frequency, 90 + 93 * elec + 14.1 * f);
    s(mF.frequency, 220 + 34 * f);
    s(mG.gain, elec * (0.035 + 0.05 * load) * (S.gld > 0.5 ? 0.25 : 1) * (inside ? 1.5 : 1));
    s(acG.gain, elec * O.act * 0.22);
    s(hyG.gain, elec * mv * 0.6, 0.1);
    s(stG.gain, inside * (0.1 * amp * (0.5 + load) + 0.05 * elec));
    s(s1.frequency, 30 + f * 1.1);
    s(boG.gain, (S.jt || 0) * 0.9);
    s(bo.frequency, 240 + 420 * (S.jt || 0));
  };
}
