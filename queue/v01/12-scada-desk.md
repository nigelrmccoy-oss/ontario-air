---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/ui/desk.ts src/main.ts src/style.css
ctx: 32k
title: OA 12: Station and source SCADA panels
---
# OA 12 · Operator SCADA panels

Depends on: 10, 11. Files you may edit: `src/ui/desk.ts` `src/main.ts` `src/style.css` only.

## Goal
Picking a city/station marker or a point source shows a compact faceplate: name, coordinates, AQHI or ESTIMATE emission rate, and the data source. The HUD lists station count and the active scenario name (still `none` until 13–14).

## Current behaviour
- Markers may exist from prompt 01. `#hud` has AQHI / stations / scenario kpis. `bindDesk` may exist from 10.

## Steps
1. Add a `#faceplate` panel (create in `index.html`-equivalent via TypeScript in `desk.ts` or `main.ts`, styled in `src/style.css`) that fills on pick. Include a `Source:` line (MSC station, NPRI ESTIMATE, RAQDPS, demo fixture).
2. Click or nearest-pick from the canvas (simple raycast against marker objects, or a 2D click-to-nearest lon/lat). Do not add a new picking library.
3. Keep the Options panel usable. Do not cover `#top` with the faceplate. No new dependencies.

## Acceptance
- At least one station and one source (or demo source) can be selected and shows ESTIMATE when the rate is modelled.
- `npm test` and `npm run build` pass.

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
