# Saltwind

A flight simulator that runs in the browser. Fly flapping-wing aircraft, a UH-60M Black Hawk, an AH-64E Apache, an F-35B, an F-22A or a B-2A Spirit over two original planets: Tevaar, a desert, and Orrin, an ocean with one enormous wave.

![Meridane, the capital of Tevaar](docs/city.jpg)

| The desert and the city of Meridane | The Sirocco |
|---|---|
| ![The citadel of Meridane](docs/desert.jpg) | ![The Sirocco ornithopter](docs/sirocco.jpg) |

![A fulgur dredge at work](docs/dredge.jpg)

![The Khamsin in the hover, low over the sand](docs/khamsin.jpg)

![A Drover lowers four clamps onto a dredge](docs/drover.jpg)

| A harrow breaks out beside a dredge | Its ridge moves through the sand |
|---|---|
| ![A harrow breaks out and the ground opens under a dredge](docs/harrow.jpg) | ![A moving ridge of sand at sunrise, seen from 500 m](docs/wake.jpg) |

![The Morrow rig above the waves of Orrin](docs/rig.jpg)

| Vael, the floating stone of Orrin | The F-22A with its afterburner |
|---|---|
| ![Vael above the sea](docs/vael.jpg) | ![The F-22A with its afterburner lit](docs/f22.jpg) |

| The UH-60M Black Hawk | The AH-64E Apache |
| --- | --- |
| ![The UH-60M Black Hawk in the hover](docs/blackhawk.jpg) | ![The AH-64E Apache in the hover](docs/apache.jpg) |

![The B-2A Spirit over the desert](docs/b2.jpg)

| The F-22A on the shallow sea of Orrin | A hard turn over the dunes |
|---|---|
| ![The F-22A standing in shallow water](docs/water.jpg) | ![The F-22A in a hard turn](docs/turn.jpg) |

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer and a browser with WebGL 2.

```bash
npm install
```

```bash
npm run dev
```

Open the address that the command shows, normally <http://localhost:5173>. The page reloads when you change a file.

To make a finished version in `dist/`:

```bash
npm run build
```

To try that version, run `npm run preview`. You can put `dist/` on any web host.

If the game is slow, set **Quality** to **Balanced** in the menu. The game also lowers its resolution when the frame rate drops.

## What is in it

- **Tevaar:** a 32 km desert that repeats without an edge. A mountain range, about 1,600 m at its highest, stands against the wind and curves around a bedrock basin. Outside the basin come gravel plains, small dunes, then sand seas, megadunes, mesas and canyons.
- **Meridane:** the capital, inside the basin. It has a citadel 1,200 m long, state halls around a plaza, dense housing, a military base, industry, sealed water stores, a wall that joins the cliffs, three gates and 17 landing pads. Its street shadows follow the sun.
- **Flight assist:** climbs over ground and roofs ahead, and turns away when a climb is not enough.
- **Dredges:** two mining machines, 120 m long, on eight crawlers. They dig fulgur (glass that lightning makes in the sand), wash it, fill their bins and leave a trench, tracks and waste ridges. A Drover carries a full dredge to new ground.
- **Drovers:** two original heavy-lift aircraft, about 175 m long, that fly on eight paddle drums. Four clamps on cables lock into four sockets on a dredge. They move dredges between fields, and save them from harrows when there is time.
- **Larks and crews:** unmanned gliders patrol around each dredge and report moving sand. If a lift fails, the crew leaves in a tracked sled.
- **Harrows:** original burrowing animals, 170 m to 1,050 m long, that swim below the deep sand. Each has a wide flat body, a plough-shaped head and a comb of tines. They hear tremors, not aircraft in the air. A harrow raises a real, moving ridge in the ground and leaves a wake. It eats fulgur: the beat of its fins makes the sand liquid below a dredge, and it rakes the glass out of the sand beside the wreck.
- **Day and night:** the sun moves all the time. One day takes 48 minutes; you can change this in the menu.
- **Desert:** crescent, long, cross and star dunes, gravel plains, dry channels, mesas, arches and basalt.
- **Weather:** moving sandstorms with lightning, dust devils and wind-blown sand.
- **Orrin:** one shallow, clear sea over sand banks, with a huge close moon, and Vael: a natural stone almost 2 km long that floats 1,000 m above the sea, with small stones around it and a runway in the valley across its top. Lines of steep waves, usually 15 to 60 m high and sometimes more than 90 m, cross the sea all the time. The great wave is more than 400 m high in most places. It moves at 75 m/s and passes each point about every 7 minutes. Banks beside Vael break the smaller waves, so that water is calm. Vael is high enough to be safe from it.
- **The Morrow rig:** an oil rig 6.8 km west of Vael. Its deck is 620 m long and 420 m wide, 722 m above the sea bed, so that the great wave passes below it. The drill tower ends at more than 1,060 m. You can land the ornithopters and the F-35B anywhere on the main deck that is clear, or on the helicopter deck above the living quarters, and fly between the legs. The cranes turn, the flare burns, and the windows light up at night.
- **Aircraft:** the Sirocco, a heavy assault ornithopter with a hornet-like armoured body, six independent beating wings and four jointed legs; the Khamsin, a much heavier ornithopter with a cabin for 12 passengers; an F-35B with a lift fan and a turning nozzle; and an F-22A with flat vectoring nozzles, which needs a runway or open water.
- **Weapons:** a cannon and guided missiles, with practice targets.
- **Goal:** find eight weather masts, or fly freely.

