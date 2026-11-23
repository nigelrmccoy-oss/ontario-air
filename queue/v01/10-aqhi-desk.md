---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/ui/desk.ts src/main.ts src/aqhi.ts
read: src/stations.ts src/style.css
ctx: 32k
title: OA 10: Wire AQHI 3h trailing and wildfire override to the HUD
---
# OA 10 · AQHI on the operator HUD

Depends on: 05, 06, formula already in `src/aqhi.ts`. Files you may edit: `src/ui/desk.ts` `src/main.ts` `src/aqhi.ts` only.

## Goal
`#kpiAqhi` shows a real AQHI computed from a 3-hour trailing average (NO2, O3, PM2.5) for a selected station, or the **ESTIMATE** wildfire override `ceil(PM2.5/10)` when that mode is on. US AQI must not appear. The official formula coefficients must not change.

## Current behaviour
- `src/main.ts` writes a demo `aqhiFromSeries([20,22,21],[30,32,31],[8,9,10])` into `#kpiAqhi`.
- `src/ui/desk.ts` is an empty stub.
- Formula helpers already exist and are unit-tested.

## Steps
1. Fill `src/ui/desk.ts` with `bindDesk(root)` that updates `#kpiAqhi`, `#kpiStations`, and a selected-station label. Add a checkbox or toggle `#wildfireMode` in the desk module by creating the element in TypeScript (append to `#hud`) — do not edit `index.html` in this prompt. When wildfire mode is on, the AQHI number must be visually labelled `ESTIMATE (wildfire override)`.
2. In `src/main.ts`, load whatever station/obs helpers already exist (`src/stations.ts`, parse functions in `src/aqhi.ts`). If live data is missing, keep using a clearly labelled demo series. Set `#kpiStations` to the fixture count when available.
3. You may add a tiny helper in `src/aqhi.ts` (e.g. `formatAqhi(n)`) that displays one decimal, or `+` for values that would exceed 10, following common AQHI presentation — but do not change `aqhiContinuous`.

## Acceptance
- Toggling wildfire mode changes the HUD and shows ESTIMATE.
- `npm test` (existing formula tests) and `npm run build` pass.

## Global rules
- Do not push. Do not commit (the queue commits after gates). Do not touch `main`/`master`.
- Do not edit hydro-lines, wwtp-na, or any repo other than this one.
- Edit only the files listed in `files:`. If you need a test update, it must already be in `files:`.
- Work on nigian. No Cursor, no cloud, no API keys, no secrets in the repo.
- Public sources only. Mark **ESTIMATE** and **CONFLICT**. Do not invent coordinates, capacities, or lengths.
- Never touch the overpass-ontario container.
- Ontario OSM uses `http://127.0.0.1:12346/api/interpreter` first, then public mirrors. After 3 missed tiles, cool that mirror. The Ontario extract must not be used for a China or global bbox.
- Cache: 16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first, size + Clear in Options. Never persist Bing, Cesium ion, or Google 3D Tiles.
- Wrap heavy runs in `flock /tmp/nigian-heavy-tests.lock timeout 900 <cmd>`. Kill any server you start.
- `npm test` and `npm run build` must still pass.
- Keep the unofficial / not-affiliated wording.
