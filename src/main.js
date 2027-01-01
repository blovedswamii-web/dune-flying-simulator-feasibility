/* Start-up and main loop */
// Load order matters: each file only uses files above it, and the random numbers must come in the same order.
import './core/util.js';
import './core/state.js';
import './core/messages.js';
import './world/terrain.js';
import './core/renderer.js';
import './world/waves.js';
import './core/meshes.js';
import './world/runway.js';
import './world/city/layout.js';
import './world/city/kit.js';
import './world/city/parts.js';
import './world/city.js';
import './world/build.js';
import './world/landing.js';
import './world/ground.js';
import './world/sky.js';
import './aircraft/parts.js';
import './aircraft/sirocco.js';
import './effects/plume.js';
import './aircraft/khamsin.js';
import './aircraft/f35.js';
import './aircraft/f22.js';
import './aircraft/blackhawk.js';
import './aircraft/apache.js';
import './aircraft/b2.js';
import './aircraft/data.js';
import './effects/dust.js';
import './effects/flares.js';
import './core/sound.js';
import './game/weapons.js';
import './effects/sand.js';
import './world/sea.js';
import './world/carrier.js';
import './world/dredge.js';
import './world/harrow/manager.js';
import './world/lift/draw.js';
import './world/objects.js';
import './world/time.js';
import './core/post.js';
import './world/storm.js';
import './game/flight.js';
import './game/session.js';
import './game/maps.js';
import './game/input.js';
import './game/view.js';
import { $, PI, clamp, max, min } from './core/util.js';
import { I, K, S, ST, look, state } from './core/state.js';
import { say } from './core/messages.js';
import {
  wrap,
  H,
  ROCK,
  oreAt,
  windAt,
  fields,
  arches,
  city,
  gAt,
  groves,
  hAt,
  masts,
  solids,
  station,
} from './world/terrain.js';
import { R, U, cam, scene } from './core/renderer.js';
import { buildWorld } from './world/build.js';
import { stormEdge } from './world/landing.js';
import { BIG, bigA, bigU, nextRoller, rollH, seaAt, seaPhase } from './world/waves.js';
import { STRIP, buildRunways, findRunway, strip } from './world/runway.js';
import { buildRig, flameAt, rigSize, rigTick } from './world/rig/rig.js';
import { RIG, hitRig, rigDeck } from './world/rig/plan.js';
import { buildSea, sprayTick } from './world/sea.js';
import { inStone, buildCarrier, carrierTick, hitCarrier } from './world/carrier.js';
import { vortexTick } from './effects/vortex.js';
import { setMap, worlds } from './game/maps.js';
import { buildTerrain, rings } from './world/ground.js';
import { craft } from './aircraft/parts.js';
import { blades, wingState } from './aircraft/sirocco/wings.js';
import { O, TU } from './aircraft/sirocco/tuning.js';
import { wings5 } from './aircraft/khamsin.js';
import { DIM, KHAMSIN, WING } from './aircraft/khamsin/config.js';
import { jet, noz } from './aircraft/f35.js';
import { KIND, Q, kind, setKind } from './aircraft/data.js';
import { flareTick, popFlares } from './effects/flares.js';
import { mix, tap } from './core/sound.js';
import { callBandit, WP, blasts, launch, missiles, targets, weaponTick } from './game/weapons.js';
import { crests, devils, sandTick } from './effects/sand.js';
import { dredgeTick, dredges, high } from './world/dredge.js';
import { markAt } from './world/dredge/marks.js';
import { callLift, history, order, stepDredge } from './world/dredge/sim.js';
import { dredgeSound } from './core/sound-dredge.js';
import { harrowSound } from './core/sound-harrow.js';
import { liftSound } from './core/sound-lift.js';
import {
  buildFleet,
  drovers,
  loadFleet,
  manage,
  reset,
  saveFleet,
  send,
  stepFleet,
  storminess,
  yards,
} from './world/lift/fleet.js';
import { buildLift, drawLift, liftInfo, misfit, nearF, nearFD } from './world/lift/draw.js';
import { buildLarks, larks, stepLarks } from './world/lift/larks.js';
import { buildPatrol, drawPatrol, patrol, root as patrolRoot, stepPatrol } from './world/lift/patrol.js';
import { cabin, door, evacuate, markZone, sleds, stepCrew, watchCrews, zone } from './world/lift/crew.js';
import { LC } from './world/lift/config.js';
import { needed, threat } from './world/lift/threat.js';
import { log, radioTick } from './world/lift/radio.js';
import { act, actions, eye, scenario } from './game/lift-study.js';
import { CFG } from './world/harrow/config.js';
import {
  addHarrow,
  buildHerd,
  encounter,
  focus,
  force,
  herd,
  herdStep,
  herdTick,
  clock,
  loadHerd,
  saveHerd,
} from './world/harrow/manager.js';
import {
  churnAt,
  events,
  liftAt,
  pits,
  shiftAt,
  surfaceAt,
  trails,
  volume,
  win,
} from './world/harrow/shift.js';
import { holes } from './world/harrow/opening.js';
import { clearAt } from './world/harrow/habitat.js';
import { sources } from './world/harrow/tremor.js';
import { along, layPath, moveHarrow, rise } from './world/harrow/sim.js';
import { info as bodyInfo, touch } from './world/harrow/body.js';
import { load as grains, pools } from './effects/harrow-sand.js';
import { proof, startEncounter, watch } from './game/harrow-study.js';
import { cityHit, cityTick } from './world/city.js';
import { boxes, chunks } from './world/city/kit.js';
import { pads } from './world/city/layout.js';
import { buildObjects } from './world/objects.js';
import { dayTick, hour, setHour, setTime } from './world/time.js';
import { Hh, W, renderFrame, resize } from './core/post.js';
import { callStorm, stormTick, toggleStorm } from './world/storm.js';
import { landMode, parkCold, spawn, step } from './game/flight.js';
import { resetOrni, toggleGear, toggleHover, toggleWingLock } from './game/ornithopter.js';
import { RO } from './aircraft/heli/config.js';
import { go, pause } from './game/session.js';
import { input, nextTime, nextView } from './game/input.js';
import { camera, drawHud, pose } from './game/view.js';