## Controls

**Sirocco and Khamsin**

| Key | Action |
|---|---|
| W / S, A / D | Forward / backward, left / right |
| Space / Ctrl | Up / down (also ↑ / ↓, or Z for down). On the ground: start / shut down |
| Mouse | Pitch and roll. Move the pointer through the middle of the window to take the stick |
| Q / E | Turn left / right |
| Shift | Hold for high power |
| H | Hover assistance on / off |
| F | Glide with locked wings |
| G | Landing gear |
| U | Tuning panel: settings and live forces |

**UH-60M Black Hawk and AH-64E Apache**

They use the same keys as the ornithopters: W and S for speed, A and D to turn, Q and E for the pedals, Space and Ctrl for height, H for hover hold. Three things are different:

- **F puts the engines to idle.** The air now turns the rotor while you sink (autorotation). Keep about 110 km/h. The flare near the ground is automatic with flight assist.
- **The gun follows the target.** The Apache has 1,200 rounds and 16 guided missiles. The Black Hawk has one gun on each side and no missiles; the gunner on the side of the target fires. It has 11 seats for a crew rescue.
- **The wheels do not retract.**

The model has blades with weight and lag, air that flows down through the disc, blade stall, ground effect, two engines with a power limit, a tail rotor and a moving tailplane.

| Measured | Black Hawk | Apache |
| --- | --- | --- |
| Level speed after the speed test | 298 km/h | 303 km/h |
| Time to 200 km/h | 18 s | 19 s |
| Power in the hover | about 1,500 kW | about 1,600 kW |

**B-2A Spirit**

It needs the runway, like the F-22A, and it has the same keys. It is heavy and pulls 2 g at most. It has no afterburner and no gun. It carries 16 guided glide bombs: a circle shows where the next bomb falls, and the circle turns orange when the bomb can reach a target. Push the missile key to release one. F opens the air brakes. Take-off needs about 1,100 m and 255 km/h.

**F-35B and F-22A**

| Key | Action |
|---|---|
| W / S, A / D | Nose down / up, bank left / right |
| Q / E, ↑ / ↓ | Yaw, power |
| Space or Shift | Afterburner |
| G | Landing mode on / off |
| F + S | Hold for post-stall flight |

**All aircraft**

| Key | Action |
|---|---|
| V / T / P | View / next time of day / pause |
| C / M | Change aircraft / world |
| J / K / L | Cannon / missile / next target |
| X / N / B | Flares / chase drone / sandstorm (Tevaar only) |
| Y / O | Near a dredge: stop or start it / call a Drover |
| R / I | Watch a harrow / study panel (Tevaar) |
| 0 | Lift cameras: lift view, docking camera, ground view, off |
| 1 to 4 | The actions in the box on the left, for example boarding |
| Mouse | Drag to look, wheel to zoom |

A gamepad or a joystick also works in principle, but neither is tested.

**To land the F-35B:** push G and wait for the hover. Move with W, A, S and D, then hold ↓. Hold ↑ to lift off, and push G again to fly away. Land any aircraft at the station or in Meridane to rearm.

**To land the F-22A:** it cannot hover. Fly toward the end of the runway, push G, and follow the squares. The throttle and the final flare are automatic. Hold ↑ for a take-off run.

**To land on water (Orrin):** fly below the runway of Vael and push G. A square shows the calm water beside the stone. The F-22A descends and flares by itself. The other three aircraft hover first and then descend. In other places, a wave comes at least every minute or so: the display counts the seconds. Leave before the great wave arrives.

