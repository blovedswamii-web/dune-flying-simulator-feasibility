/* Vapour ribbons that stream from the wing tips and wing roots in hard turns */
import * as THREE from 'three';
import { V3, clamp, ss } from '../core/util.js';
import { S, state } from '../core/state.js';
import { P } from '../world/terrain.js';
import { U, cam, scene } from '../core/renderer.js';
import { Q } from '../aircraft/data.js';

const N = 48,
  R = 4,
  pos = new Float32Array(R * N * 6),
  al = new Float32Array(R * N * 4),
  g = new THREE.BufferGeometry(),
  ix = [];
for (let r = 0; r < R; r++)
  for (let i = 0; i < N - 1; i++) {
    const a = (r * N + i) * 2;
    ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
for (let i = 0; i < R * N * 2; i++) al[i * 2 + 1] = i % 2 ? 1 : -1;
g.setIndex(ix);
g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
g.setAttribute('v', new THREE.BufferAttribute(al, 2));
const mesh = new THREE.Mesh(
  g,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uSunE: U.uSunE },
    vertexShader:
      'attribute vec2 v;varying vec2 q;void main(){q=v;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:
      'precision highp float;uniform vec3 uSunE;varying vec2 q;void main(){float e=1.-q.y*q.y;gl_FragColor=vec4(uSunE*.2+.12,q.x*e*e);}',
  }),
);
mesh.frustumCulled = false;
mesh.renderOrder = 14;
scene.add(mesh);
const L = [...Array(R)].map(() => []);
let acc = 0;
export function vortexTick(dt) {
  acc += dt;
  const on = Q.tips && !S.dead && state.playing,
    wet = state.sea ? 1.25 : 0.75,
    hard = on ? ss(3.2, 6.5, S.g) * ss(70, 150, S.ias) * wet : 0,
    lex = on ? ss(0.18, 0.42, S.alpha) * ss(60, 130, S.ias) * wet : 0;
  mesh.visible = hard + lex > 0.01 || L.some((l) => l.some((p) => p.a > 0.01));
  if (!mesh.visible) return;
  const add = acc > 1 / 60;
  if (add) acc = 0;
  for (let r = 0; r < R; r++) {
    const l = L[r];
    for (const p of l) {
      p.a *= Math.exp(-dt * 3.4);
      p.w += dt * (r < 2 ? 0.4 : 0.9);
      // the world repeats: bring old points along when the aircraft crosses the edge
      for (const c of ['x', 'z']) p[c] -= P * Math.round((p[c] - S.p[c]) / P);
    }
    if (Q.tips && (add || !l.length)) {
      const t = Q.tips[r >> 1],
        p = V3(r % 2 ? t[0] : -t[0], t[1], t[2])
          .applyQuaternion(S.q)
          .add(S.p);
      p.a = clamp(r < 2 ? hard * 0.85 : lex * 0.4);
      p.w = r < 2 ? 0.08 : 0.22;
      l.unshift(p);
      if (l.length > N) l.pop();
    }
    for (let i = 0; i < N; i++) {
      const k = (r * N + i) * 2,
        p = l[Math.min(i, l.length - 1)];
      if (!p) continue;
      const a = l[Math.max(0, Math.min(i, l.length - 1) - 1)],
        b = l[Math.min(i + 1, l.length - 1)],
        s = V3().subVectors(b, a).cross(V3().subVectors(cam.position, p)).normalize().multiplyScalar(p.w);
      pos.set([p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z], k * 3);
      al[k * 2] = al[k * 2 + 2] = i ? p.a : 0;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.v.needsUpdate = true;
}
