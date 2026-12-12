# Into The Unknown: A first-person 3D portfolio

A scroll-driven portfolio where the journey goes through mountain trail from golden-hour sunset into a aurora-lit night with falling shooting stars and ends on the lip of a cliff above a moonlit sea. The portfolio sections appear along the way.

Built with React, Vite, Three.js (React Three Fiber), GSAP ScrollTrigger and Motion.

---

## Quick start

Requires **Node.js 18+** and a browser with WebGL2 and hardware acceleration.

```bash
npm install
npm run dev       
```

Production build:

```bash
npm run build
npm run preview
```

`npm run dev` and `npm run build` first run `scripts/bake-world.mjs` (only if `public/world.grid` is missing or outdated). The baked terrain ships in the repo, so normally nothing is recomputed.

---

## How it works for the visitor

| Action | Result |
|---|---|
| **Scroll** | Walk the trail. Scrolling back retraces the route. The camera is speed-limited and damped, so fast scrolling stays smooth. |
| **Timeline (right side)** | Labelled dot per section. Click one to travel there. |
| **Move the mouse** | The grass bends away from the cursor. At the cliff, the sea ripples where you move. |
| **Click the ground (at night)** | Fireflies glide in from around the trail and orbit that spot, then drift back. |
| **Click a dandelion** | Its seeds (white) or petals (yellow) blow away on the wind. It regrows after about 40 s. |

The evening plays out over the journey: golden hour, sunset, afterglow, twilight, blue hour, then night. The moon fades in, stars appear, shooting stars start falling, and the aurora comes up at the end.

---

## Project structure

```
index.html
public/
  world.grid              pre-baked terrain heightmap (2 MB, Int16)
scripts/
  bake-world.mjs          generates public/world.grid (erosion simulation, run offline)
src/
  main.jsx                loads the baked terrain, fonts, then mounts <App />
  App.jsx                 scroll -> journey progress, section switching, timeline, cursor, scrims
  Sections.jsx            ALL portfolio content (edit your text here)
  reveal.js               text reveal animation (Motion: animate + stagger)
  Cursor.jsx              custom cursor (dot, ring, aura, click burst) + click events
  state.js                shared journey state, time-of-day timeline, scroll smoothing (smoothDamp)
  world.js                terrain function, trail path, cliff, baked-grid loader, smooth camera path
  pick.js                 cursor ray -> ground point
  index.css               typography, panels, timeline, cursor styles
  scene/
    WorldJourney.jsx      <Canvas>, tone mapping, adaptive resolution, deferred mounting
    Lighting.jsx          sun / moon / fill / hemisphere lights, fog, shadow snapping, scroll damping
    JourneyCamera.jsx     first-person camera on the pre-smoothed path
    DynamicSky.jsx        sky gradient, sun, baked Milky Way + clouds cubemaps, stars, moon, aurora, shooting stars
    glsl.js               shared GLSL (noise, aurora)
    Terrain.jsx           terrain mesh (vertex-coloured, detail + bump textures)
    Rocks.jsx             instanced rocks and boulders
    Trees.jsx             instanced pines
    GrassField.jsx        instanced grass tufts (chunked + culled), wind, cursor interaction
    Dandelions.jsx        dandelions and the blow-away seed particles
    Fireflies.jsx         glowing, blinking fireflies and the swarm-on-click behaviour
    Sea.jsx               animated sea, moon glitter, aurora reflection, cursor ripples
```

---

## Customising

### Content
Edit `src/Sections.jsx`. Each entry has:

- `id`, `label`: used by the timeline
- `a`: journey progress (0 to 1) where the section starts. Sections are contiguous, so each one runs until the next one begins
- `at`: where its dot sits on the timeline (0 to 1)
- `side`: `left` or `right` (add `welcome` styling via the class name if needed)
- `num`: the large ghost number shown bottom-left
- `node`: the JSX content. Add `data-split="chars"` (headings) or `data-split="words"` (text) to opt into the reveal animation

### Typography
Fonts are self-hosted through `@fontsource` (Bodoni Moda for display, Instrument Serif italic for accents, Inter for body). They are imported in `src/main.jsx` and set as CSS variables at the top of the panel styles in `src/index.css` (`--display`, `--accent`, `--sans`).

### Time of day
`src/state.js` holds the colour keyframes (`HZ`, `MD`, `ZN` = horizon, mid-sky, zenith) and the sun and moon behaviour in `updateEnv()`. The sun sinks as `n` (night amount) rises from 0 to 1 over the journey, and fog, lights and stars all follow it.

### Journey length and feel
- Scroll distance: the `height` of `#journey` in `src/App.jsx` (currently `900vh`)
- Camera top speed: `journey.maxSpeed` in `src/state.js`
- Camera responsiveness: the `smoothTime` argument in `src/scene/Lighting.jsx`

### Terrain
Terrain shape lives in `rawHeight()` in `src/world.js`. After changing it, re-bake:

```bash
npm run bake
```

Bumping `WORLD_VERSION` in `world.js` also forces a rebake. If `public/world.grid` is missing or outdated the page falls back to computing the terrain in the browser, which is much slower.

### Performance knobs
| Setting | File |
|---|---|
| Grass tuft count | `GrassField.jsx` (`count`) |
| Firefly count | `Fireflies.jsx` (`N`) |
| Dandelion count | `Dandelions.jsx` (`N`) |
| Terrain mesh resolution | `Terrain.jsx` |
| Maximum render resolution | `WorldJourney.jsx` |

The page adapts its render resolution automatically when frames get slow. Phones get lower counts, a coarser terrain and no shadows.

---

## Performance notes

- The terrain is baked ahead of time, which avoids simulating erosion on each page load.
- The Milky Way and cloud layers of the sky are baked once into small cubemaps at startup.
- Grass is split into strips along the trail that are frustum- and distance-culled. Cursor and camera interaction are baked on the CPU into a small texture that the grass shader samples once per tuft.
- Trees, dandelions and fireflies mount shortly after the first frame so the page appears sooner.
- Text reveals animate only opacity and transform, once per section.

---

## Debugging

| Flag / hook | Purpose |
|---|---|
| `?fixed` | Disable adaptive resolution |
| `?nosea` | Hide the sea |
| `window.__journey` | Shared state. For example `__journey.p = 1` jumps to the end |
| `window.__spawn()` | Spawn a shooting star immediately |

---

## Known limitations

- Visuals are procedural (no photographic textures), so they will not match a photographic or Unreal-style render.
- The terrain is only visible along the trail and at the cliff; the world is not free-roam.
- Needs WebGL2 and a reasonably modern GPU. Very old devices may fall back to low resolution.
- Cursor effects, hover states and the custom cursor are for mouse devices; touch devices use the standard pointer.

---

## Credits

Built with [Three.js](https://threejs.org), [React Three Fiber](https://docs.pmnd.rs/react-three-fiber), [GSAP](https://gsap.com), [Motion](https://motion.dev), [Vite](https://vitejs.dev) and fonts from [Fontsource](https://fontsource.org) (Bodoni Moda, Instrument Serif, Inter; SIL Open Font License).