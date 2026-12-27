/* Post-processing and final image */
import { harrowShadow } from '../world/harrow/body.js';
import { sendGrains } from '../effects/harrow-sand.js';
import * as THREE from 'three';
import { $, V3, abs, calm, clamp, hypot, max, min, ss } from './util.js';
import { S, ST, state } from './state.js';
import { R, U, cam, draw, maskRT, post, rt, scene } from './renderer.js';
import { craft } from '../aircraft/parts.js';
import { maskCam, maskMat } from '../aircraft/data.js';
import { exposure } from '../world/time.js';
import { dredgeShadow, nearD, nearest } from '../world/dredge.js';
import { cityView } from '../world/city.js';
import { STACKS } from '../world/dredge/model.js';

export let main,
  blo = [],
  W = 1,
  Hh = 1;
const mk = (u) => Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }]));
const downM = post(
  `uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=min(texture2D(t,vU+o*px).rgb,vec3(40.));}c*=.25;if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.5,2.4,l*k);}gl_FragColor=vec4(c,1.);}`,
  mk({ t: null, px: new THREE.Vector2(), k: 0 }),
);
const upM = post(
  `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vU).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=texture2D(t,vU+o*px).rgb*1.+2.*texture2D(t,vU+(i<2?vec2(o.x,0.):vec2(0.,float(i)*2.-5.))*px).rgb;}gl_FragColor=vec4(c/16.*.85,1.);}`,
  mk({ t: null, px: new THREE.Vector2() }),
);
upM.blending = THREE.AdditiveBlending;
upM.transparent = true;
const finM = post(
  `uniform sampler2D t,b;uniform vec3 s;uniform float ex,tm,asp;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
uniform vec3 heat;uniform vec4 hot;void main(){float hb=vU.y-heat.x-(vU.x-.5)*heat.y,ha=heat.z*exp(-hb*hb*420.);vec2 hv=vU+vec2(sin(vU.y*410.+heat.x*90.+tm*8.98)*.55+sin(vU.y*170.-tm*5.386+vU.x*23.),sin(vU.x*120.+tm*6.283+vU.y*260.))*vec2(.0011,.0007)*ha;{vec2 e=(vU-hot.xy)*vec2(asp,1.)/max(hot.z,1e-3);e.y-=.8;float k=hot.w*exp(-e.x*e.x*1.6-e.y*e.y*.7);hv+=vec2(sin(vU.y*300./max(hot.z*6.,.3)-tm*18.)+.6*sin(vU.x*230.+tm*11.),cos(vU.y*210.-tm*14.))*.0016*k;}vec3 c=texture2D(t,hv).rgb;vec3 g=texture2D(b,vU).rgb;c+=g*.035;
 if(s.z>0.){vec2 d=(s.xy-vU)/20.;vec2 u=vU;float w=1.;vec3 r=vec3(0.);u+=d*fract(sin(dot(vU,vec2(12.9,78.2))*437.)*43758.5);for(int i=0;i<20;i++){r+=min(texture2D(b,u).rgb,vec3(12.))*w;u+=d;w*=.93;}c+=min(r*.0007,vec3(.35))*s.z;}
 vec2 q=vU-.5;c*=1.-dot(q,q)*.55;c=aces(c*ex*1.5);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.14);c=max(c,0.);c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(vU+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.010;gl_FragColor=vec4(c,1.);}`,
  mk({ t: null, b: null, s: V3(), ex: 1, tm: 0, asp: 1, heat: V3(), hot: new THREE.Vector4() }),
);
export function resize() {
  const w = innerWidth,
    h = innerHeight,
    q = min(+$('qual').value, max(devicePixelRatio || 1, 1));
  R.setPixelRatio(1);
  R.setSize(Math.round(w * q), Math.round(h * q), false);
  W = max(8, Math.round(w * q * state.scale));
  Hh = max(8, Math.round(h * q * state.scale));
  main?.dispose();
  blo.forEach((b) => b.dispose());
  main = rt(W, Hh, { depthBuffer: true, samples: 4 });
  blo = [];
  for (let i = 1; i <= 6; i++) blo.push(rt(max(2, W >> i), max(2, Hh >> i)));
  cam.aspect = w / h;
  const d = min(devicePixelRatio || 1, 2);
  hud.width = w * d;
  hud.height = h * d;
  hc.setTransform(d, 0, 0, d, 0, 0);
}
export const hud = $('hud'),
  hc = hud.getContext('2d');
