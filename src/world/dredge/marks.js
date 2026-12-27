/* What the dredge does to the ground: tracks, trench, waste ridges and the glass that is gone.
   The trench is real terrain. The fine marks live in a texture with two metre-wide pixels per metre. */
import * as THREE from 'three';
import { cos, floor, hypot, max, min, sin } from '../../core/util.js';
import { CAST, CELL, H, N, ROCK, at, fields, wrap } from '../terrain.js';
import { R, U } from '../../core/renderer.js';

const S = 2048, // pixels per field, 0.5 m each
  data = new Uint8Array(S * 2 * S * 4);
let tex = null;
const dirty = [null, null]; // [x0, y0, x1, y1] in pixels of the whole picture
const grow = (i, x, y) => {
  const d = dirty[i];
  if (!d) dirty[i] = [x, y, x, y];
  else {
    d[0] = min(d[0], x);
    d[1] = min(d[1], y);
    d[2] = max(d[2], x);
    d[3] = max(d[3], y);
  }
};
export function initMarks() {
  tex = new THREE.DataTexture(data, S * 2, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  U.uMk.value = tex;
  fields.forEach((f, i) => i < 2 && U.uFd.value[i].set(f.x, f.z, 0, 1));
  dirty[0] = dirty[1] = null;
}
const idx = (i, x, z) => {
  const f = fields[i],
    px = floor((wrap(x - f.x) / 1024 + 0.5) * S),
    pz = floor((wrap(z - f.z) / 1024 + 0.5) * S);
  return px < 0 || pz < 0 || px >= S || pz >= S ? -1 : (pz * S * 2 + px + i * S) * 4;
};
/* c: 0 pressed, 1 dug, 2 waste, 3 glass taken */
export function put(i, x, z, c, v, clear) {
  const k = idx(i, x, z);
  if (k < 0) return;
  if (clear) data[k] = data[k + 1] = data[k + 2] = 0;
  data[k + c] = clear ? v * 255 : max(data[k + c], v * 255);
  const q = k / 4;
  grow(i, q % (S * 2), floor(q / (S * 2)));
}
export const taken = (i, x, z) => {
  const k = idx(i, x, z);
  return k < 0 ? 1 : data[k + 3] / 255;
};
export const markAt = (i, x, z) => {
  const k = idx(i, x, z);
  return k < 0 ? [0, 0, 0, 0] : [...data.subarray(k, k + 4)];
};
/* Wind rubs the marks out, a few rows at a time. The glass that is gone stays gone */
let row = 0,
  part = 0;
export function weather(dt, wind) {
  part += (S * dt * wind) / 7; // one pass in about 7 seconds
  while (part > 1) {
    part--;
    row = (row + 1) % S;
    for (let k = row * S * 8, e = k + S * 8; k < e; k += 4) {
      if (data[k] && Math.random() < 0.06) data[k]--;
      if (data[k + 1] && Math.random() < 0.035) data[k + 1]--;
      if (data[k + 2] && Math.random() < 0.02) data[k + 2]--;
    }
  }
}
/* Terrain cells that changed since the last upload */
let cells = null;
export function shape(x, z, f) {
  const i = Math.round(x / CELL) & (N - 1),
    j = Math.round(z / CELL) & (N - 1),
    k = j * N + i;
  if (ROCK[k] > 0.02) return;
  const h = f(H[k], k);
  if (h == H[k]) return;
  CAST[k] += h - H[k]; // the shadow follows the new shape
  H[k] = h;
  if (!cells) cells = [i, j, i, j];
  else if (Math.abs(i - cells[0]) < 200 && Math.abs(j - cells[1]) < 200) {
    cells[0] = min(cells[0], i);
    cells[1] = min(cells[1], j);
    cells[2] = max(cells[2], i);
    cells[3] = max(cells[3], j);
  }
}
let wait = 0,
  mips = 0,
  full = 0;
/* Sends only the changed rectangle to the graphics chip */
export function upload(dt) {
  wait -= dt;
  mips -= dt;
  if (wait > 0) return;
  wait = 0.25;
  const gl = R.getContext(),
    send = (t, x0, y0, x1, y1, w, fmt, type, src) => {
      const h = R.properties.get(t).__webglTexture;
      if (!h) return false;
      R.state.activeTexture(gl.TEXTURE0);
      R.state.bindTexture(gl.TEXTURE_2D, h);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, w);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, fmt, type, src);
      for (const p of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS])
        gl.pixelStorei(p, 0);
      return true;
    };
  let any = 0;
  for (let i = 0; i < 2; i++)
    if (dirty[i] && send(tex, ...dirty[i], S * 2, gl.RGBA, gl.UNSIGNED_BYTE, data)) {
      dirty[i] = null;
      any = 1;
    }
  if (any && mips < 0) {
    R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(tex).__webglTexture);
    gl.generateMipmap(gl.TEXTURE_2D);
    mips = 2;
  }
  if (cells) {
    let [a, b, c, d] = cells;
    if (send(U.uH.value, a, b, c, d, N, gl.RED, gl.FLOAT, H)) {
      const n = U.uN.value.image.data,
        h = THREE.DataUtils.toHalfFloat;
      a = max(a - 1, 0);
      b = max(b - 1, 0);
      c = min(c + 1, N - 1);
      d = min(d + 1, N - 1);
      for (let j = b; j <= d; j++)
        for (let i = a; i <= c; i++) {
          const k = (j * N + i) * 4;
          n[k] = h((at(H, i + 1, j) - at(H, i - 1, j)) / (2 * CELL));
          n[k + 1] = h((at(H, i, j + 1) - at(H, i, j - 1)) / (2 * CELL));
          n[k + 3] = h(H[j * N + i]);
        }
      send(U.uN.value, a, b, c, d, N, gl.RGBA, gl.HALF_FLOAT, n);
      gl.generateMipmap(gl.TEXTURE_2D);
      cells = null;
    }
  }
  // now and then the whole picture goes up once, so that marks the wind has rubbed out also fade on screen
  full -= 0.25;
  if (full < 0) {
    if (full > -9) for (const i of [0, 1]) if (fields[i]) dirty[i] = [i * S, 0, i * S + S - 1, S - 1];
    full = 45;
  }
}
/* A band across the direction of travel. f(u) gets the distance from the middle in metres */
export function band(i, x, z, yaw, off, half, f) {
  const rx = cos(yaw),
    rz = -sin(yaw);
  for (let u = -half; u <= half; u += 0.38) {
    const v = f(u);
    if (v) put(i, x + rx * (off + u), z + rz * (off + u), v[0], v[1], v[2]);
  }
}
export const near = (a, b) => hypot(wrap(a.x - b.x), wrap(a.z - b.z));
