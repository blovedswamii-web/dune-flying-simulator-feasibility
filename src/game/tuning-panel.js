/* Tuning panel (key U): change the Sirocco's settings in flight, and see the forces */
import { $ } from '../core/util.js';
import { S, state } from '../core/state.js';
import { O, SLIDERS, TU } from '../aircraft/sirocco/tuning.js';

const base = { ...TU };
let box = null,
  out = null;
export function toggleTuning() {
  if (!box) {
    box = document.createElement('div');
    box.id = 'tune';
    box.innerHTML =
      '<b>Sirocco tuning</b>' +
      SLIDERS.map(
        ([k, n, a, b]) =>
          `<label>${n}<output id="tv_${k}"></output><input type="range" id="ts_${k}" min="${a}" max="${b}" step="${(b - a) / 200}"></label>`,
      ).join('') +
      '<pre></pre><button>Reset</button>';
    document.body.append(box);
    out = box.querySelector('pre');
    const show = () =>
      SLIDERS.forEach(([k]) => {
        $('ts_' + k).value = TU[k];
        $('tv_' + k).textContent = +TU[k].toFixed(2);
      });
    SLIDERS.forEach(([k]) => {
      $('ts_' + k).oninput = (e) => {
        TU[k] = +e.target.value;
        $('tv_' + k).textContent = +TU[k].toFixed(2);
      };
      $('ts_' + k).onchange = (e) => e.target.blur(); // the keys belong to the aircraft again
    });
    box.querySelector('button').onclick = (e) => {
      Object.assign(TU, base);
      show();
      e.target.blur();
    };
    show();
    return;
  }
  box.hidden = !box.hidden;
}
export function tuningTick() {
  if (!box || box.hidden) return;
  box.style.display = state.playing ? '' : 'none';
  const p = (v) => v.toFixed(2).padStart(6);
  out.textContent =
    `lift    ${p(O.n)} weights\nbeat    ${p(O.f)} Hz\nstroke  ${p(O.A)} rad\nblade   ${p(O.inc * 57.3)}°\ntilt    ${p(O.kap * 57.3)}°\n` +
    `roll, pitch, yaw ${O.ang.map((v) => v.toFixed(2)).join(' ')}\nair speed ${p(S.ias)} m/s\n` +
    O.w.map((w) => (w.A * 100).toFixed(0)).join(' ') +
    ' % stroke of each wing';
}
