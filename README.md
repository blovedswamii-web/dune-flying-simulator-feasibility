# Saltwind

A desert flight simulator that runs in the browser. Fly a flapping-wing aircraft or an F-35B over the dunes of Tevaar, an original desert planet.

![The Sirocco flies through a gate of Meridane](docs/city.jpg)

| The desert and the city of Meridane | The Sirocco |
|---|---|
| ![Meridane behind its rock reef](docs/desert.jpg) | ![The Sirocco ornithopter](docs/sirocco.jpg) |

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

- **World:** a 16 km desert that repeats without an edge, with dunes, mesas, canyons, salt pans, glass groves and four wind-tower towns.
- **Meridane:** a walled city that you can fly through and land in.
- **Dredges:** two giant mining machines that move across the sand.
- **Weather:** moving sandstorms with lightning, dust devils and wind-blown sand.
- **Aircraft:** the Sirocco, an ornithopter with sail wings, and an F-35B with a lift fan and a turning nozzle.
- **Weapons:** a cannon and guided missiles, with practice targets.
- **Goal:** find eight weather masts, or fly freely.

## Controls

| Key | Action |
|---|---|
| W / S | Nose down / up |
| A / D | Bank left / right |
| Q / E | Yaw left / right |
| ↑ / ↓ | Power up / down |
| Space | Hold for full power (F-35B: afterburner) |
| G | Landing mode on / off |
| F | Sirocco: hold to fold the wings and dive |
| C | Change aircraft |
| J | Hold to fire the cannon |
| K | Fire a missile at the locked target |
| L | Next target |
| X | Drop flares |
| B | Call or clear a sandstorm |
| V / T / P | View / time of day / pause |
| Mouse | Drag to look, wheel to zoom |

**To land:** push G and wait for the hover. Move with W, A, S and D, then hold ↓. Hold ↑ to lift off, and push G again to fly away. Land at the station or in Meridane to rearm.

The flight assist climbs over high ground, but it does not avoid buildings.

## Files

| Path | Contents |
|---|---|
| `index.html` | Page, menu and buttons |
| `src/main.js` | Start-up and main loop |
| `src/core/` | Shared state, renderer, final image, sound |
| `src/world/` | Terrain, sky, Meridane, dredges, storms, time of day |
| `src/aircraft/` | The Sirocco, the F-35B and their flight data |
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

Saltwind is an independent project. Its world, city, machines and the Sirocco are original designs. The F-35B is an approximate likeness, with no link to its manufacturer. Built with [three.js](https://threejs.org).
