/* Time of day */
import * as THREE from 'three';
import { PI, cos, exp, hypot, max, sin } from '../core/util.js';
import { WIND, state } from '../core/state.js';
import { R, U, draw, post, rt, scene, skyLutM, skyRT } from '../core/renderer.js';
import { sweepShadows } from './build.js';
import { sunL } from '../aircraft/parts.js';

export const TIMES = [
  { n: 'Late afternoon', el: 19, az: 10, ex: 0.72 },
  { n: 'Sunset', el: 5, az: 52, ex: 1.05 },
  { n: 'Morning', el: 26, az: 150, ex: 0.66 },
  { n: 'Midday', el: 58, az: -70, ex: 0.52 },
];
export let tod = 0,
  exposure = 1;
const pm = new THREE.PMREMGenerator(R);
let env = null;
export function setTime(i) {
  tod = i % TIMES.length;
  const T = TIMES[tod],
    e = (T.el * PI) / 180,
    a = (T.az * PI) / 180,
    w = Math.atan2(-WIND.z, -WIND.x) + a,
    s = U.uSun.value.set(cos(e) * cos(w), sin(e), cos(e) * sin(w));
  const od = (H0) => {
      let t = 0,
        L = 6e5,
        q = 0;
      for (let k = 1; k <= 200; k++) {
        const x = L * (k / 200) ** 2,
          m = (x + q) / 2,
          h = hypot(6360120 + m * s.y, m * cos(e)) - 6360e3;
        t += exp(-h / H0) * (x - q);
        q = x;
      }
      return t;
    },
    r = od(8000),
    m = od(1500);
  const E = [
    [4.6, state.sea ? 14.6 : 15.8],
    [10.8, state.sea ? 14.5 : 14.8],
    [26.5, state.sea ? 15.1 : 15.2],
  ].map(([b, c]) => 20 * exp(-(b * r + c * m) * 1e-6));
  U.uSunE.value.set(...E);
  const G = state.sea ? [0.045, 0.09, 0.11] : [0.56, 0.35, 0.21];
  U.uGround.value.set(E[0] * G[0], E[1] * G[1], E[2] * G[2]).multiplyScalar((s.y + 0.12) / PI);
  exposure = T.ex * (state.sea ? 0.95 : 1);
  sweepShadows(s);
  R.shadowMap.autoUpdate = true;
  draw(skyLutM, skyRT);
  const o = env;
  draw(greyM, greyRT);
  env = pm.fromEquirectangular(greyRT.texture);
  scene.environment = env.texture;
  o?.dispose();
  const M = max(...E, 0.001);
  sunL.color.setRGB(E[0] / M, E[1] / M, E[2] / M);
  sunL.base = M;
}
const greyRT = rt(512, 256),
  greyM = post(
    'uniform sampler2D t;void main(){vec3 c=texture2D(t,vU).rgb;gl_FragColor=vec4(mix(vec3(dot(c,vec3(.25,.6,.15))),c,.22)*1.12,1.);}',
    { t: { value: skyRT.texture } },
  );
greyRT.texture.mapping = THREE.EquirectangularReflectionMapping;
