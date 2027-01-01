/* Keyboard, mouse, touch and gamepad */
import { $, abs, clamp, exp, hypot, lerp, max, min } from '../core/util.js';
import { I, K, S, look, mouse, state, tch } from '../core/state.js';
import { say } from '../core/messages.js';
import { Q, kind, setKind } from '../aircraft/data.js';
import { popFlares } from '../effects/flares.js';
import { WP, callBandit, launch, nextTgt } from './weapons.js';
import { TIMES, clock, nextTime as jump, tod } from '../world/time.js';
import { hud } from '../core/post.js';
import { liftNear, orderNear } from '../world/dredge.js';
import { toggleStorm } from '../world/storm.js';
import { landMode } from './flight.js';
import { resetOrni, toggleGear, toggleHover, toggleWingLock } from './ornithopter.js';
import { toggleTuning } from './tuning-panel.js';
import { toggleStudy, toggleWatch } from './harrow-study.js';
import { act, nextEye } from './lift-study.js';
import { nextMap, setMap } from './maps.js';
import { go, pause } from './session.js';

export let zoom = 1;
export const nextView = () => {
    state.view = (state.view + 1) % 3;
    look.x = look.y = 0;
    say(
      ['Chase view', 'Cockpit view', Q.heli ? 'Orbit view: drag to turn, wheel to zoom' : 'Wing view'][
        state.view
      ],
    );
  },
  nextTime = () => {
    jump();
    say(TIMES[tod].n + ', ' + clock());
  };