addEventListener('resize', resize);
$('qual').onchange = () => {
  state.scale = state.ceil = 1;
  resize();
};
export function renderFrame() {
  maskCam.position.copy(craft.position).addScaledVector(U.uSun.value, 90);
  maskCam.lookAt(craft.position);
  maskCam.updateMatrixWorld();
  U.uMaskM.value.multiplyMatrices(maskCam.projectionMatrix, maskCam.matrixWorldInverse);
  const vis = craft.visible;
  dredgeShadow();
  harrowShadow();
  sendGrains();
  cityView();
  R.setClearColor(0, 1);
  // the craft alone, from the sun, gives its ground shadow
  const hid = scene.children.filter((o) => o !== craft && o.visible);
  hid.forEach((o) => (o.visible = false));
  scene.overrideMaterial = maskMat;
  const sm = R.shadowMap.enabled;
  R.shadowMap.autoUpdate = false;
  const ev = scene.environment;
  R.setRenderTarget(maskRT);
  R.clear();
  R.render(scene, maskCam);
  scene.overrideMaterial = null;
  hid.forEach((o) => (o.visible = true));
  R.shadowMap.autoUpdate = true;
  U.uMaskL.value = clamp((S.agl || 0) / 45, 0, 4);
  R.setRenderTarget(main);
  R.clear();
  R.render(scene, cam);
  let src = main;
  blo.forEach((b, i) => {
    downM.uniforms.t.value = src.texture;
    downM.uniforms.px.value.set(0.5 / b.width, 0.5 / b.height);
    downM.uniforms.k.value = i ? 0 : exposure;
    draw(downM, b);
    src = b;
  });
  for (let i = blo.length - 1; i > 0; i--) {
    upM.uniforms.t.value = blo[i].texture;
    upM.uniforms.px.value.set(1 / blo[i].width, 1 / blo[i].height);
    draw(upM, blo[i - 1]);
  }
  const f = finM.uniforms,
    v = U.uSun.value.clone().multiplyScalar(1e4).add(cam.position).project(cam),
    fr = cam.getWorldDirection(V3()).dot(U.uSun.value);
  f.t.value = main.texture;
  f.b.value = blo[0].texture;
  f.s.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, ss(0.3, 0.75, fr));
  f.ex.value = exposure;
  f.tm.value = U.uTime.value % 7;
  {
    const d = cam.getWorldDirection(V3()),
      h = V3(d.x, 0, d.z).normalize().multiplyScalar(9e3).add(cam.position).project(cam),
      r = V3(1, 0, 0).applyQuaternion(cam.quaternion);
    f.heat.value.set(
      h.y * 0.5 + 0.5,
      (-r.y * cam.aspect) / max(0.2, hypot(r.x, r.z)),
      abs(d.y) > 0.9 || calm
        ? 0
        : ss(0.05, 0.35, U.uSun.value.y) *
            ss(1100, 150, S.agl) *
            (1 - ST.near) *
            ss(900, 3600, hypot(U.uCity.value.x - cam.position.x, U.uCity.value.y - cam.position.z)) *
            0.75,
    );
  }
  {
    // hot air above the exhaust stacks of a dredge
    const d = nearest;
    f.asp.value = cam.aspect;
    f.hot.value.w = 0;
    if (d && nearD < 2500 && !state.sea && !calm) {
      const p = V3(
          d.vx + Math.sin(d.yaw) * STACKS[1][1],
          d.y + d.air + 37,
          d.vz + Math.cos(d.yaw) * STACKS[1][1],
        ),
        v = p.clone().sub(cam.position);
      if (v.dot(cam.getWorldDirection(V3())) > 1) {
        const D = v.length();
        p.project(cam);
        f.hot.value.set(
          p.x * 0.5 + 0.5,
          p.y * 0.5 + 0.5,
          9 / (D * Math.tan((cam.fov * Math.PI) / 360)),
          d.heat * ss(2500, 900, D),
        );
      }
    }
  }
  draw(finM, null);
}