$('go').onclick = go;
$('bmenu').onclick = pause;
$('bcam').onclick = nextView;
$('btime').onclick = nextTime;
$('bstorm').onclick = toggleStorm;
$('bchase').onclick = callBandit;
$('bland').onclick = landMode;
let last = 0,
  acc = 0,
  ft = 16,
  fc = 0,
  fT = 0,
  bad = 0,
  good = 0;
function advance(dt) {
  U.uTime.value += dt;
  if (state.sea) seaPhase();
  herdStep(dt);
  if (state.playing) {
    input(dt);
    if (S.dead) {
      S.dead -= dt;
      if (S.dead <= 0) {
        S.dead = 0;
        spawn();
        $('fade').style.opacity = 0;
      }
    } else {
      acc += dt;
      while (acc > 1 / 120) {
        step(1 / 120, I);
        acc -= 1 / 120;
        if (S.dead) break;
      }
    }
  } else {
    // behind the menu it hovers and beats slowly
    if (Q.heli) O.phase += dt * 2 * PI * 3.2;
    S.hov = 0.75;
    S.ias = 60;
    S.eff = S.pow;
    I.fold = 0;
    S.tuck = S.jt = 0;
  }
  pose(dt);
  camera(dt);
  dayTick(dt);
  stormTick(dt);
  flareTick(dt);
  weaponTick(dt);
  if (state.sea) {
    sprayTick(dt);
    carrierTick();
    rigTick();
  } else {
    if (state.playing && dt) {
      manage(dt);
      stepFleet(dt);
      stepLarks(dt);
      stepPatrol(dt);
      watchCrews();
      stepCrew(dt);
      radioTick(dt);
    }
    dredgeTick(dt);
    drawLift(state.playing ? dt : 0);
    drawPatrol(state.playing ? dt : 0);
    high.F = nearF;
    high.D = nearFD;
    herdTick(dt);
    cityTick(dt);
  }
  sandTick(dt);
  vortexTick(dt);
  mix();
  dredgeSound(dt);
  harrowSound(dt);
  liftSound(dt);
}
function frame(t) {
  requestAnimationFrame(frame);
  const raw = t - last;
  last = t;
  const dt = clamp(raw / 1000, 0.001, 0.05);
  advance(dt);
  renderFrame();
  drawHud(dt);
  if (raw < 250) {
    fc++;
    fT += raw;
    if (fT > 1000) {
      ft = fT / fc;
      fc = fT = 0;
      $('fps').textContent = Math.round(1000 / ft) + ' fps, ' + W + ' × ' + Hh;
      if (ft > 18.6) {
        good = 0;
        if (++bad > 1 && state.scale > 0.5) {
          bad = 0;
          state.ceil = state.scale * 0.97;
          state.scale = max(0.5, state.scale * 0.88);
          resize();
        }
      } else {
        bad = 0;
        if (++good > 8 && state.scale < state.ceil - 0.03) {
          good = 0;
          state.scale = min(state.ceil, state.scale * 1.06);
          resize();
        }
      }
    }
  }
}
async function boot(d) {
  if (!R.capabilities.isWebGL2 || !R.extensions.has('EXT_color_buffer_float'))
    throw Error('this browser has no WebGL 2 float support');
  await buildWorld();
  await document.fonts?.ready;
  let had = scene.children.length;
  buildTerrain();
  buildObjects();
  findRunway(dredges);
  buildRunways();
  buildHerd();
  buildFleet();
  buildLarks();
  buildLift();
  buildPatrol();
  worlds.desert = scene.children.slice(had);
  const vael = STRIP.sea;
  worlds.sea = [
    ...buildCarrier(),
    ...buildRig({ x: wrap(vael.x - 6800), z: wrap(vael.z + 900) }),
    ...buildSea(),
  ];
  worlds.sea.forEach((o) => (o.visible = false));
  spawn();
  const s = d?.s;
  let t = 8.7;
  if (s && s.p) {
    S.p.fromArray(s.p);
    S.v.fromArray(s.v);
    S.q.fromArray(s.q);
    S.pow = s.pow;
    t = s.t ?? 16.56;
    setKind(KIND[s.k] ? s.k : kind);
    s.f.forEach((f, i) => masts[i] && (masts[i].found = f));
    if (s.st) Object.assign(ST, s.st);
    loadHerd(s.hw);
    loadFleet(s.lf);
    buildLarks();
    S.p.y = max(S.p.y, gAt(S.p.x, S.p.z) + (S.landed ? 0 : 60));
  }
  if (!s) setKind(kind);
  resize();
  setHour(t);
  if (s?.map == 'sea') {
    setMap('sea');
    S.p.fromArray(s.p);
    S.v.fromArray(s.v);
    S.p.y = max(S.p.y, 500);
    S.landed = false;
  }
  cam.position.copy(S.p);
  S.agl = 100;
  state.ready = true;
  $('go').disabled = false;
  $('go').textContent = s ? 'Continue flight' : 'Take the controls';
  window.SW = {
    city,
    dredges,
    harrow: {
      herd,
      CFG,
      addHarrow,
      encounter,
      startEncounter,
      proof,
      force,
      pits,
      shiftAt,
      liftAt,
      surfaceAt,
      events,
      trails,
      volume,
      clock,
      holes,
      churnAt,
      win,
      clearAt,
      sources,
      along,
      layPath,
      moveHarrow,
      rise,
      touch,
      grains,
      pools,
      bodyInfo,
      watch,
      saveHerd,
      loadHerd,
      get focus() {
        return focus;
      },
    },
    lift: {
      drovers,
      yards,
      larks,
      sleds,
      cabin,
      zone,
      door,
      LC,
      send,
      reset,
      threat,
      needed,
      evacuate,
      markZone,
      scenario,
      actions,
      act,
      eye,
      log,
      misfit,
      liftInfo,
      saveFleet,
      loadFleet,
      storminess,
    },
    boxes,
    pads,
    chunks,
    cityHit,
    popFlares,
    groves,
    devils,
    crests,
    solids,
    WP,
    targets,
    missiles,
    launch,
    blasts,
    look2: null,
    jet,
    noz,
    landMode,
    say,
    get Q() {
      return Q;
    },
    setKind,
    setMap,
    strip,
    BIG,
    bigU,
    bigA,
    seaAt,
    hitCarrier,
    hitRig,
    flame: flameAt,
    rigSize,
    rigDeck,
    RIG,
    rollH,
    nextRoller,
    inStone,
    craft,
    blades,
    wingState,
    patrol,
    patrolRoot,
    drawPatrol,
    info: () => ({ ...R.info.memory, heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6) }),
    khamsin: { wings: wings5, DIM, WING, KHAMSIN },
    callBandit,
    toggleGlide: toggleWingLock,
    toggleHover,
    tap,
    toggleGear,
    resetOrni,
    RO,
    parkCold,
    O,
    TU,
    ST,
    callStorm,
    toggleStorm,
    stormEdge,
    S,
    I,
    K,
    masts,
    arches,
    station,
    advance,
    renderFrame,
    drawHud,
    setTime,
    setHour,
    get hour() {
      return hour;
    },
    heights: () => [H, ROCK],
    work: { callLift, history, order, stepDredge, markAt },
    oreAt,
    windAt,
    fields,
    spawn,
    hAt,
    go,
    U,
    cam,
    view: (v) => (state.view = v),
    look,
    rings,
    R,
    scene,
  };
  if (!window.SWTEST)
    requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });
}
const start = (d) =>
  boot(d || {}).catch((e) => {
    console.error(e);
    $('go').textContent = 'Could not start: ' + e.message;
  });
window.claude?.hot?.snapshot?.(() =>
  state.ready
    ? {
        s: {
          p: S.p.toArray(),
          v: S.v.toArray(),
          q: S.q.toArray(),
          pow: S.pow,
          k: kind,
          map: state.sea ? 'sea' : 'desert',
          t: hour,
          f: masts.map((m) => m.found),
          hw: saveHerd(),
          lf: saveFleet(),
          st: { x: ST.x, z: ST.z, r: ST.r, i: ST.i, on: ST.on, left: ST.left },
        },
      }
    : {},
);
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);
