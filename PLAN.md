# CubeSnap: Plan

> Photograph a scrambled 3x3 Rubik's cube and get the solution one step at a time.

## Goals

- **Snap to solve:** photograph each of the six faces, confirm the detected colours and get a solution.
- **Two solve modes, switchable:**
  - **Fast:** Kociemba two-phase, about 20 moves or fewer.
  - **Beginner:** layer-by-layer method, with every stage explained so you learn it.
- **Step-by-step guidance:** show one move at a time, with a plain-English description and a cube preview of that move.
- **Free and private:** no backend, no accounts. Everything runs on your device, and hosting is free.
- **Works on phone and laptop:** an installable PWA with offline support.

## Non-goals (for now)

- Cube sizes other than 3x3 (2x2 is a stretch goal).
- Real-time video tracking of the cube while you turn it.
- Native app-store builds.

## Tech stack (all free)

| Concern | Choice | Why |
| --- | --- | --- |
| App framework | **Vite + React 19 + TypeScript** | Fast dev loop, typed and widely supported |
| Solver (fast) | **[cubejs](https://github.com/ldez/cubejs)** (MIT), **vendored** in `src/vendor/cubejs` and run in a **Web Worker** | Proven Kociemba two-phase implementation. Building its tables takes 4–5 s, so it must stay off the UI thread. It is vendored because the npm package is old CoffeeScript output that breaks under Vite 8's bundler (it relies on a top-level `this`) and drags in npm@6 with known vulnerabilities |
| Solver (beginner) | Own TypeScript implementation on top of cubejs's cube model | No library teaches the steps, so we write the stages ourselves |
| Camera | `getUserMedia` + Canvas 2D | Built into the browser, no dependency |
| Colour detection | Sample a 3x3 grid inside a guide overlay, convert to **CIELAB**, classify against the centre stickers, then balance so each colour gets exactly 9 stickers | Robust to lighting without shipping OpenCV.js (about 8 MB). OpenCV stays a fallback option |
| 3D view | **three.js** (MIT), driven directly from a small scene class | Animated moves in the step-by-step view. Plain three (no React renderer) lets the bundler keep only the classes used |
| PWA / offline | Web app manifest + a **small service worker generated at build time** (`scripts/service-worker-plugin.ts`) | Installable and works offline. It precaches the exact build output (page, chunks, solver worker, icons) without adding a dependency |
| Tests | **Vitest** | Native to Vite |
| Lint | **oxlint** | Already in the scaffold, very fast |
| Hosting | **GitHub Pages** via GitHub Actions | Free static hosting |

## Core concepts

- **Facelet string:** 54 characters in Kociemba order `U R F D L B`, 9 per face, read left to right and top to bottom.
- **Orientation:** the user holds the cube with **white on top and green facing them**. Centres never move relative to each other, so they define the faces.
- **Validation:** before solving, check for 9 stickers per colour, 6 distinct centres, real corner and edge pieces each appearing exactly once, corner twist sum ≡ 0 (mod 3), edge flip sum ≡ 0 (mod 2), and matching corner and edge permutation parity. Each failure gets a human-readable message, such as "Two stickers look swapped on the white–red edge".

## Phases

### Phase 0: Foundation ✅
- [x] Git repository, Vite + React + TS scaffold
- [x] Plan and README
- [x] Vitest set up, TypeScript strict mode

**Done when:** `npm run dev`, `npm test` and `npm run build` all succeed.

### Phase 1: Cube engine and manual solve 🚧 (built, waiting on a real-cube test)
- [x] Cube model: colours, faces, facelet indexing, colour ↔ facelet-string conversion
- [x] Validator with human-readable errors
- [x] Fast solver wrapped in a Web Worker
- [x] Move notation parser and plain-English descriptions ("R′: turn the right (red) face anticlockwise")
- [x] Manual colour input on a 2D net (tap a sticker, pick a colour)
- [x] Step-by-step stepper: next/previous, and the net updates after each move
- [x] Unit tests for the cube engine: validator (counts, flipped edge, twisted corner, parity, impossible piece), parser, and a solve round-trip on random scrambles
- [ ] Real-cube test: paint a physical scramble, follow the steps, end up solved

**Done when:** you can paint a real scrambled cube into the net and solve it by following the steps.

### Phase 2: 3D cube and animated moves ✅
- [x] Sticker geometry model (`geometry.ts`), tested against the solver for all 18 moves
- [x] Render the cube state with three.js, lazy-loaded so the editor stays light
- [x] Animate each move (quarter and half turns), with play/pause/step controls; stepping back plays the inverse turn
- [x] Orbit controls, plus a "reset view" back to white-up/green-front
- [x] Highlight the face that is about to turn (the other layers are dimmed)
- [x] 3D / Net toggle; respects `prefers-reduced-motion` (steps change instantly)

**Done when:** each step shows an animated 3D turn that matches the real cube.

### Phase 3: Camera capture and colour detection ✅
- [x] Camera page with a 3x3 guide overlay, plus "show the GREEN-centre face, WHITE on top" prompts per face
- [x] Sample the stickers (median of a patch per cell), convert RGB → CIELAB
- [x] Classify with centre colours as anchors, then balance assignments (9 per colour) with an optimal (Hungarian) assignment, refining the colour means a few rounds
- [x] Upload from the gallery as a fallback (pictures already taken), with a draggable, resizable grid to line up the stickers
- [x] Review screen: detected net with tap-to-fix stickers (close calls are outlined), then validate
- [x] Test fixtures: synthetic photos rendered with uneven lighting, tint and noise (`colorDetection.test.ts`)
- [ ] Real photo fixtures: add a few real cube photos with expected results once they are taken

**Done when:** six photos of a real cube in normal room light give a valid state, with at most a couple of manual fixes.

### Phase 4: Beginner mode ✅
- [x] Layer-by-layer solver (`beginner.ts`): white cross → white corners → middle layer → yellow cross → yellow edges → yellow corners position → yellow corners orient. It keeps the app's hold (white on top), so the last layer is solved on the bottom face, using the classic algorithms mapped onto the yellow side
- [x] Each stage gets a title, a goal and an explanation of why the algorithm works; each piece is its own part ("Insert the white–red–green corner")
- [x] Mode switch (Fast / Beginner) in the editor and on the solution screen, with a stage progress bar
- [x] Property test: beginner mode solves 1,000 random scrambles (about 146 moves on average, under 60 ms each)

**Done when:** a beginner can follow the stages and finish the cube.

### Phase 5: PWA, polish and deploy ✅
- [x] Manifest, icons (drawn by `scripts/generate-icons.mjs`) and an offline cache that includes the solver worker and the 3D chunk; checked offline against a production build
- [x] Remember the last cube, mode and solution step (localStorage)
- [x] Accessibility: colour-blind sticker labels (W/Y/R/O/G/B), keyboard stepping that leaves focused buttons alone, visible focus rings, reduced motion
- [x] Trim the 3D chunk from about 250 KB to about 138 KB gzipped: drop drei and @react-three/fiber for plain three.js with its own OrbitControls and RoundedBoxGeometry; fall back to the 2D net if WebGL or the chunk fails
- [x] GitHub Actions (`.github/workflows/ci.yml`): lint, test, build, then deploy `main` to GitHub Pages
- [x] Windows desktop install (`npm run install:desktop`): a local copy with desktop and Start menu shortcuts
- [x] Turn on Pages for the repo: live at https://adss0.github.io/CubeSnap/
- [ ] Install it from the Pages URL on a phone

**Done when:** it is installable on a phone from the Pages URL and works offline.

### Phase 6: Stretch ✅
- [x] Live camera scanning: the guide grid shows the colour read for each sticker a few times a second, and a face is captured automatically once the readings hold steady and its centre matches the face asked for (can be switched off)
- [x] Custom colour schemes: name and colour each face to match a non-standard cube. All text (moves, stages, errors, scan prompts) and drawing follow the scheme, and the live preview uses the picked colours as references
- [x] Practice timer with random-state scrambles: hold-and-release start, best / average of 5 / average of 12, times kept on the device, and "show me how to solve it" for any scramble

### Phase 7: Redesign ✅
- [x] One dark design system (`src/styles`): Geist, neutral surfaces, and lime kept for actions and progress so it never competes with sticker colours
- [x] App shell with hash routes: a slim sidebar on wide screens, a bottom bar on phones, and a full-height scanner
- [x] Solver: raised-tile cube, an arrow for the next turn, the full move list, stage track, playback speed and a summary at the end
- [x] Scanner: larger preview, corner guides, live hints, progress per face, and retake
- [x] Eight lessons that follow the beginner solver's stages, with progress kept on the device
- [x] Timer and statistics pages: trend, spread, activity and history, with undo for deleted times
- [x] Install prompt, new icons, app shortcuts and a loading screen
- [x] Checked from 375 to 1920 px wide and on a sideways phone, with reduced motion, offline, and with a simulated camera feed
- [ ] Try the scanner on a real cube with a real camera

**Done when:** every feature works in the new design on phone and desktop.

### Phase 8: Training tools ✅
- [x] Timer: optional 15-second inspection with calls at 8 and 12 seconds, +2 and DNF penalties that count in every average, and editing of any past solve
- [x] Sessions, each with its own times and averages; old times stay in the main one
- [x] Backup and restore: one file with the cube, colours, times, sessions, lessons and practice. Restoring adds history without doubling it, and saves everything or nothing
- [x] Algorithm trainer (`src/trainer`): 16 two-look last-layer cases, held with yellow on top. Every algorithm uses face turns only and is checked against the solver's model
- [x] Timed practice of one case or a chosen mix, in random colours and from random sides, with slow and new cases coming up more often

**Done when:** practice, times and backups survive a move to another device.

**Later ideas (not planned yet):** 2x2 support, detecting the cube without the guide overlay (OpenCV.js), scanning two faces per photo.

## Project layout

```
src/
  cube/            # pure TypeScript cube engine (no React)
    colors.ts      # colour scheme + face mapping
    facelets.ts    # facelet indexing, piece definitions
    validate.ts    # state validation with readable errors
    moves.ts       # notation parsing + descriptions
    state.ts       # apply moves to a colour state
    solver.ts      # main-thread API for the worker
    solver.worker.ts
    beginner.ts    # layer-by-layer solver, stage by stage
    scheme.ts      # colour names and sticker colours (custom schemes)
    solution.ts    # Fast / Beginner solve → segments for the solution view
  shell/           # app frame, routes, install prompt
  home/            # home page
  solve/           # editor, solution view, playback controls
  scan/            # camera, photo upload, CIELAB colour reading
  learn/           # lessons, demos and progress
  trainer/         # last-layer algorithms and timed practice
  practice/        # timer, scrambles, statistics and charts
  backup/          # save and restore everything to a file
  settings/        # cube colours, backup, install
  components/      # cube views shared by the pages (3D scene, net, palette)
  ui/              # small shared pieces (icons, toasts, dialog)
  styles/          # design tokens and page styles
  vendor/cubejs/   # vendored Kociemba solver (MIT), as ES modules
  main.tsx
```

## Notes

- Colour scheme: faces keep the standard Western layout (white opposite yellow, green opposite blue, red opposite orange); a custom scheme renames and recolours faces. A cube whose opposite pairs differ (for example a Japanese-scheme cube) can be handled the same way, since only the centre colours matter.
