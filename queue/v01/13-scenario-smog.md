---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/scenarios.ts src/main.ts
read: src/background.ts src/aqhi.ts src/ui/desk.ts
ctx: 32k
title: OA 13: Summer smog replay scenario
---
# OA 13 · Summer smog scenario

Depends on: 07, 10, 11. Files you may edit: `src/scenarios.ts` `src/main.ts` only.

## Goal
A replayable **summer smog** scenario loads a hotter, ozone- and PM2.5-elevated background (fixture or `demoBackground` with a documented smog profile) and updates the HUD scenario label to `summer smog`. It must not be labelled as a real official forecast.

## Current behaviour
- `src/scenarios.ts` is a stub. `#kpiScenario` starts as `none`.

## Steps
1. Export `SCENARIOS` and `applyScenario(name, ctx)` from `src/scenarios.ts`. The smog profile should raise O3 and PM2.5 in the background sample and may slow the demo wind slightly (typical regional smog). Document the numbers as ESTIMATE / illustrative.
2. In `src/main.ts`, add a control (button or `<select>`, created in TS so you need not edit index.html) to start/stop `summer-smog`. While active, `#kpiScenario` reads `summer smog`. Stopping returns to the default demo series.
3. Do not add wildfire here (prompt 14). Do not alter official AQHI coefficients.

## Acceptance
- Switching the scenario changes the HUD label and the AQHI or background sample in a visible way.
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
