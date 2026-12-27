/* Tuning panel (key U): change the ornithopter's settings in flight, and see the forces */
import { $ } from '../core/util.js';
import { S, state } from '../core/state.js';
import { Q } from '../aircraft/data.js';
import { O, SLIDERS, TU } from '../aircraft/sirocco/tuning.js';

let box = null,
  out = null,
  own = null;
export function toggleTuning() {
  if (box && own !== Q) {
    // another ornithopter: other limits
    box.remove();
    box = null;
  }
  if (!box) {
    own = Q;
    const r = Q.tune.mass / 8600;
    box = document.createElement('div');
    box.id = 'tune';
    box.innerHTML =
      `<b>${Q.name} tuning</b>` +
      SLIDERS.map(([k, n, a, b]) => (k == 'mass' || k == 'cda' ? [k, n, a * r, b * r * 1.2] : [k, n, a, b]))
        .map(
          ([k, n, a, b]) =>
            `<label>${n}<output id="tv_${k}"></output><input type="range" id="ts_${k}" min="${a}" max="${b}" step="${(b - a) / 200}"></label>`,
        )
        .join('') +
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
      Object.assign(TU, Q.tune);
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
  if (own !== Q) return (box.hidden = true);
  box.style.display = state.playing ? '' : 'none';
  const p = (v) => v.toFixed(2).padStart(6);
  out.textContent =
    `lift    ${p(O.n)} weights\nbeat    ${p(O.f)} Hz\nstroke  ${p(O.A)} rad\nblade   ${p(O.inc * 57.3)}°\ntilt    ${p(O.kap * 57.3)}°\n` +
    `roll, pitch, yaw ${O.ang.map((v) => v.toFixed(2)).join(' ')}\nair speed ${p(S.ias)} m/s\n` +
    O.w.map((w) => (w.A * 100).toFixed(0)).join(' ') +
    ' % stroke of each wing';
}
