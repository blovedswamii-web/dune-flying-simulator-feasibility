/* Exhaust flame: a small volume behind each nozzle, sampled along the view ray */
import * as THREE from 'three';
import { U } from '../core/renderer.js';
import { add, noMask } from '../aircraft/parts.js';

const LEN = 9;
/* w, h: half width and half height of the nozzle. core, tail: colours. boxy: 1 for a flat nozzle, 0 for a round one. */
export function plume(
  par,
  x,
  y,
  z,
  w,
  h,
  { core = [0.75, 0.9, 3.2], tail = [3.4, 1.05, 0.28], boxy = 0, len = 1 } = {},
) {
  const g = new THREE.BoxGeometry(w * 4, h * 4, LEN);
  g.translate(0, 0, LEN / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      a: { value: 0 },
      t: U.uTime,
      uNoise: U.uNoise,
      sz: { value: new THREE.Vector4(w, h, boxy, len) },
      c1: { value: new THREE.Vector3(...core) },
      c2: { value: new THREE.Vector3(...tail) },
    },
    vertexShader:
      'varying vec3 p,o;void main(){p=position;o=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;uniform float a,t;uniform vec4 sz;uniform vec3 c1,c2;uniform sampler2D uNoise;varying vec3 p,o;
void main(){vec3 d=normalize(p-o),lo=vec3(-2.*sz.xy,0.),hi=vec3(2.*sz.xy,${LEN}.),A=(lo-o)/d,B=(hi-o)/d,mn=min(A,B);float t0=max(max(mn.x,max(mn.y,mn.z)),0.),t1=length(p-o);
 float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+t*7.),ds=(t1-t0)/26.,L=${LEN}.*sz.w*(.42+.58*a),D=min(sz.x,sz.y)*2.;vec3 C=vec3(0.);
 for(int i=0;i<26;i++){vec3 q=o+d*(t0+(float(i)+j)*ds);float u=q.z/L;if(u>1.||q.z<0.)continue;
  // the hot gas streams back and breaks up toward the tail
  vec2 n=textureLod(uNoise,vec2(q.z*.05-t*1.9,q.x*.11+q.y*.17),0.).rg-.5,n2=textureLod(uNoise,vec2(q.z*.17-t*4.3,q.y*.3-q.x*.23),0.).gr-.5;
  vec2 e=(q.xy+(n*.55+n2*.22)*u*D*1.5)/sz.xy;float s=q.z/(D*1.75),cell=fract(s),k=floor(s);
  float pinch=1.-.16*sin(3.14159*cell)*exp(-u*3.),r=mix(length(e),pow(pow(abs(e.x),4.)+pow(abs(e.y),4.),.25),sz.z*(1.-smoothstep(0.,.5,u)))/(pinch*mix(.96,.5+.35*u,smoothstep(0.,1.,u)));
  float sheath=exp(-pow((r-.72)/.24,2.))*(1.-smoothstep(.0,.75,u)),body=smoothstep(1.15,.1,r)*pow(1.-u,1.6)*(.75+1.1*n.x+.7*n2.x);
  // shock diamonds: bright spindles where the pressure waves cross, weaker with each cell
  float dia=smoothstep(.62*(1.-abs(cell*2.-1.)),0.,r)*smoothstep(.12,.5,cell)*exp(-k*.42)*step(k,6.)*smoothstep(1.,.5,u);
  vec3 col=mix(c1,c2,smoothstep(.02,.5,u+n.x*.25));
  C+=(col*(body*.62+sheath*.34)+mix(vec3(4.2,3.7,3.9),c1*2.4,.25)*dia*2.6)*ds;}
 gl_FragColor=vec4(C*a*2.1*(.93+.07*sin(t*71.))/(.35+D*.75),1.);}`,
  });
  const o = noMask(add(par, g, m, x, y, z));
  o.renderOrder = 17;
  o.set = (a) => {
    m.uniforms.a.value = a;
    o.visible = a > 0.02;
  };
  o.set(0);
  return o;
}
