/* The Khamsin's instruments: needles in warm white on black dials, with amber and a pale green for the state */
import { PI, abs, clamp, cos, eul, max, sin } from '../../core/util.js';
import { S, state } from '../../core/state.js';
import { O, TU } from '../sirocco/tuning.js';
import { DIALS, RIGHT, panelT, pg as g } from './cabin.js';

const INK = '#e6dcc4',
  DIM = '#8b836f',
  AMB = '#d99a3c',
  GRN = '#8fae8a',
  RED = '#d2553a';
const T = (t, x, y, f = 24, col = INK, al = 'center') => {
  g.font = `600 ${f}px "Saira Condensed",sans-serif`;
  g.fillStyle = col;
  g.textAlign = al;
  g.fillText(t, x, y);
};
const face = (x, y, r) => {
  g.fillStyle = '#0c0b09';
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
/* A dial from v0 to v1, clockwise from the lower left. red: start of the red arc */
function dial([x, y, r], name, v, v0, v1, step, big, red, fmt = (n) => n) {
  const A = (n) => PI * 0.75 + clamp((n - v0) / (v1 - v0)) * PI * 1.5;
  face(x, y, r);
  if (red !== undefined) {
    g.strokeStyle = RED;
    g.lineWidth = r * 0.06;
    g.beginPath();
    g.arc(x, y, r * 0.9, A(red), A(v1));
    g.stroke();
  }
  g.strokeStyle = INK;
  for (let n = v0, i = 0; n <= v1 + 1e-6; n += step, i++) {
    const a = A(n),
      m = i % big == 0;
    g.lineWidth = m ? 4 : 2;
    g.beginPath();
    g.moveTo(x + cos(a) * r * 0.93, y + sin(a) * r * 0.93);
    g.lineTo(x + cos(a) * r * (m ? 0.78 : 0.85), y + sin(a) * r * (m ? 0.78 : 0.85));
    g.stroke();
    if (m) T(fmt(n), x + cos(a) * r * 0.6, y + sin(a) * r * 0.6 + r * 0.07, r * 0.2);
  }
  T(name, x, y + r * 0.86, r * 0.19, DIM);
  const a = A(v);
  g.strokeStyle = AMB;
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.moveTo(x - cos(a) * r * 0.16, y - sin(a) * r * 0.16);
  g.lineTo(x + cos(a) * r * 0.76, y + sin(a) * r * 0.76);
  g.stroke();
  g.fillStyle = '#4a4436';
  g.beginPath();
  g.arc(x, y, r * 0.09, 0, 7);
  g.fill();
}
function horizon([x, y, r]) {
  eul.setFromQuaternion(S.q);
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.clip();
  g.translate(x, y);
  g.rotate(eul.z);
  const u = r * 1.7,
    y0 = eul.x * u;
  g.fillStyle = '#46504f';
  g.fillRect(-2 * r, -6 * r, 4 * r, 12 * r);
  g.fillStyle = state.sea ? '#1d2f30' : '#3e2d1c';
  g.fillRect(-2 * r, y0, 4 * r, 6 * r);
  g.fillStyle = INK;
  g.fillRect(-2 * r, y0 - 2, 4 * r, 4);
  for (let p = -80; p <= 80; p += 10) {
    if (!p) continue;
    const w = p % 20 ? r * 0.17 : r * 0.32;
    g.fillRect(-w, y0 - (p * PI * u) / 180 - 1.5, 2 * w, 3);
  }
  g.restore();
  g.strokeStyle = AMB;
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.moveTo(x - r * 0.6, y);
  g.lineTo(x - r * 0.24, y);
  g.lineTo(x, y + r * 0.13);
  g.lineTo(x + r * 0.24, y);
  g.lineTo(x + r * 0.6, y);
  g.stroke();
}
function compass([x, y, r], hd) {
  face(x, y, r);
  g.save();
  g.translate(x, y);
  g.rotate((-hd * PI) / 180);
  for (let i = 0; i < 36; i++) {
    g.fillStyle = INK;
    g.fillRect(-1.5, -r * 0.94, 3, i % 3 ? r * 0.1 : r * 0.18);
    if (i % 9 == 0) T('NESW'[i / 9], 0, -r * 0.5, r * 0.32, i ? INK : AMB);
    g.rotate(PI / 18);
  }
  g.restore();
  g.fillStyle = AMB;
  g.beginPath();
  g.moveTo(x, y - r * 0.98);
  g.lineTo(x - r * 0.1, y - r * 1.02 - 8);
  g.lineTo(x + r * 0.1, y - r * 1.02 - 8);
  g.fill();
}
const bar = (x, y, w, name, val, f, lim = 1) => {
  T(name, x, y, 24, DIM, 'left');
  T(val, x + w, y, 28, f > lim ? RED : INK, 'right');
  g.fillStyle = '#2c2820';
  g.fillRect(x, y + 9, w, 10);
  g.fillStyle = f > lim ? RED : GRN;
  g.fillRect(x, y + 9, w * clamp(f), 10);
};
export function drawPanel(hd) {
  g.fillStyle = '#1a1814';
  g.fillRect(0, 0, 2048, 512);
  if (O.boot < 0.12) {
    for (const [x, y, r] of Object.values(DIALS)) face(x, y, r);
    if (O.sys == 1) T('Power', 1150, 250, 44, AMB);
    panelT.needsUpdate = true;
    return;
  }
  const D = {
    speed: (d) => dial(d, 'km/h', S.v.length() * 3.6, 0, 360, 20, 3, 320),
    // the scale is fine near the ground
    height: (d) => dial(d, 'm, height', Math.sqrt(max(S.agl, 0)), 0, 32, 2, 4, undefined, (n) => n * n),
    horizon,
    beat: (d) => dial(d, 'beat, Hz', O.f, 0, 16, 1, 4, 14.8),
    load: (d) => dial(d, 'load, %', (O.n / TU.maxLift) * 100, 0, 120, 10, 3, 100),
    climb: (d) => dial(d, 'm/s', S.v.y, -20, 20, 5, 2),
    compass: (d) => compass(d, hd),
  };
  for (const n in DIALS) D[n](DIALS[n]);
  for (const [n, ...d] of RIGHT) D[n](d);
  // middle: engine and warnings
  g.fillStyle = '#0c0b09';
  g.fillRect(884, 26, 532, 330);
  const x = 906,
    w = 488;
  bar(x, 64, w, 'Engine output', Math.round(O.load * 100) + ' %', O.load, 0.98);
  bar(x, 126, w, 'Boosters', Math.round((S.jt || 0) * 100) + ' %', S.jt || 0);
  bar(x, 188, w, 'Load on the frame', S.g.toFixed(1) + ' g', abs(S.g) / 3, 0.9);
  bar(x, 250, w, 'Wing system', Math.round(O.cond * 100) + ' %', O.cond);
  T(O.mode, x, 330, 38, AMB, 'left');
  T(Math.round(max(S.agl, 0)) + ' m', x + w, 330, 44, S.agl < 25 && S.v.y < -6 ? RED : INK, 'right');
  const tag = (i, j, t, on, c = AMB) => {
    const X = 884 + i * 180,
      Y = 374 + j * 62;
    g.fillStyle = on ? c : '#26231c';
    g.fillRect(X, Y, 172, 52);
    T(t, X + 86, Y + 35, 25, on ? '#14110b' : DIM);
  };
  tag(0, 0, S.gear > 0.95 ? 'Gear down' : S.gear < 0.05 ? 'Gear up' : 'Gear moves', S.gear > 0.05, GRN);
  tag(1, 0, 'Hover hold', O.hover, GRN);
  tag(2, 0, 'Wing lock', S.gld > 0.5);
  tag(0, 1, 'Sinking', S.v.y < -12, RED);
  tag(1, 1, 'Stall', S.stall > 0.4, RED);
  tag(2, 1, 'Wing wear', O.cond < 0.5, RED);
  panelT.needsUpdate = true;
}
