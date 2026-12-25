# CubeSnap

Photograph a scrambled 3x3 Rubik's cube and CubeSnap tells you, step by step, how to solve it.

**Try it: [adss0.github.io/CubeSnap](https://adss0.github.io/CubeSnap/)**

- **Fast mode:** an optimal-ish solve in about 20 moves (Kociemba two-phase).
- **Beginner mode:** the layer-by-layer method, with each stage explained.
- **Scan with the camera:** six guided photos (or uploads), read automatically, with a tap-to-fix review.
- **Animated 3D cube** that turns the layer for each step, plus a 2D net view.
- **Lessons** that teach the beginner method one layer at a time, each with a moving demo.
- **Algorithm trainer** for a two-look last layer: 16 cases with demos, timed practice, and more of the ones you find slow.
- **Practice timer** with random-state scrambles, plus statistics: best, averages of 5 and 12, trend, spread and history. Optional 15-second inspection, +2 and DNF penalties, and separate sessions.
- **Backup and restore** to a file, to keep your data safe or move it to another device.
- **Custom colours** for cubes that don't use the standard sticker colours.
- Runs entirely in your browser: free, private and works offline (installable PWA).

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm test         # run unit tests
npm run build    # type-check + production build
npm run preview  # serve the build (the service worker only runs here, not in dev)
```

Every push to `main` is linted, tested, built and deployed to GitHub Pages by `.github/workflows/ci.yml`.

### Install it on a Windows desktop

```bash
npm run install:desktop
```

This builds the app, copies it to `%LOCALAPPDATA%\Programs\CubeSnap` and adds CubeSnap shortcuts to the desktop and Start menu. It opens in its own Chrome or Edge window, and needs Node.js installed. Run it again to update.

## How to hold the cube

Hold the cube with the **white centre on top** and the **green centre facing you**. Every face and every move is described relative to that hold.

## Tech stack

Vite · React 19 · TypeScript · cubejs (Kociemba solver in a Web Worker) · Canvas + CIELAB colour detection · three.js · service worker + web manifest (PWA) · Vitest · GitHub Actions · GitHub Pages

All of it is free and open source, and there is no backend.

## Roadmap

| Phase | What | Status |
| --- | --- | --- |
| 0 | Foundation: repo, scaffold, tests, plan | ✅ Done |
| 1 | Cube engine, validator, fast solver, manual colour input, step-by-step stepper | 🚧 In progress |
| 2 | 3D cube with animated moves | ✅ Done |
| 3 | Camera capture and colour detection, with tap-to-fix review | ✅ Done |
| 4 | Beginner (layer-by-layer) mode with explanations | ✅ Done |
| 5 | PWA/offline, accessibility, CI and deploy to GitHub Pages | ✅ Done |
| 6 | Stretch: live auto-capture, custom colour schemes, practice timer | ✅ Done |
| 7 | Redesign: new look, home page, lessons, statistics, install prompt | ✅ Done |
| 8 | Training tools: algorithm trainer, competition timer rules, sessions, backup | ✅ Done |

The full plan, with tasks, done criteria and design notes, is in **[PLAN.md](PLAN.md)**.