**How the Sirocco flies:** a rigid body with mass and inertia, moved only by forces and torques. Six wings carry it. To roll, one side beats harder. To turn, the stroke tilts forward on one side. To pitch, the front and rear wings share the load differently. The animation reads the same six commands. The wing forces are averages over a beat. It leans to move, so it needs time and room to stop: about 13 s from 250 km/h.

**How the Khamsin differs:** it uses the same physics with its own mass, inertia, wings and limits. It weighs 15.5 t with fuel and weapons, and 17 t with 12 passengers. It answers slowly and needs room.

| Measured | Khamsin | Sirocco |
|---|---|---|
| Fastest, high power | 322 km/h | 516 km/h |
| Fastest, normal power | 220 km/h | 336 km/h |
| Time to 200 km/h | 17 s | 5 s |
| Climb / descent | 14 / 17 m/s | 12 / 11 m/s |
| Fastest slide in the hover | 56 km/h | 144 km/h |
| Wingspan | 36 m | |

- **Start:** hold Space on the ground. Power, hydraulics, wings, then the beat: 7 s, or about 10 s in the Khamsin.
- **Land:** push H, descend with Ctrl. The gear comes down by itself. Hold Ctrl on the ground to shut down. The wings fold.
- **Dive:** push the nose down with the mouse. The wings sweep back. It needs height to recover.
- **Flight assist off:** simulation mode. The same physics, but you hold the power yourself, and the aircraft levels itself only weakly.

**Post-stall moves (jets, below about 800 km/h):**

| Move | Keys |
|---|---|
| Cobra | Hold F + S until the nose is vertical, then W |
| Pedal turn | F + S to raise the nose, release S, then hold F + E or Q |
| J-turn | The same, but release all keys when the nose points back |
| Tail slide | Fly straight up with low power, then hold F |
| Tight loop | Hold F + S + Space |

Release the keys and the jet lowers its nose and builds speed at full power. To practise, push N: a drone follows you. Do a cobra, let it fly past, then lock on.

**How the jets fly:** they hold the bank angle when you release the keys. W and S command g. Below about 500 km/h, hold S for a high angle of attack: up to about 60° in the F-22A and 50° in the F-35B. Air density, thrust and wave drag change with height and Mach number.

The flight assist climbs over high ground and the great wave, but it does not avoid buildings.

## The harrow encounter

In the menu, set **Start** to **Harrow encounter**. Or push I during a flight, then select **Start encounter**. You can start it again at any time, without a page reload.

One dredge works and one adult harrow waits 2 km away. The harrow hears the dredge, follows it, breaks out beside it and dives again. This takes about two and a half minutes. Push R to watch. A lark can see the harrow and call a Drover by itself. You can also call one early (O near the dredge).

The study panel can add harrows, force each kind of behaviour, show the path, tremors and habitat, and change speed, depth, ground movement, dust and size. The fixed values are in `src/world/harrow/config.js`.

### The moving ground

The ridge is real ground, not a picture. The drawn sand and the collisions read the same height.

- **Ridge:** a blunt bow, a long back and two shoulders move with the harrow. When it goes deep, the ridge sinks. The old wake stays where it was made.
- **Wake:** a trench with low side walls. Steep sand slides down to 32 degrees. The wind slowly fills the trench.
- **Flying sand:** clumps, grains and dust come only from ground that moves. The limits are 900, 3,000 and 300.
- **Openings:** when a harrow breaks out, the ground opens into a real hole with an inner wall. Nothing can stand on the hole. Later it closes to a shallow bowl.
- **Mouth:** a low oval, wider on one side, with moving rim plates, folded skin, rows of rakes and a dark throat.
- **Dredge:** it leans to the corners that lose their ground.

### Test scene 417

Push I, then select **Test scene 417**. You are 500 m up, a shallow harrow crosses about 1 km ahead, and a dredge works about 2 km from it. The scene uses a fixed random seed.

The panel can also freeze the animals and the ground, go one step, fix the depth of sand above the back, turn the wind round, change the time of day, and show the ground as grey sand, height or support.

| Setting | Value | Where |
|---|---|---|
| Cruise and top speed, adult | 15 and 25 m/s | `KINDS` |
| Speed gain | 1.5 m/s² | `MOVE.acc` |
| Highest ridge, adult | 13.5 m | `SAND.lift` |
| Full ridge / no ridge | 5 m / 65 m of sand above the back | `SAND.near`, `SAND.deep` |
| Time until a wake is half as deep | 75 s | `SAND.half` |
| Starts to follow / gives up | 0.22 / 0.12 | `SENSE.on`, `SENSE.off` |
| Reach of a working dredge | 1,600 m | `SENSE.range` |

