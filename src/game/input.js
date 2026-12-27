/* Keyboard, mouse, touch and gamepad */
import { $, abs, clamp, exp, lerp, max } from '../core/util.js';
import { I, K, S, look, state, tch } from '../core/state.js';
import { say } from '../core/messages.js';
import { Q, kind, setKind } from '../aircraft/data.js';
import { popFlares } from '../effects/flares.js';
import { WP, callBandit, launch, nextTgt } from './weapons.js';
import { TIMES, setTime, tod } from '../world/time.js';
import { hud } from '../core/post.js';
import { toggleStorm } from '../world/storm.js';
import { landMode, toggleGlide } from './flight.js';
import { nextMap, setMap } from './maps.js';
import { go, pause } from './session.js';

export let zoom = 1;
export const nextView = () => {
    state.view = (state.view + 1) % 3;
    say(['Chase view', 'Cockpit view', 'Wing view'][state.view]);
  },
  nextTime = () => {
    setTime(tod + 1);
    say(TIMES[tod].n);
  };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (state.playing && /^(Space|Arrow)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  K[e.code] = 1;
  if (!state.ready) return;
  if (e.code == 'Escape' || e.code == 'KeyP') state.playing ? pause() : e.code == 'KeyP' && go();
  if (!state.playing) return;
  if (e.code == 'KeyV') nextView();
  if (e.code == 'KeyT') nextTime();
  if (e.code == 'KeyB') toggleStorm();
  if (e.code == 'KeyC') swap();
  if (e.code == 'KeyG') landMode();
  if (e.code == 'KeyM') nextMap();
  if (e.code == 'KeyX') popFlares();
  if (e.code == 'KeyK') launch();
  if (e.code == 'KeyL') nextTgt();
  if (e.code == 'KeyN') callBandit();
  if (e.code == 'KeyH') toggleGlide();
});
addEventListener('keyup', (e) => (K[e.code] = 0));
addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
});
hud.style.pointerEvents = 'auto';
hud.onpointerdown = (e) => {
  look.on = true;
  hud.setPointerCapture(e.pointerId);
};
hud.onpointermove = (e) => {
  if (look.on) {
    look.x -= e.movementX * 0.005;
    look.y = clamp(look.y + e.movementY * 0.004, -1.1, 1.2);
    look.t = 0;
  }
};
hud.onpointerup = hud.onpointercancel = () => (look.on = false);
hud.addEventListener(
  'wheel',
  (e) => {
    zoom = clamp(zoom * exp(e.deltaY * 0.001), 0.5, 3);
    e.preventDefault();
  },
  { passive: false },
);
const drag = (el, f, end) => {
  const m = (e) => {
    const r = el.getBoundingClientRect();
    f(
      clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
      clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1),
      el.firstElementChild,
    );
  };
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    m(e);
  };
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) m(e);
  };
  el.onpointerup = el.onpointercancel = () => end?.(el.firstElementChild);
};
drag(
  $('stick'),
  (x, y, i) => {
    tch.x = x;
    tch.y = y;
    i.style.left = 50 + x * 40 + '%';
    i.style.top = 50 + y * 40 + '%';
  },
  (i) => {
    tch.x = tch.y = 0;
    i.style.left = i.style.top = '50%';
  },
);
drag(
  $('pow'),
  (x, y, i) => {
    if (S.mode || S.landed || Q.heli) tch.t = abs(y) < 0.15 ? 0 : -y;
    else S.pow = clamp(0.5 - y * 0.62);
    if (S.landed && !S.mode && y < -0.2) S.mode = 1;
    i.style.top = 50 + clamp(y, -0.8, 0.8) * 50 + '%';
  },
  (i) => {
    tch.t = 0;
    if (S.mode || Q.heli) i.style.top = '50%';
  },
);
let padB = [],
  touchFold = 0;
$('fold').onpointerdown = (e) => {
  touchFold = 1;
  $('fold').setPointerCapture(e.pointerId);
};
$('fold').onpointerup = $('fold').onpointercancel = () => (touchFold = 0);
$('tgun').onpointerdown = (e) => {
  WP.touch = 1;
  $('tgun').setPointerCapture(e.pointerId);
};
$('tgun').onpointerup = $('tgun').onpointercancel = () => (WP.touch = 0);
$('tmis').onclick = launch;
const swap = () => {
  setKind({ sirocco: 'f35', f35: 'f22', f22: 'sirocco' }[kind]);
  say(Q.name);
};
$('map').onchange = (e) => setMap(e.target.value);
$('air').onchange = (e) => setKind(e.target.value);
export function input(dt) {
  let p = (K.KeyS || 0) - (K.KeyW || 0),
    r = (K.KeyD || 0) - (K.KeyA || 0),
    y = (K.KeyE || 0) - (K.KeyQ || 0),
    b = K.Space || 0,
    t = (K.ArrowUp || 0) - (K.ArrowDown || 0);
  const g = [...(navigator.getGamepads?.() || [])].find((x) => x && x.connected && x.mapping == 'standard'),
    dz = (v) => (abs(v) < 0.12 ? 0 : v * abs(v));
  if (g) {
    p += dz(g.axes[1]);
    r += dz(g.axes[0]);
    y += dz(g.axes[2]);
    t += g.buttons[7].value - g.buttons[6].value;
    b = b || g.buttons[0].value;
    [
      [3, nextView],
      [2, nextTime],
      [5, landMode],
      [4, popFlares],
      [1, launch],
      [12, nextTgt],
    ].forEach(([i, f]) => {
      const d = g.buttons[i].pressed;
      if (d && !padB[i]) f();
      padB[i] = d;
    });
  }
  p += tch.y * abs(tch.y);
  r += tch.x * abs(tch.x);
  if ($('inv').checked) p = -p;
  const k = 1 - exp(-dt * 7);
  I.pitch = lerp(I.pitch, clamp(p, -1, 1), k);
  I.roll = lerp(I.roll, clamp(r, -1, 1), k);
  I.yaw = lerp(I.yaw, clamp(y, -1, 1), k);
  I.boost = lerp(I.boost, b, k);
  const fl = Q.jet ? 'Post-stall' : 'Fold wings';
  if ($('fold').textContent != fl) $('fold').textContent = fl;
  I.fold = K.KeyF || touchFold || (g && g.buttons[13].pressed) ? 1 : 0;
  WP.pad = g && g.buttons[11].pressed;
  S.vc = S.mode ? clamp(t + tch.t, -1, 1) : S.landed ? max(t, 0) : 0;
  S.col = Q.heli && !S.mode && !S.landed ? clamp(t + tch.t, -1, 1) : 0;
  if (Q.heli && !S.mode && !S.landed && $('assist').checked) S.pow = clamp(S.effC);
  else if (!S.mode && !S.landed) S.pow = clamp(S.pow + t * dt * 0.5);
}
