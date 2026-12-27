/* Cockpit: the head of the insect. Flat armoured panes in a heavy frame, a seat, instruments and moving controls */
import * as THREE from 'three';
import { PI, V3 } from '../../core/util.js';
import { pilot } from '../parts.js';
import { Kit, MT, at } from './kit.js';

export const cabin = new THREE.Group();
/* Canopy: opens upward on a hinge behind the pilot */
export const canopy = new THREE.Group();
canopy.position.set(0, 0.95, -2.42);
cabin.add(canopy);
const cg = new THREE.Group();
cg.position.copy(canopy.position).negate();
canopy.add(cg);
const RZ = [-4.97, -4.02, -3.2, -2.46],
  RA = [12, 42, 70, 110, 138, 168],
  N = (z, a) =>
    at(z, a, 0.1)
      .sub(at(z, a, 0))
      .normalize(),
  fr = new Kit(),
  gp = [];
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 6; j++) {
    const a = at(RZ[i], RA[j], 0.03),
      n = N(RZ[i], RA[j]),
      edge = j == 0 || j == 5;
    if (i < 3)
      fr.bar(
        a,
        at(RZ[i + 1], RA[j], 0.03),
        n,
        edge ? 0.17 : 0.085,
        edge ? 0.14 : 0.1,
        edge ? MT.ti : MT.black,
      );
    if (j < 5) {
      const b = at(RZ[i], RA[j + 1], 0.03);
      fr.bar(a, b, n, i == 0 || i == 3 ? 0.15 : 0.085, 0.11, i == 3 ? MT.ti : MT.black);
      if (i < 3) {
        const c = at(RZ[i + 1], RA[j + 1], 0.03),
          d = at(RZ[i + 1], RA[j], 0.03);
        // the last pane in the middle is armour: the brow
        if (i == 2 && j == 2) {
          const g = new THREE.BufferGeometry();
          g.setAttribute(
            'position',
            new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
          );
          g.computeVertexNormals();
          fr.put(g, MT.shell, null);
          fr.bar(a.clone().lerp(b, 0.5), c.clone().lerp(d, 0.5), n, 0.3, 0.12, MT.black);
        } else gp.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
    fr.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 6), MT.steel, ...at(RZ[i], RA[j], 0.09));
  }
fr.build(cg);
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
g.computeVertexNormals();
export const glass2 = new THREE.Mesh(
  g,
  new THREE.MeshPhysicalMaterial({
    color: 0x0c0d0e,
    roughness: 0.07,
    metalness: 0.75,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1,
    side: THREE.DoubleSide,
    flatShading: true,
    depthWrite: false,
  }),
);
glass2.renderOrder = 11;
cg.add(glass2);

/* Tub, seat and side consoles */
const k = new Kit();
k.box(1.7, 0.06, 2.6, MT.dark, 0, -0.62, -3.65);
k.box(1.9, 1.5, 0.08, MT.dark, 0, 0.1, -2.44);
for (const s of [-1, 1]) {
  k.box(0.36, 0.5, 1.7, MT.dark, s * 0.72, -0.32, -3.4, 0, 0, s * 0.05);
  k.box(0.3, 0.02, 1.3, MT.rub, s * 0.7, -0.055, -3.42, 0, 0, s * 0.05);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 3; j++)
      if ((i * 7 + j * 5) % 4)
        k.box(0.035, 0.03, 0.05, j % 2 ? MT.steel : MT.ti, s * (0.62 + j * 0.075), -0.035, -3.95 + i * 0.125);
}
k.box(0.56, 0.12, 0.6, MT.rub, 0, -0.35, -3.12);
k.box(0.62, 1.1, 0.14, MT.dark, 0, 0.12, -2.76, 0.16);
k.box(0.34, 0.26, 0.12, MT.rub, 0, 0.72, -2.68, 0.1);
for (const s of [-1, 1])
  k.bar(V3(s * 0.36, -0.4, -2.9), V3(s * 0.3, 0.8, -2.66), V3(0, 0, -1), 0.07, 0.1, MT.ti);
k.build(cabin);
pilot(cabin, 0, 0.02, -3.12, 0x26282a, 0x1c1d1f);

/* Instrument panel: one group, so that it can shake as a whole */
export const panel = new THREE.Group();
panel.position.set(0, 0.08, -4.12);
panel.rotation.x = -0.34;
cabin.add(panel);
const pk = new Kit();
pk.box(1.36, 0.6, 0.06, MT.dark, 0, -0.02, -0.04);
pk.box(1.5, 0.05, 0.42, MT.rub, 0, 0.27, 0.06, 0.12);
for (const s of [-1, 1]) {
  pk.bar(V3(s * 0.62, -0.3, 0), V3(s * 0.62, 0.24, 0), V3(0, 0, 1), 0.05, 0.05, MT.ti);
  for (let i = 0; i < 5; i++)
    pk.rod(
      V3(s * 0.555, -0.2 + i * 0.09, 0),
      V3(s * 0.555, -0.2 + i * 0.09, 0.03),
      0.018,
      MT.steel,
      0.014,
      10,
    );
}
for (let i = 0; i < 12; i++)
  pk.box(0.05, 0.035, 0.02, i % 5 ? MT.rub : MT.brz, -0.44 + i * 0.08, -0.265, 0.01);
pk.build(panel);
const c = document.createElement('canvas');
c.width = 1280;
c.height = 512;
export const pg = c.getContext('2d'),
  panelT = new THREE.CanvasTexture(c);
panelT.colorSpace = THREE.SRGBColorSpace;
export const scr = new THREE.Mesh(
  new THREE.PlaneGeometry(1.05, 0.42),
  new THREE.MeshBasicMaterial({ map: panelT, color: 0xf0f0f0 }),
);
scr.position.set(0, 0.01, 0.002);
panel.add(scr);

/* Controls that follow the pilot's hands */
export const stick = new THREE.Group(),
  lever = new THREE.Group(),
  pedals = [-1, 1].map((s) => {
    const o = new THREE.Group();
    o.position.set(s * 0.2, -0.42, -4.02);
    const p = new Kit();
    p.box(0.16, 0.2, 0.03, MT.steel, 0, 0, 0, -0.5);
    p.rod(V3(0, -0.16, -0.1), V3(0, 0, -0.02), 0.02, MT.ti);
    p.build(o);
    cabin.add(o);
    return o;
  });
stick.position.set(0, -0.36, -3.72);
lever.position.set(-0.46, -0.3, -3.2);
cabin.add(stick, lever);
const sk = new Kit(),
  lk = new Kit();
sk.rod(V3(0, 0, 0), V3(0, 0.26, 0.03), 0.02, MT.steel);
sk.rod(V3(0, 0.24, 0.03), V3(0, 0.4, 0.0), 0.03, MT.rub, 0.036, 10);
sk.box(0.05, 0.03, 0.05, MT.brz, 0, 0.41, -0.01);
sk.add(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 14), MT.rub, 0, 0.02, 0);
sk.build(stick);
lk.rod(V3(0, 0, 0), V3(0, 0.05, -0.42), 0.022, MT.steel);
lk.rod(V3(0, 0.05, -0.36), V3(0, 0.06, -0.52), 0.035, MT.rub);
lk.build(lever);
void PI;