A harrow cannot enter rock, the city or the landing pads. If you park on deep sand, you get a warning long before it arrives. Take off to escape.

## The lift tests

In the menu, set **Start** to a lift test, or push I and use the study panel. You can start them again without a page reload.

| Test | Start condition |
|---|---|
| A, normal lift | A Drover moves a dredge to new ground |
| B, rescue in time | A harrow hears the dredge. A Drover is near |
| C, clamp fault | As B, but one winch jams |

The tests set only the start and, in C, the fault. The simulation decides the result, and what you do can change it.

In normal play, a lark reports a harrow with its distance, direction and arrival time. The dredge stops its drums, raises its intake and opens its sockets. The Drover compares the time it needs with the time that is left. It breaks off if the time, the wind or the ground is not safe. A clamp that fails gets up to three attempts.

**To rescue a crew:** land the Sirocco (8 seats) or the Khamsin (12 seats) near the sled, open the boarding step (1), take the crew aboard, close the step, and fly to a pad or to the yard. The jets have no seats. If nobody comes, the sled drives to hard rock.

**Patrol:** two Khamsins guard the dredges on their own. They fly rounds, follow moving sand, report a harrow, call a Drover closer, and fly beside a loaded Drover. If you are far away, or do not land within a minute, one of them lands, takes the crew aboard and flies it to the yard. In a strong storm they land.

The settings are in `src/world/lift/config.js`.

## Files

| Path | Contents |
|---|---|
| `index.html` | Page, menu and buttons |
| `src/main.js` | Start-up and main loop |
| `src/core/` | Shared state, renderer, final image, sound |
| `src/world/` | Terrain, sky, Meridane, dredges, storms, runways, the sea and its waves |
| `src/world/rig/` | The Morrow rig: plan and collisions, shapes, steel material, cranes and flare |
| `src/world/city/` | Meridane: street plan, architecture, stone material |
| `src/world/dredge/` | The dredge: shapes, behaviour, marks on the ground |
| `src/world/lift/` | The Drovers: shapes, flight, clamps, hanging load, decisions; larks, crews, sleds, and the patrol |
| `src/world/harrow/` | The harrows: behaviour, hearing, habitat, body, moving ground |
| `src/aircraft/` | The F-35B, the F-22A and the flight data |
| `src/aircraft/sirocco/` | The Sirocco: hull, cabin, wings with their drive, landing gear, tuning values |
| `src/aircraft/khamsin/` | The Khamsin: all sizes and settings (`config.js`), hull, visor, cockpit, instruments, wings, landing gear |
| `src/aircraft/blackhawk.js`, `apache.js`, `b2.js` | The two helicopters and the B-2A. `skin.js` makes smooth hulls and paints them from drawings in metres |
| `src/aircraft/heli/` | Helicopter settings (`config.js`), rotors, cockpit screens, movement |
| `src/game/` | Flight models (`flight.js` for the jets, `ornithopter.js` for the Sirocco and the Khamsin, `helicopter.js` for the helicopters), weapons, input, cameras and instruments |
| `src/effects/` | Dust, sand and flares |
| `tests/` | Automatic flight checks and pictures |
| `archive/` | Earlier single-file versions and the scripts that made them |

Two rules keep the code working:

- `src/main.js` loads the files in a fixed order. Each file uses only files above it in that list.
- Values that more than one file changes are in `state`, in `src/core/state.js`.

`npm run format` formats the code.

## Checks

The checks fly the built game in a simulated browser. They need [Playwright](https://playwright.dev) with Chromium, which `npm install` does not add:

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
npm run check
```

Pictures go to `tests/out/`. To run one check, use for example `node tests/c1.cjs` after a build.

## Status

Flight, landing, storm, weapon, harrow and lift checks pass in a simulated browser. The sound of both ornithopters is measured for loudness and pulse, but nobody has judged it by ear. The patrol uses a simpler flight model than the player's Khamsin, and it casts no shadow on the sand. Frame rate on real hardware, touch, gamepad and joystick are not tested yet.

## Credits

Saltwind is an independent project. Its worlds, city, machines, the Drovers, the harrows, the floating stone Vael, the Sirocco and the Khamsin are original designs. The F-35B, F-22A, UH-60M, AH-64E and B-2A are approximate likenesses, with no link to their manufacturers. Built with [three.js](https://threejs.org).
