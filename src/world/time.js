/* Time of day: the sun moves all the time, and the ringed planet lights the night */
import * as THREE from 'three';
import { $, PI, V3, cos, exp, floor, hypot, lerp, max, sin, ss } from '../core/util.js';
import { PL, WIND, state } from '../core/state.js';
import { R, U, draw, post, rt, scene, skyLutM, skyRT } from '../core/renderer.js';
import { shadowJob, shadowStop, shadowTick, sweepShadows } from './build.js';
import { sunL } from '../aircraft/parts.js';

export const TIMES = [
  { n: 'Late afternoon', h: 16.56 },
  { n: 'Sunset', h: 17.62 },
  { n: 'Morning', h: 7.98 },
  { n: 'Midday', h: 12 },
  { n: 'Twilight', h: 18.42 },
  { n: 'Night', h: 22 },
];
export let tod = 0,
  exposure = 1,
  hour = TIMES[0].h;
/* Exposure by height of the sun in degrees, as an eye adapts */
const EX = [
  [-90, 1.75],
  [-14, 1.95],
  [-5, 2.3],
  [0, 1.55],
  [5, 1.05],
  [19, 0.72],
  [26, 0.66],
  [58, 0.44],
  [90, 0.42],
];
const base = Math.atan2(-WIND.z, -WIND.x),
  dir = (el, az) => {
    const e = (el * PI) / 180,
      w = base + (az * PI) / 180;
    return V3(cos(e) * cos(w), sin(e), cos(e) * sin(w));
  },
  NOON = dir(62, -70),
  WEST = dir(0, 20);
const sunAt = (h) => {
  const t = ((h - 12) * PI) / 12;
  return NOON.clone().multiplyScalar(cos(t)).addScaledVector(WEST, sin(t)).normalize();
};
const depth = (s, H0) => {
  let t = 0,
    q = 0;
  const e = Math.sqrt(1 - s.y * s.y);
  for (let k = 1; k <= 70; k++) {
    const x = 6e5 * (k / 70) ** 2,
      m = (x + q) / 2,
      h = hypot(6360120 + m * s.y, m * e) - 6360e3;
    t += exp(-max(h, -4000) / H0) * (x - q);
    q = x;
  }
  return t;
};
const pm = new THREE.PMREMGenerator(R);
let env = null,
  lastSky = V3(0, -2, 0),
  lastEnv = V3(0, -2, 0),
  lastSh = V3(0, -2, 0);
/* Sun, light and exposure: cheap, so it runs in every frame */
function light() {
  const s = U.uDay.value.copy(sunAt(hour)),
    el = (Math.asin(s.y) * 180) / PI,
    r = depth(s, 8000),
    m = depth(s, 1500);
  let E = [
    [4.6, state.sea ? 14.6 : 15.8],
    [10.8, state.sea ? 14.5 : 14.8],
    [26.5, state.sea ? 15.1 : 15.2],
  ].map(([b, c]) => 20 * exp(-(b * r + c * m) * 1e-6) * ss(-1.6, 0.6, el));
  const G = state.sea ? [0.045, 0.09, 0.11] : [0.56, 0.35, 0.21];
  U.uGround.value.set(E[0] * G[0], E[1] * G[1], E[2] * G[2]).multiplyScalar((max(s.y, 0) + 0.12) / PI);
  if (el < -1.6) {
    const n = 0.95 * ss(-1.6, -8, el);
    E = [n * 0.62, n * 0.8, n];
    U.uSun.value.copy(PL);
    U.uGround.value.set(E[0] * G[0], E[1] * G[1], E[2] * G[2]).multiplyScalar(0.13);
  } else {
    U.uSun.value.copy(s);
    if (s.y < 0.01) U.uSun.value.setY(0.01).normalize();
  }
  U.uSunE.value.set(...E);
  U.uNight.value = ss(5, -4, el);
  let i = 1;
  while (EX[i][0] < el) i++;
  exposure =
    lerp(EX[i - 1][1], EX[i][1], (el - EX[i - 1][0]) / (EX[i][0] - EX[i - 1][0])) * (state.sea ? 0.95 : 1);
  const M = max(...E, 0.001);
  sunL.color.setRGB(E[0] / M, E[1] / M, E[2] / M);
  sunL.base = M;
}
function sky() {
  lastSky.copy(U.uDay.value);
  draw(skyLutM, skyRT);
}
function reflections() {
  lastEnv.copy(U.uDay.value);
  const o = env;
  draw(greyM, greyRT);
  env = pm.fromEquirectangular(greyRT.texture);
  scene.environment = env.texture;
  o?.dispose();
}
/* A jump to one of the named times */
export function setTime(i) {
  tod = i % TIMES.length;
  setHour(TIMES[tod].h);
}
export function setHour(h) {
  hour = ((h % 24) + 24) % 24;
  light();
  shadowStop();
  sweepShadows(U.uSun.value);
  lastSh.copy(U.uSun.value);
  R.shadowMap.autoUpdate = true;
  sky();
  reflections();
}
export const nextTime = () => {
  const L = TIMES.map((t, i) => [(t.h - hour + 24) % 24, i]).filter((t) => t[0] > 0.12);
  setTime(L.sort((a, b) => a[0] - b[0])[0][1]);
};
export const clock = () =>
  String(floor(hour)).padStart(2, '0') + ':' + String(floor((hour % 1) * 60)).padStart(2, '0');
export function dayTick(dt) {
  const len = +$('day').value; // minutes for one day, 0 = the sun stands still
  if (len && state.playing) {
    hour = (hour + (dt * 24) / (len * 60)) % 24;
    light();
  }
  shadowTick(dt, 1.6);
  const s = U.uDay.value;
  // small steps, so that no single frame pays for all of them
  if (s.angleTo(lastSky) > 0.004) sky();
  else if (s.angleTo(lastEnv) > 0.03) reflections();
  if (!state.sea && U.uSun.value.angleTo(lastSh) > 0.004 && shadowJob(U.uSun.value))
    lastSh.copy(U.uSun.value);
}
const greyRT = rt(512, 256),
  greyM = post(
    'uniform sampler2D t;void main(){vec3 c=texture2D(t,vU).rgb;gl_FragColor=vec4(mix(vec3(dot(c,vec3(.25,.6,.15))),c,.22)*1.12,1.);}',
    { t: { value: skyRT.texture } },
  );
greyRT.texture.mapping = THREE.EquirectangularReflectionMapping;