addEventListener('keydown', (e) => {
  // Ctrl is the descent key of the Sirocco, so it may be held with other keys
  const fly = state.playing && Q.heli;
  if (e.metaKey || e.altKey || (e.ctrlKey && !fly)) return;
  if (fly && e.ctrlKey) e.preventDefault();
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
  if (e.code == 'KeyG') Q.heli ? toggleGear() : landMode();
  if (e.code == 'KeyM') nextMap();
  if (e.code == 'KeyX') popFlares();
  if (e.code == 'KeyK') launch();
  if (e.code == 'KeyL') nextTgt();
  if (e.code == 'KeyN') callBandit();
  if (e.code == 'KeyY' && !state.sea) orderNear();
  if (e.code == 'KeyO' && !state.sea) liftNear();
  if (e.code == 'KeyU') toggleTuning();
  if (e.code == 'KeyI') toggleStudy();
  if (e.code == 'KeyR') toggleWatch();
  if (e.code == 'Digit0') nextEye();
  if (/^Digit[1-4]$/.test(e.code)) act(+e.code[5] - 1);
  if (!Q.heli) return;
  if (e.code == 'KeyH') toggleHover();
  if (e.code == 'KeyF') toggleWingLock();
});
addEventListener('keyup', (e) => (K[e.code] = 0));
addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
});
hud.style.pointerEvents = 'auto';
hud.onpointerdown = (e) => {
  look.on = true;
  mouse.live = false;
  hud.setPointerCapture(e.pointerId);
};
const DEAD = 0.1;
hud.onpointermove = (e) => {
  if (e.pointerType == 'mouse' && !look.on) {
    // the pointer is a stick: its distance from the middle of the window. It takes hold when it passes the middle
    const r = min(innerWidth, innerHeight) * 0.42;
    mouse.x = clamp((e.clientX - innerWidth / 2) / r, -1, 1);
    mouse.y = clamp((e.clientY - innerHeight / 2) / r, -1, 1);
    if (hypot(mouse.x, mouse.y) < DEAD) mouse.live = true;
  }
  if (look.on) {
    look.x -= e.movementX * 0.005;
    look.y = clamp(look.y + e.movementY * 0.004, -1.1, 1.2);
    look.t = 0;
  }
};
document.addEventListener('pointerleave', () => (mouse.live = false));
hud.onpointerup = hud.onpointercancel = () => (look.on = false);
hud.addEventListener(
  'wheel',
  (e) => {
    zoom = clamp(zoom * exp(e.deltaY * 0.001), 0.35, 3);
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
    if (!Q.heli && S.landed && !S.mode && y < -0.2) S.mode = 1;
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
  if (Q.heli) return toggleWingLock();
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
  setKind(
    {
      sirocco: 'khamsin',
      khamsin: 'blackhawk',
      blackhawk: 'apache',
      apache: 'f35',
      f35: 'f22',
      f22: 'b2',
      b2: 'sirocco',
    }[kind],
  );
  say(Q.name);
  if (Q.heli && !S.landed) resetOrni();
};
$('map').onchange = (e) => setMap(e.target.value);
$('air').onchange = (e) => {
  setKind(e.target.value);
  if (Q.heli && !S.landed) resetOrni();
};
export function input(dt) {
  let p = (K.KeyS || 0) - (K.KeyW || 0),
    r = (K.KeyD || 0) - (K.KeyA || 0),
    y = (K.KeyE || 0) - (K.KeyQ || 0),
    b = K.ShiftLeft || K.ShiftRight || (!Q.heli && K.Space) || 0,
    t = (K.ArrowUp || 0) - (K.ArrowDown || 0),
    mx = 0,
    my = 0;
  if (Q.heli) t += (K.Space || 0) - (K.ControlLeft || K.ControlRight || K.KeyZ || 0);
  if (Q.heli && mouse.live && $('mouse').checked) {
    const l = hypot(mouse.x, mouse.y),
      f = l > DEAD ? ((l - DEAD) / (1 - DEAD)) ** 1.5 / l : 0;
    mx = clamp(mouse.x * f, -1, 1);
    my = clamp(mouse.y * f, -1, 1); // pull back: nose up
  }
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
      [13, () => Q.heli && toggleWingLock()],
      [4, popFlares],
      [1, launch],
      [12, nextTgt],
    ].forEach(([i, f]) => {
      const d = g.buttons[i].pressed;
      if (d && !padB[i]) f();
      padB[i] = d;
    });
  }
  // a joystick that is not a gamepad: stick, twist and throttle
  const js = !g && [...(navigator.getGamepads?.() || [])].find((x) => x && x.connected && x.axes.length > 1);
  if (js) {
    const [x, z] = [dz(js.axes[0]), dz(js.axes[1])];
    if (Q.heli) {
      mx += x;
      my += z;
      t -= dz(js.axes[3] ?? 0);
    } else {
      r += x;
      p += z;
    }
    y += dz(js.axes[2] ?? 0);
    WP.pad = js.buttons[0]?.pressed;
    b = b || +(js.buttons[1]?.pressed || 0);
  }
  if (g && Q.heli) my += dz(g.axes[3]);
  p += tch.y * abs(tch.y);
  r += tch.x * abs(tch.x);
  if ($('inv').checked) Q.heli ? (my = -my) : (p = -p);
  const k = 1 - exp(-dt * 7);
  I.pitch = lerp(I.pitch, clamp(p, -1, 1), k);
  I.roll = lerp(I.roll, clamp(r, -1, 1), k);
  I.yaw = lerp(I.yaw, clamp(y, -1, 1), k);
  I.boost = lerp(I.boost, b, k);
  I.mx = lerp(I.mx, clamp(mx, -1, 1), k);
  I.my = lerp(I.my, clamp(my, -1, 1), k);
  const fl = Q.noPs ? 'Air brake' : Q.jet ? 'Post-stall' : Q.rotor ? 'Engine idle' : 'Glide';
  if ($('fold').textContent != fl) $('fold').textContent = fl;
  I.fold = K.KeyF || touchFold || (g && g.buttons[13].pressed) ? 1 : 0;
  if (g) WP.pad = g.buttons[11].pressed;
  else if (!js) WP.pad = false;
  S.vc = Q.heli ? 0 : S.mode ? clamp(t + tch.t, -1, 1) : S.landed ? max(t, 0) : 0;
  S.col = Q.heli ? clamp(t + tch.t, -1, 1) : 0;
  if (!Q.heli && !S.mode && !S.landed) S.pow = clamp(S.pow + t * dt * 0.5);
}
