/* The plan of Meridane: roads, districts, walls and landing pads. Local metres: x = east (downwind), z = south.
   The citadel stands in the west against the mountains, and the avenue runs east to the main gate */
import { PI, abs, cos, hypot, sin } from '../../core/util.js';
import { city, hAt } from '../terrain.js';

export const roads = [], // { p: [[x, z]...], w: half width }
  pads = [], // { x, z, y, r } in world metres
  zones = [], // ground that ordinary houses must leave free: [x0, x1, z0, z1]
  wall = []; // corners of the city wall
export const gy = (x, z) => hAt(city.x + x, city.z + z);
export const rw = (t) => 1720 + 70 * sin(3 * t + 1) + 40 * sin(7 * t);
export const END = (112 * PI) / 180;
const arc = (r, a, b, wob) => {
  const L = [];
  for (let k = 0; k <= 18; k++) {
    const t = ((a + ((b - a) * k) / 18) * PI) / 180,
      R = r * (1 + wob * sin(t * 3 + 0.6));
    L.push([cos(t) * R, sin(t) * R]);
  }
  return L;
};
const mouth = (x) => -260 * sin(x / 1500);
export function layRoads() {
  const add = (w, ...p) => roads.push({ w, p });
  add(46, [225, 0], [1700, 0]);
  add(
    17,
    [1700, 0],
    [2000, mouth(2000) * 0.35],
    [2400, mouth(2400)],
    [2800, mouth(2800)],
    [3250, mouth(3250)],
  );
  add(17, [20, -225], [60, -560], [120, -880], [235, -1250], [318, -1660], [330, -1950], [290, -2300]);
  add(17, [20, 225], [-30, 540], [110, 880], [270, 1230], [330, 1660], [320, 1950], [470, 2300]);
  add(14, ...arc(880, -104, 104, 0.06));
  add(11, ...arc(1290, 5, 74, 0.04));
  add(11, ...arc(1290, -74, -5, 0.04));
  add(14, [-213, -850], [-520, -800], [-900, -760], [-1330, -640]);
  add(14, [-213, 850], [-520, 800], [-900, 760], [-1330, 640]);
  add(16, [1490, 0], [1500, 420], [1400, 800], [1230, 1050]);
  add(16, [1490, 0], [1500, -400], [1420, -780], [1230, -1050]);
  add(9, [330, 45], [430, 330], [620, 610]);
  add(9, [330, -45], [470, -300], [640, -590]);
  zones.push(
    [-1500, -190, -660, 660], // citadel and its forecourt
    [-1450, -330, -1500, -735], // military
    [-1450, -330, 735, 1500], // water and food
    [1010, 1700, 90, 1100], // industry
    [1010, 1700, -900, -80], // air transport
    [-430, 430, -430, 430], // state buildings around the plaza
  );
  for (let k = -16; k <= 16; k++) {
    const t = (k / 16) * END;
    wall.push([cos(t) * rw(t), sin(t) * rw(t)]);
  }
  for (const s of [-1, 1]) {
    const L = [1950, 2200, 2480, 2700].map((R) => [cos(s * END) * R, s * sin(END) * R]);
    s < 0 ? wall.unshift(...L.reverse()) : wall.push(...L);
  }
}
const seg = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax,
    dz = bz - az,
    t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return hypot(x - ax - dx * t, z - az - dz * t);
};
/* Free distance to the nearest road edge */
export function roadD(x, z) {
  let m = 1e9;
  for (const r of roads)
    for (let i = 1; i < r.p.length; i++) m = Math.min(m, seg(x, z, r.p[i - 1], r.p[i]) - r.w);
  return m;
}
export const inside = (x, z, m) => {
  const t = Math.atan2(z, x);
  return abs(t) < END ? hypot(x, z) < rw(t) - m : hypot(x, z) < 1500;
};
export const free = (x, z, r) =>
  inside(x, z, 34 + r) &&
  !zones.some((q) => x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r) &&
  roadD(x, z) > r + 2;
/* What the ground shader needs: r = road, g = built ground, b = lamp light, a = buildings */
export const MAP = 2048,
  SPAN = 6144;
export function drawMap(foot) {
  const layer = (f) => {
    const c = document.createElement('canvas');
    c.width = c.height = MAP;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000';
    g.fillRect(0, 0, MAP, MAP);
    g.setTransform(MAP / SPAN, 0, 0, MAP / SPAN, MAP / 2, MAP / 2);
    f(g);
    return g.getImageData(0, 0, MAP, MAP).data;
  };
  const line = (g, r, w) => {
    g.lineWidth = w;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    r.p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
    g.stroke();
  };
  const main = layer((g) => {
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#00ff00';
    g.beginPath();
    for (let k = -40; k <= 40; k++) {
      const t = (k / 40) * END,
        R = rw(t) - 5;
      g.lineTo(cos(t) * R, sin(t) * R);
    }
    g.lineTo(-1500, 660);
    g.lineTo(-1500, -660);
    g.fill();
    g.fillStyle = '#ff0000';
    g.beginPath();
    g.arc(0, 0, 232, 0, 7);
    g.fill();
    g.strokeStyle = '#ff0000';
    for (const r of roads) line(g, r, r.w * 2);
    for (const r of roads)
      for (let i = 1; i < r.p.length; i++) {
        const [a, b] = [r.p[i - 1], r.p[i]],
          L = hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = 30; d < L; d += 72)
          for (const s of [-1, 1]) {
            const x = a[0] + ((b[0] - a[0]) * d) / L - ((b[1] - a[1]) / L) * s * (r.w - 3),
              z = a[1] + ((b[1] - a[1]) * d) / L + ((b[0] - a[0]) / L) * s * (r.w - 3),
              q = g.createRadialGradient(x, z, 0, x, z, 26);
            q.addColorStop(0, '#0000d0');
            q.addColorStop(0.35, '#000050');
            q.addColorStop(1, '#000000');
            g.fillStyle = q;
            g.fillRect(x - 26, z - 26, 52, 52);
          }
      }
  });
  const solid = layer((g) => {
    g.fillStyle = '#ff0000';
    for (const b of foot) {
      if (b.y0 > 6) continue;
      g.save();
      g.translate(b.x, b.z);
      g.rotate(-b.a);
      g.fillRect(-b.w, -b.d, b.w * 2, b.d * 2);
      g.restore();
    }
  });
  const o = new Uint8Array(MAP * MAP * 4);
  for (let i = 0; i < o.length; i += 4) {
    o[i] = main[i];
    o[i + 1] = main[i + 1];
    o[i + 2] = main[i + 2];
    o[i + 3] = solid[i];
  }
  return o;
}
