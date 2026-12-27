/* The Sirocco's cockpit screen: dim amber and grey, one glance for each value */
import { PI, abs, clamp, eul, max } from '../core/util.js';
import { S, state } from '../core/state.js';
import { panelT, pg as g } from '../aircraft/sirocco/cabin.js';
import { O, TU } from '../aircraft/sirocco/tuning.js';

const INK = '#d8d2c2',
  DIM = '#7d7a70',
  LINE = '#34352f',
  AMB = '#e0a040',
  RED = '#e0563a';
const T = (t, x, y, f = 26, col = INK, al = 'left') => {
  g.font = `600 ${f}px "Saira Condensed",sans-serif`;
  g.fillStyle = col;
  g.textAlign = al;
  g.fillText(t, x, y);
};
const bar = (x, y, w, name, val, f, lim = 1) => {
  T(name, x, y, 24, DIM);
  T(val, x + w, y, 30, f > lim ? RED : INK, 'right');
  g.fillStyle = LINE;
  g.fillRect(x, y + 10, w, 9);
  g.fillStyle = f > lim ? RED : AMB;
  g.fillRect(x, y + 10, w * clamp(f), 9);
};
export function drawPanel(hd) {
  const W = 1280,
    H = 512;
  g.fillStyle = '#0b0c0b';
  g.fillRect(0, 0, W, H);
  if (O.boot < 0.12) {
    if (O.sys == 1) T('Power', W / 2, H / 2, 40, AMB, 'center');
    panelT.needsUpdate = true;
    return;
  }
  // left: speed and height
  T(Math.round(S.v.length() * 3.6), 270, 120, 104, INK, 'right');
  T('km/h', 285, 120, 30, DIM);
  T(Math.round(max(S.agl, 0)), 270, 250, 104, INK, 'right');
  T('m above', 285, 222, 28, DIM);
  T('ground', 285, 250, 28, DIM);
  const vs = S.v.y;
  T(
    (vs >= 0.05 ? '+' : vs <= -0.05 ? '−' : '') + abs(vs).toFixed(1),
    270,
    358,
    70,
    vs < -12 ? RED : INK,
    'right',
  );
  T('m/s climb', 285, 358, 28, DIM);
  g.fillStyle = LINE;
  g.fillRect(24, 30, 10, 330);
  g.fillStyle = vs < -12 ? RED : AMB;
  const h = clamp(vs / 15, -1, 1) * 165;
  g.fillRect(24, 195 - max(h, 0), 10, abs(h));
  // middle: horizon and heading
  const cx = 640,
    cy = 226,
    R = 176;
  eul.setFromQuaternion(S.q);
  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.clip();
  g.translate(cx, cy);
  g.rotate(eul.z);
  const y0 = eul.x * 330;
  g.fillStyle = '#3a464b';
  g.fillRect(-300, -900, 600, 1800);
  g.fillStyle = state.sea ? '#1c3134' : '#4b3826';
  g.fillRect(-300, y0, 600, 900);
  g.fillStyle = INK;
  g.fillRect(-300, y0 - 2, 600, 4);
  for (let p = -80; p <= 80; p += 10) {
    if (!p) continue;
    const w = p % 20 ? 30 : 58,
      y = y0 - (p * PI * 330) / 180;
    g.fillRect(-w, y - 1.5, w * 2, 3);
    if (p % 20 == 0) T(abs(p), w + 10, y + 8, 22);
  }
  g.restore();
  g.strokeStyle = LINE;
  g.lineWidth = 8;
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.stroke();
  g.strokeStyle = AMB;
  g.lineWidth = 6;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(cx + s * 100, cy);
    g.lineTo(cx + s * 42, cy);
    g.lineTo(cx + s * 24, cy + 18);
  }
  g.stroke();
  g.fillStyle = '#0b0c0bdd';
  g.fillRect(cx - 48, 18, 96, 46);
  T(String(Math.round(hd) % 360).padStart(3, '0'), cx, 54, 40, INK, 'center');
  // right: engine and wings
  const x = 880,
    w = 372;
  bar(x, 50, w, 'Engine output', Math.round(O.load * 100) + ' %', O.load, 0.98);
  bar(x, 120, w, 'Wingbeat', O.f.toFixed(1) + ' Hz', O.f / 13);
  bar(x, 190, w, 'Wing load', Math.round(O.n * 100) + ' %', O.n / TU.maxLift, 0.98);
  bar(x, 260, w, 'Load', S.g.toFixed(1) + ' g', abs(S.g) / 4, 0.85);
  bar(x, 330, w, 'Condition', Math.round(O.cond * 100) + ' %', O.cond);
  // bottom: mode, gear, systems
  const tag = (x, w, t, on, c = AMB) => {
    g.fillStyle = on ? c : '#1c1d1a';
    g.fillRect(x, 424, w, 58);
    T(t, x + w / 2, 464, 32, on ? '#14130f' : DIM, 'center');
  };
  tag(24, 330, O.mode, true);
  tag(370, 180, S.gear > 0.95 ? 'Gear down' : S.gear < 0.05 ? 'Gear up' : 'Gear moves', S.gear > 0.05);
  tag(566, 190, 'Hover hold', O.hover);
  tag(772, 190, 'Wing lock', S.gld > 0.5);
  tag(
    978,
    274,
    S.stall > 0.4 ? 'Stall' : O.cond < 0.5 ? 'Wing wear' : 'Systems good',
    S.stall > 0.4 || O.cond < 0.5,
    RED,
  );
  panelT.needsUpdate = true;
}
