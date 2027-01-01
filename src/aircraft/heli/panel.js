/* Glass cockpit: four screens on one canvas, for the helicopters and the B-2 */
import * as THREE from 'three';
import { PI, abs, clamp, cos, eul, max, sin } from '../../core/util.js';
import { S, state } from '../../core/state.js';
import { gAt, wrap, station, city } from '../../world/terrain.js';
import { RIG } from '../../world/rig/plan.js';
import { O, TU } from '../sirocco/tuning.js';
import { RO } from './config.js';

const c = document.createElement('canvas');
c.width = 2048;
c.height = 512;
const g = c.getContext('2d'),
  tex = new THREE.CanvasTexture(c),
  mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 });
tex.colorSpace = THREE.SRGBColorSpace;
/* Screen i: 0 flight, 1 engines, 2 map, 3 systems */
export function screen(par, i, x, y, z, s, rx = -0.2, ry = 0) {
  const p = new THREE.PlaneGeometry(s, s),
    u = p.attributes.uv;
  for (let k = 0; k < 4; k++) u.setX(k, (u.getX(k) + i) / 4);
  const m = new THREE.Mesh(p, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  par.add(m);
  return m;
}
const GR = '#5fe08a',
  WH = '#e9efe9',
  CY = '#62d6e8',
  YE = '#f0c84a',
  RE = '#f0553a',
  T = (t, x, y, f = 30, col = WH, al = 'center') => {
    g.font = `600 ${f}px "Saira Condensed",sans-serif`;
    g.fillStyle = col;
    g.textAlign = al;
    g.fillText(t, x, y);
  },
  page = (i, f) => {
    g.save();
    g.translate(i * 512, 0);
    g.beginPath();
    g.rect(0, 0, 512, 512);
    g.clip();
    g.fillStyle = '#05080a';
    g.fillRect(0, 0, 512, 512);
    f();
    g.strokeStyle = '#15191b';
    g.lineWidth = 14;
    g.strokeRect(0, 0, 512, 512);
    g.restore();
  };
/* Upright scale with a limit */
const tape = (x, name, v, hi, lim, txt, col = GR) => {
  const y0 = 400,
    h = 300;
  g.fillStyle = '#1a2124';
  g.fillRect(x - 15, y0 - h, 30, h);
  g.fillStyle = v > lim ? RE : v > lim * 0.94 ? YE : col;
  const k = clamp(v / hi) * h;
  g.fillRect(x - 15, y0 - k, 30, k);
  g.fillStyle = RE;
  g.fillRect(x - 22, y0 - (lim / hi) * h, 44, 3);
  T(name, x, 440, 26, CY);
  T(txt, x, 84, 34);
};
export function drawGlass(hd, heli, parts = {}) {
  const cold = heli && O.boot < 0.1;
  if (cold) {
    g.fillStyle = '#020303';
    g.fillRect(0, 0, 2048, 512);
    tex.needsUpdate = true;
    return;
  }
  eul.setFromQuaternion(S.q);
  page(0, () => {
    g.save();
    g.translate(256, 226);
    g.rotate(eul.z);
    const y0 = eul.x * 420;
    g.fillStyle = '#1f6fa8';
    g.fillRect(-420, -1200, 840, 2400);
    g.fillStyle = state.sea ? '#123f4a' : '#7a5330';
    g.fillRect(-420, y0, 840, 1300);
    g.fillStyle = WH;
    g.fillRect(-420, y0 - 1.5, 840, 3);
    for (let p = -60; p <= 60; p += 5) {
      if (!p) continue;
      const w = p % 10 ? 26 : 58,
        y = y0 - (p * PI * 420) / 180;
      g.fillRect(-w, y - 1.5, w * 2, 3);
      if (p % 10 == 0) T(abs(p), w + 22, y + 9, 24);
    }
    g.restore();
    g.fillStyle = YE;
    for (const s of [-1, 1]) {
      g.fillRect(256 + s * 90 - 34, 223, 68, 7);
      g.fillRect(256 + s * 56 - 3, 223, 7, 20);
    }
    g.fillRect(251, 222, 9, 9);
    g.fillStyle = '#05080acc';
    g.fillRect(12, 192, 104, 66);
    g.fillRect(396, 192, 104, 66);
    g.fillRect(0, 0, 512, 50);
    g.fillRect(0, 420, 512, 92);
    T(Math.round(S.v.length() * 3.6), 64, 240, 46);
    T('km/h', 64, 282, 22, CY);
    T(Math.round(max(S.agl, 0)), 448, 240, 46, S.agl < 30 && !S.landed ? YE : GR);
    T('m radar', 448, 282, 22, CY);
    T(String(Math.round(hd) % 360).padStart(3, '0'), 256, 40, 40);
    const v = S.v.y;
    T((v > 0.05 ? '+' : '') + v.toFixed(1) + ' m/s', 90, 466, 34, abs(v) > 9 ? YE : WH);
    T(S.g.toFixed(1) + ' g', 256, 466, 34);
    T(Math.round(S.p.y) + ' m', 422, 466, 34);
    // ball: slides out when the nose does not point into the wind
    g.fillStyle = WH;
    g.beginPath();
    g.arc(256 + clamp((S.ctl.z || 0) * 20, -40, 40), 488, 8, 0, 7);
    g.fill();
  });
  page(1, () => {
    if (heli) {
      const tq = RO.pw / TU.Pc;
      tape(90, 'TQ 1', tq * 100, 130, 100, Math.round(tq * 99.4));
      tape(180, 'TQ 2', tq * 100, 130, 100, Math.round(tq * 100.3));
      tape(290, 'NR', RO.om * 100, 130, 107, Math.round(RO.om * 100), RO.om < 0.95 ? YE : GR);
      tape(400, 'TGT', 420 + 420 * clamp(RO.eng), 950, 866, Math.round(420 + 420 * clamp(RO.eng)));
      T('Power ' + Math.round(RO.pw / 1000) + ' kW', 256, 482, 28);
      T('ENGINE', 256, 36, 26, CY);
    } else {
      for (let i = 0; i < 4; i++) {
        const q = clamp(S.effC) * 100;
        tape(85 + i * 114, 'N1-' + (i + 1), q, 110, 101, Math.round(q + [0.3, -0.2, 0.1, -0.3][i]));
      }
      T('M ' + (S.mach || 0).toFixed(2), 256, 482, 30);
      T('ENGINES', 256, 36, 26, CY);
    }
  });
  page(2, () => {
    const a = (hd * PI) / 180,
      cs = cos(a),
      sn = sin(a),
      D = heli ? 5000 : 14000,
      n = 24,
      w = 512 / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const r = ((i + 0.5) / n - 0.5) * D,
          f = (0.68 - (j + 0.5) / n) * D,
          h = gAt(S.p.x + r * cs + f * sn, S.p.z + r * sn - f * cs);
        g.fillStyle = state.sea
          ? h > 60
            ? '#a8482c'
            : `rgb(10,${50 + h * 1.5},${70 + h * 1.5})`
          : h > S.p.y - 15
            ? '#a8321f'
            : h > S.p.y - 90
              ? '#8d7a22'
              : `rgb(${22 + h * 0.09},${48 + h * 0.08},${36 + h * 0.05})`;
        g.fillRect(i * w, j * w, w + 1, w + 1);
      }
    const mark = (x, z, t) => {
      const dx = wrap(x - S.p.x),
        dz = wrap(z - S.p.z),
        px = 256 + ((dx * cs + dz * sn) / D) * 512,
        py = 348 - ((dx * sn - dz * cs) / D) * 512;
      g.strokeStyle = YE;
      g.lineWidth = 4;
      g.strokeRect(px - 9, py - 9, 18, 18);
      T(t, px, py - 16, 24, YE);
    };
    state.sea
      ? mark(RIG.x, RIG.z, 'Rig')
      : (mark(station.x, station.z, 'Base'), mark(city.x, city.z, 'City'));
    g.strokeStyle = '#ffffff55';
    g.lineWidth = 2;
    for (const r of [0.2, 0.4]) {
      g.beginPath();
      g.arc(256, 348, r * 512, 0, 7);
      g.stroke();
    }
    g.fillStyle = WH;
    g.beginPath();
    g.moveTo(256, 330);
    g.lineTo(268, 362);
    g.lineTo(256, 354);
    g.lineTo(244, 362);
    g.fill();
    T((D * 0.0002).toFixed(1) + ' km ring', 420, 492, 24);
  });
  page(3, () => {
    T(parts.name || 'SYSTEMS', 256, 40, 28, CY);
    (parts.rows || []).forEach(([a, b, bad], i) => {
      T(a, 34, 96 + i * 52, 30, '#9fb0aa', 'left');
      T(b, 478, 96 + i * 52, 32, bad ? RE : GR, 'right');
    });
  });
  tex.needsUpdate = true;
}
