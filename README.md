# Saltwind

A desert flight simulator that runs in the browser. Fly a flapping-wing aircraft or an F-35B over the dunes of Tevaar, an original desert planet.

![The Sirocco flies through a gate of Meridane](docs/city.jpg)

| The desert and the city of Meridane | The Sirocco |
|---|---|
| ![Meridane behind its rock reef](docs/desert.jpg) | ![The Sirocco ornithopter](docs/sirocco.jpg) |

## Run it

There is no build step. Start a local server in this folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. You need a browser with WebGL 2 and an internet connection, because the 3D library (three.js) loads from a CDN.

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
| `index.html` | The game |
| `index.v1.html` to `index.v10.html` | Earlier versions |
| `*.py` | Scripts that made each change, and picture helpers |
| `*.cjs` | Automatic flight checks and screenshots (`test.cjs` is the shared harness) |

The checks need `npm ci` and [Playwright](https://playwright.dev). Set the `OUT` environment variable to an existing folder for the screenshots, for example:

```bash
OUT=/tmp node c1.cjs
```

## Status

Flight, landing, storm and weapon checks pass in a simulated browser. Frame rate on real hardware, sound, touch and gamepad controls are not tested yet.

## Credits

Saltwind is an independent project. Its world, city, machines and the Sirocco are original designs. The F-35B is an approximate likeness, with no link to its manufacturer. Built with [three.js](https://threejs.org).
