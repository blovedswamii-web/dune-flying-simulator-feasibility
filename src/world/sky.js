/* Sky, planet and clouds */
import * as THREE from 'three';
import { PL } from '../core/state.js';
import { COMMON, U, scene } from '../core/renderer.js';

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  depthTest: false,
  uniforms: { ...U, uPl: { value: PL } },
  vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.);}`,
  fragmentShader:
    COMMON +
    `uniform vec3 uPl,uDay;uniform float uSea;varying vec3 vD;
void main(){vec3 d=normalize(vD),c=skyL(normalize(vec3(d.x,max(d.y,.012),d.z)),0.);float up=smoothstep(-.01,.12,d.y);
 vec3 X=normalize(cross(uPl,vec3(.25,1.,.1))),Y=cross(X,uPl);float r=uSea>.5?.33:.105;vec2 q=vec2(dot(d,X),dot(d,Y))/r;float f=dot(d,uPl),b=dot(q,q);vec3 add=vec3(0.);
 vec3 ls=normalize(uDay*.9-uPl*.25+vec3(0.,.15,0.));bool on=f>0.&&b<1.;
 if(on){vec3 n=X*q.x+Y*q.y-uPl*sqrt(1.-b);float la=dot(n,normalize(vec3(.28,1.,.3)));float bd=texture2D(uNoise,vec2(.2+q.x*.012,la*.33)).r;
  add=mix(vec3(.62,.46,.36),vec3(.9,.8,.68),smoothstep(.35,.65,bd))*smoothstep(-.05,.9,dot(n,ls))*smoothstep(1.,.965,b);
  if(uSea>.5){vec2 m=q*.21;float a=texture2D(uNoise,m).r,e=texture2D(uNoise,m*3.1+.4).g,k=texture2D(uNoise,m*vec2(.9,1.7)+a*.13+.2).r;vec3 mc=mix(vec3(.36,.17,.12),vec3(.74,.50,.38),smoothstep(.32,.7,a*.6+e*.4));mc=mix(mc,vec3(.86,.80,.74),smoothstep(.035,.0,abs(k-.5))*.7);mc*=.75+.5*e;
   add=mc*(smoothstep(-.08,.8,dot(n,ls))+.03)*smoothstep(1.,.985,b)*.8;}}
 vec3 Q=normalize(vec3(.28,1.,.3));float dq=dot(d,Q);if(uSea<.5&&f>0.&&abs(dq)>1e-4){float t=dot(uPl,Q)/dq;vec3 h=d*t-uPl;float a=length(h)/r;if(t>0.&&a>1.28&&a<2.35&&!(on&&t>1.)){
  float g=texture2D(uNoise,vec2(a*.42,.5)).g;float al=smoothstep(1.28,1.36,a)*smoothstep(2.35,2.25,a)*smoothstep(.3,.62,g)*(1.-.85*smoothstep(.03,.0,abs(a-1.93)));add=mix(add,vec3(.86,.72,.58)*.75,al*.8);}}
 c+=add*up*(uSea>.5?1.15:.62)*exp(-.12/max(d.y,.03));
 if(d.y>.01){vec2 u=d.xz/(d.y+.09);u+=uTime*.0006;float a=texture2D(uNoise,u*.055).r,e=texture2D(uNoise,vec2(dot(u,WD)*.05,dot(u,vec2(-WD.y,WD.x))*.32)+a*.12).g;
  float k=smoothstep(mix(.5,.4,uSea),mix(.85,.78,uSea),a*.45+e*.65)*smoothstep(.02,.22,d.y);float m=max(dot(d,uSun),0.);c=mix(c,c*.6+uSunE*(.05+.16*pow(m,8.)+.5*pow(m,120.)),k*.55);}
 float night=smoothstep(.06,-.12,uDay.y);if(night>0.&&!on){vec3 g=floor(d*260.);float h=fract(sin(dot(g,vec3(12.98,78.2,37.7)))*43758.5);c+=step(.9985,h)*up*night*.12*smoothstep(.6,.1,length(fract(d*260.)-.5));}
 float mu=dot(d,uDay);if(uDay.y>-.03)c+=uSunE*(smoothstep(.99994,.99997,mu)*60.+.5*exp((mu-1.)*9000.))*smoothstep(-.012,.004,d.y);
 gl_FragColor=vec4(stormOn(c,d,1e5),1.);}`,
});
const skyMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), skyMat);
skyMesh.frustumCulled = false;
skyMesh.renderOrder = -10;
scene.add(skyMesh);
