# Saltwind

A flight simulator that runs in the browser. Fly a flapping-wing aircraft, an F-35B, an F-22A or a space-age fighter over two original planets: Tevaar, a desert, and Orrin, an ocean with one enormous wave.

![The Sirocco flies through a gate of Meridane](docs/city.jpg)

| The desert and the city of Meridane | The Sirocco |
|---|---|
| ![Meridane behind its rock reef](docs/desert.jpg) | ![The Sirocco ornithopter](docs/sirocco.jpg) |

| Vael, the floating carrier on Orrin | The F-22A with its afterburner |
|---|---|
| ![Vael above the sea](docs/vael.jpg) | ![The F-22A with its afterburner lit](docs/f22.jpg) |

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

- **Tevaar:** a 16 km desert that repeats without an edge, with dunes, mesas, canyons, salt pans, glass groves and four wind-tower towns.
- **Meridane:** a walled city that you can fly through and land in.
- **Dredges:** two giant mining machines that move across the sand.
- **Weather:** moving sandstorms with lightning, dust devils and wind-blown sand.
- **Orrin:** a sea with basalt reefs, a huge close moon, and Vael: a broken stone ring that floats 1,000 m above the sea, with a landing blade through its centre. The great wave is more than 400 m high in most places. It moves at 75 m/s and passes each point about every 3.6 minutes. Vael is high enough to be safe from it.
- **Aircraft:** the Sirocco, an ornithopter with sail wings; an F-35B with a lift fan and a turning nozzle; an F-22A with flat vectoring nozzles, which needs a runway; and the Halberd, an original fighter with forward-swept wings that hovers on lift plates.
- **Weapons:** a cannon and guided missiles, with practice targets.
- **Goal:** find eight weather masts, or fly freely.

## Controls

| Key | Action |
|---|---|
| W / S | Nose down / up |
| A / D | Bank left / right |
| Q / E | Yaw left / right |
| ↑ / ↓ | Power up / down |
| Space | Hold for full power (jets: afterburner) |
| G | Landing mode on / off |
| F | Sirocco: hold to fold the wings and dive |
| C | Change aircraft |
| M | Change world |
| J | Hold to fire the cannon |
| K | Fire a missile at the locked target |
| L | Next target |
| X | Drop flares |
| B | Call or clear a storm |
| V / T / P | View / time of day / pause |
| Mouse | Drag to look, wheel to zoom |

**To land:** push G and wait for the hover. Move with W, A, S and D, then hold ↓. Hold ↑ to lift off, and push G again to fly away. Land at the station or in Meridane to rearm.

**To land the F-22A:** it cannot hover. Fly toward the end of the runway, push G, and follow the squares. The throttle and the final flare are automatic. Hold ↑ for a take-off run.

The flight assist climbs over high ground and the great wave, but it does not avoid buildings.

## Files

| Path | Contents |
|---|---|
| `index.html` | Page, menu and buttons |
| `src/main.js` | Start-up and main loop |
| `src/core/` | Shared state, renderer, final image, sound |
| `src/world/` | Terrain, sky, Meridane, dredges, storms, runways, the sea and its waves |
| `src/aircraft/` | The Sirocco, the F-35B, the F-22A, the Halberd and their flight data |
| `src/game/` | Flight model, weapons, input, camera and display |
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

Flight, landing, storm and weapon checks pass in a simulated browser. Frame rate on real hardware, sound, touch and gamepad controls are not tested yet.

## Credits

Saltwind is an independent project. Its worlds, city, machines, the carrier Vael, the Sirocco and the Halberd are original designs. The F-35B and F-22A are approximate likenesses, with no link to their manufacturers. Built with [three.js](https://threejs.org).
