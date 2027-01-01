/* Painted skin for the aircraft of real types: smooth hulls from sections, and three drawings (side, top, front) that
   are projected onto them. Where a drawing is transparent there is a window: the hull has a real hole, and the glass fills it */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PI, V3, abs, cos, floor, max, min, sin } from '../core/util.js';
import { U } from '../core/renderer.js';

/* Section: [z, half width, top, bottom, height of the widest place, squareness above, squareness below] */
export function skin(SEC, { seg = 48, sub = 5, x = 0, mirror = false, cap = true } = {}) {
  const p = [],
    ix = [],
    n = (SEC.length - 1) * sub + 1;
  const at = (f) => {
    const i = min(floor(f), SEC.length - 2),
      t = f - i,
      a = SEC[max(i - 1, 0)],
      b = SEC[i],
      c = SEC[i + 1],
      d = SEC[min(i + 2, SEC.length - 1)];
    // slopes that never overshoot, so that flat parts stay flat
    return b.map((_, k) => {
      const h = c[0] - b[0] || 1e-6,
        s = (c[k] - b[k]) / h,
        s0 = b[0] - a[0] ? (b[k] - a[k]) / (b[0] - a[0]) : s,
        s1 = d[0] - c[0] ? (d[k] - c[k]) / (d[0] - c[0]) : s,
        m0 = s0 * s <= 0 ? 0 : (2 * s0 * s) / (s0 + s),
        m1 = s1 * s <= 0 ? 0 : (2 * s1 * s) / (s1 + s),
        t2 = t * t,
        t3 = t2 * t;
      return k
        ? b[k] * (2 * t3 - 3 * t2 + 1) +
            h * m0 * (t3 - 2 * t2 + t) +
            c[k] * (3 * t2 - 2 * t3) +
            h * m1 * (t3 - t2)
        : b[0] + h * t;
    });
  };
  for (let i = 0; i < n; i++) {
    const [z, w, t, b, y, et = 2.5, eb = 2.5] = at(i / sub);
    for (let k = 0; k <= seg; k++) {
      const g = (k / seg) * 2 * PI,
        c = cos(g),
        s = sin(g),
        e = 2 / (s > 0 ? et : eb);
      p.push(x + Math.sign(c) * abs(c) ** e * w, y + Math.sign(s) * abs(s) ** e * (s > 0 ? t - y : y - b), z);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < seg; k++) {
      const a = i * (seg + 1) + k,
        b = a + seg + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  if (cap)
    for (const i of [0, n - 1])
      for (let k = 1; k < seg - 1; k++) {
        const o = i * (seg + 1);
        i ? ix.push(o, o + k, o + k + 1) : ix.push(o, o + k + 1, o + k);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // the seam of the ring: one normal for both edges
  const N = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const a = i * (seg + 1),
      b = a + seg,
      v = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, v.x, v.y, v.z);
    N.setXYZ(b, v.x, v.y, v.z);
  }
  return mirror ? both(g) : g;
}
/* The same shape on both sides */
export const both = (g) => {
  const h = g.clone();
  h.scale(-1, 1, 1);
  const i = h.index.array;
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  return join([g, h]);
};
export const join = (L) =>
  mergeGeometries(
    L.map((g) => {
      g = g.index ? g : g.clone();
      for (const k of Object.keys(g.attributes)) if (k != 'position' && k != 'normal') g.deleteAttribute(k);
      return g;
    }),
  );
/* Wing, fin or tail: a, b: front edge at the root and at the tip; ca, cb: chords; th: thickness */
export function blade(a, ca, b, cb, th = 0.12, { round = 0.06, nx = 8 } = {}) {
  const p = [],
    ix = [],
    M = 24,
    d = V3(...b).sub(V3(...a)),
    up = V3(-d.y, d.x, 0).normalize();
  for (let i = 0; i <= nx; i++) {
    const t = i / nx,
      e = i == nx ? round : 1,
      c = (ca + (cb - ca) * t) * (i == nx ? 0.97 : 1);
    for (let k = 0; k <= M; k++) {
      const g = (k / M) * 2 * PI,
        u = (1 - cos(g)) / 2,
        h =
          th *
          c *
          2.6 *
          (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4) *
          1.9 *
          e;
      p.push(
        a[0] + d.x * t + up.x * h * (sin(g) < 0 ? -1 : 1),
        a[1] + d.y * t + up.y * h * (sin(g) < 0 ? -1 : 1),
        a[2] + d.z * t + u * c,
      );
    }
  }
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < M; k++) {
      const q = i * (M + 1) + k,
        w = q + M + 1;
      d.x < 0 ? ix.push(q, q + 1, w, q + 1, w + 1, w) : ix.push(q, w, q + 1, q + 1, w, w + 1);
    }
  for (const i of [0, nx])
    for (let k = 1; k < M - 1; k++)
      (i == 0) == d.x >= 0
        ? ix.push(i * (M + 1), i * (M + 1) + k, i * (M + 1) + k + 1)
        : ix.push(i * (M + 1), i * (M + 1) + k + 1, i * (M + 1) + k);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // the outline can be built in either direction: turn the faces outward
  g.computeBoundingBox();
  const P = g.attributes.position,
    N = g.attributes.normal;
  let s = 0;
  const q = M + 1 + 6,
    o = M + 1 + M - 6;
  for (const c of 'xyz')
    s += (P['get' + c.toUpperCase()](q) - P['get' + c.toUpperCase()](o)) * N['get' + c.toUpperCase()](q);
  if (s < 0) {
    const I = g.index.array;
    for (let k = 0; k < I.length; k += 3) [I[k], I[k + 1]] = [I[k + 1], I[k]];
    g.computeVertexNormals();
  }
  return g;
}
/* One drawing. f gets a pen that works in metres: x to the right, y up */
export function draw(x0, x1, y0, y1, px, f) {
  const c = document.createElement('canvas'),
    w = (c.width = min(4096, Math.round((x1 - x0) * px))),
    h = (c.height = min(4096, Math.round((y1 - y0) * px))),
    g = c.getContext('2d'),
    kx = w / (x1 - x0),
    ky = h / (y1 - y0);
  const X = (x) => (x - x0) * kx,
    Y = (y) => (y1 - y) * ky,
    path = (L, close = true) => {
      g.beginPath();
      L.forEach(([a, b]) => g.lineTo(X(a), Y(b)));
      if (close) g.closePath();
    },
    /* rounded corners */
    soft = (L, r) => {
      g.beginPath();
      const m = L.length,
        P = L.map(([a, b]) => [X(a), Y(b)]);
      g.moveTo((P[0][0] + P[m - 1][0]) / 2, (P[0][1] + P[m - 1][1]) / 2);
      for (let i = 0; i < m; i++) g.arcTo(...P[i], ...P[(i + 1) % m], r * kx);
      g.closePath();
    };
  const pen = {
    g,
    X,
    Y,
    k: kx,
    fill: (c) => ((g.fillStyle = c), g.fillRect(0, 0, w, h)),
    area: (L, c, r = 0) => (r ? soft(L, r) : path(L), (g.fillStyle = c), g.fill()),
    line: (L, c = '#0000006a', t = 0.008, close = false) => (
      path(L, close),
      (g.strokeStyle = c),
      (g.lineWidth = t * kx),
      g.stroke()
    ),
    rim: (L, r, c, t) => (soft(L, r), (g.strokeStyle = c), (g.lineWidth = t * kx), g.stroke()),
    /* a panel: a dark gap with a row of screws inside */
    panel: (L, r = 0.04, c = '#00000078', screws = 0.09) => {
      pen.rim(L, r, c, 0.011);
      pen.rim(
        L.map(([a, b]) => [a + 0.008, b - 0.008]),
        r,
        '#ffffff16',
        0.006,
      );
      if (!screws) return;
      const cx = L.reduce((s, q) => s + q[0], 0) / L.length,
        cy = L.reduce((s, q) => s + q[1], 0) / L.length;
      for (let i = 0; i < L.length; i++) {
        const [a, b] = [L[i], L[(i + 1) % L.length]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          m = floor(l / screws);
        for (let k = 1; k < m; k++) {
          const u = k / m,
            q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u],
            e = 0.028 / (Math.hypot(cx - q[0], cy - q[1]) || 1);
          pen.dot(q[0] + (cx - q[0]) * e, q[1] + (cy - q[1]) * e, 0.006);
        }
      }
    },
    dot: (x, y, r, c = '#00000060') => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(X(x), Y(y), r * kx, 0, 7);
      g.fill();
    },
    rivets: (a, b, s = 0.05, c = '#00000038') => {
      const m = floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / s);
      for (let i = 0; i <= m; i++)
        pen.dot(a[0] + ((b[0] - a[0]) * i) / m, a[1] + ((b[1] - a[1]) * i) / m, 0.0045, c);
    },
    window: (L, r = 0.06, rim = '#15181aff', t = 0.05) => {
      pen.rim(L, r, rim, t);
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      soft(L, r);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    },
    text: (s, x, y, h, c = '#0b0c0b', flip = false) => {
      g.save();
      g.translate(X(x), Y(y));
      if (flip) g.scale(-1, 1);
      g.fillStyle = c;
      g.font = `700 ${h * ky}px "Saira Condensed",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, 0, 0);
      g.restore();
    },
    /* soft stain */
    stain: (x, y, r, c, a, sx = 1) => {
      g.save();
      g.translate(X(x), Y(y));
      g.scale(sx, 1);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, r * kx);
      q.addColorStop(0, `rgba(${c},${a})`);
      q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q;
      g.fillRect(-r * kx, -r * kx, 2 * r * kx, 2 * r * kx);
      g.restore();
    },
  };
  f(pen);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.premultiplyAlpha = false;
  return { t, box: new THREE.Vector4(x0, y0, 1 / (x1 - x0), 1 / (y1 - y0)) };
}
/* side: z and height. top: z and distance from the centre line. front: distance from the centre line and height.
   nose: the front drawing is used ahead of this z, where the skin faces forward */
export function paint({
  side,
  top,
  bot,
  front,
  nose = -99,
  steep = 0.35,
  flat = 0.72,
  inside = 0x1b1d1e,
  rough = 0.62,
  metal = 0.12,
  dust = 0.35,
}) {
  const u = {
      sT: { value: side.t },
      sB: { value: side.box },
      tT: { value: top.t },
      tB: { value: top.box },
      bT: { value: (bot || top).t },
      fT: { value: (front || side).t },
      fB: { value: (front || side).box },
      uNo: { value: new THREE.Vector4(front ? nose : -99, steep, flat, dust) },
      uIn: { value: new THREE.Color(inside) },
      uNoise: U.uNoise,
    },
    head = `varying vec3 vOp,vOn;uniform sampler2D sT,tT,bT,fT,uNoise;uniform vec4 sB,tB,fB,uNo;uniform vec3 uIn;
vec4 art(){vec3 n=normalize(vOn);vec2 q;if(vOp.z<uNo.x&&n.z<-uNo.y){q=(vec2(abs(vOp.x),vOp.y)-fB.xy)*fB.zw;return texture2D(fT,q);}
 if(abs(n.y)>uNo.z){q=(vec2(vOp.z,abs(vOp.x))-tB.xy)*tB.zw;if(n.y<0.)return vec4(texture2D(bT,q).rgb,1.);return texture2D(tT,q);}
 q=(vec2(vOp.z,vOp.y)-sB.xy)*sB.zw;return texture2D(sT,q);}\n`,
    hook = (body, normal) => (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOp,vOn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;vOn=normal;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + head)
        .replace('#include <map_fragment>', body)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(wear-.5)*.35,.08,1.);',
        );
    };
  const hull = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, side: THREE.DoubleSide });
  hull.onBeforeCompile = hook(
    `vec4 ar=art();if(ar.a<.5)discard;float wear=texture2D(uNoise,vOp.zy*.31+vOp.x*.17).r*.6+texture2D(uNoise,vOp.xz*.083+vOp.y*.11).g*.4;
     diffuseColor.rgb=ar.rgb/max(ar.a,.5);diffuseColor.rgb*=.86+.3*wear;
     // dust lies on top, and the lower body is dirty
     float du=uNo.w*(smoothstep(.35,.95,normalize(vOn).y)*.45+smoothstep(-.3,-1.3,vOp.y)*.7)*smoothstep(.35,.75,wear);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.25,.17),du);if(!gl_FrontFacing)diffuseColor.rgb=uIn;`,
    `{float hL=dot(diffuseColor.rgb,vec3(.5))*.02;vec2 dh=vec2(dFdx(hL),dFdy(hL));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);
      if(gl_FrontFacing&&abs(dt)>1e-9){vec3 gr=sign(dt)*(dh.x*R1+dh.y*R2);normal=normalize(abs(dt)*normal-gr*.6);}}`,
  );
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0a1114,
    roughness: 0.05,
    metalness: 0.15,
    transparent: true,
    opacity: 0.5,
    clearcoat: 1,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  glass.onBeforeCompile = hook('float wear=.5;if(art().a>.55)discard;', '');
  return { hull, glass };
}
/* Hull and glass of one aircraft, from a list of shapes */
export function dress(par, L, art) {
  const g = join(L),
    h = new THREE.Mesh(g, art.hull),
    w = new THREE.Mesh(g, art.glass);
  h.castShadow = h.receiveShadow = true;
  w.renderOrder = 11;
  par.add(h, w);
  return { hull: h, glass: w };
}
/* Lettering on a flat place. ry: direction that it faces */
export function label(par, text, x, y, z, h, { ry = PI / 2, rx = 0, rz = 0, color = '#0a0b0a', w = 0 } = {}) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.height = 64;
  g.font = '700 60px "Saira Condensed",sans-serif';
  c.width = Math.ceil(g.measureText(text).width) + 8;
  g.font = '700 60px "Saira Condensed",sans-serif';
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.fillText(text, 4, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w || (h * c.width) / 64, h),
    new THREE.MeshStandardMaterial({
      map: t,
      transparent: true,
      roughness: 0.7,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  par.add(m);
  return m;
}
