/* The Khamsin's body tools and paint: umber and bone armour over a dark skeleton */
import { MT, makeBody, metal } from '../sirocco/kit.js';
import { SEC } from './config.js';

export const { sec, at, shell, pair, bolts } = makeBody(SEC, 0.6);
export const MK = {
  ...MT,
  umber: metal(0x6b5a45, 0.62, 0.32), // main armour
  soot: metal(0x37322c, 0.6, 0.38), // lower and rear armour
  bone: metal(0xb0a386, 0.66, 0.22), // bands
  rust: metal(0x7c4c33, 0.7, 0.3), // repairs
};
