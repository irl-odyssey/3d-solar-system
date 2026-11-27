# Orbital: a solar system field guide

A standalone, original Three.js observatory for a Copilot App Projects multi-repository workshop. Vanilla JavaScript ES modules, Vite, procedural planets and spacecraft, and a dark teal/amber HUD. No frameworks, remote assets, accounts or APIs.

## Run

Use Node.js 22.12+ (22.x) or 24+. From this directory:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Production build and local preview:

```sh
npm run build
npm run preview
```

Stop either server with Ctrl+C. Dependencies are pinned in `package-lock.json`; build output is `dist/`.

## Explore

- The overview shows the Sun and the eight planets on two tilted orbital rings, with bloom, a star field and drifting dust. Every planet has a floating label button (`NN / MM` = planet number / missions in orbit).
- Click a planet, its label, the **Destination** menu or a row in the **Missions** panel to fly to it. Its real spacecraft (Hubble, Juno, Cassini, Voyager 2...) orbit it as small numbered satellites.
- Click a satellite to fly to it: the panel shows the mission summary and a **Learn more** link to its NASA page. **Back to planet**, **All worlds** or Escape step back out.
- Drag to orbit, scroll to zoom, right-drag to pan, or use the camera toolbar (rotate, tilt, zoom, recenter). **Motion** toggles ambient animation; reduced-motion preferences start it off.
- The selection is kept in the URL (`?planet=saturn&mission=cassini`), so views can be shared and reloaded.
- If WebGL cannot initialize or its context is lost, the panel lists every world and mission as plain HTML.

**Sizes and distances are illustrative, not a physical simulation.** Facts are rounded; AU means the average Earth-Sun distance. Procedural surfaces and spacecraft are illustrations, not imagery.

## Small file map

| File | Responsibility |
| --- | --- |
| `index.html` | HUD shell: destination menu, actions, side panel, camera toolbar |
| `src/data.js` | The single dataset: the Sun, eight planets and their missions |
| `src/models.js` | Procedural planet and spacecraft meshes |
| `src/scene.js` | Three.js scene: bloom, star field, labels, satellites, picking, camera flights and GPU cleanup |
| `src/main.js` | State, URL sync, side panel, controls, fallback and lifecycle |
| `src/style.css` | Dark HUD styling with teal/amber accents |

Each planet has `id`, `name`, `kind`, `ring` (`inner` or `outer`), `radius`, `color`, `accent`, `surface`, `description`, `distance`, `year`, `day`, `href` and `missions`. Each mission has `slug`, `name`, `craft` (`probe`, `orbiter`, `dish`, `telescope`, `lander` or `rover`), `agency`, `when`, `summary` and `href`.

`createSolarSystem({ host, sun, planets, onPlanet, onMission, onOverview, onError })` renders into `host` and returns `focus(id | null)`, `select(slug | null)`, `rotate(dir)`, `tilt(dir)`, `zoom(dir)`, `recenter()`, `motion(boolean)` and `dispose()`. Callbacks receive a planet ID, or a planet ID and mission slug. Call `dispose()` when unmounting: it cancels animation, removes controls/events/observers/labels, and releases geometry, materials, textures and the renderer.

## Workshop: adapt, do not paste

This is the **source app**, not the completed Playbook integration. Its structure deliberately mirrors the Playbook 3D view (worlds with satellites, labels, camera flights, side panel), but its content and look are astronomy:

1. Inspect both repositories. Map **planets to the Playbook's existing categories** and **missions to its existing articles and routes**; replace NASA `href`s with real Playbook URLs. Do not invent URLs or copy planet names into the final navigation.
2. Keep the existing 2D experience and site navigation intact. Add the scene as an additional view, with an accessible non-canvas path and reduced-motion support.
3. Restyle the HUD to the site's existing retro design. Scope styles and replace standalone document IDs/layout assumptions as appropriate.
4. Inspect the selected checkpoint first. If **checkpoint3** already provides 3D, improve or reuse it instead of creating a duplicate 3D view.

The scene/data separation is the starting point for that reasoning, not a drop-in integration contract.
