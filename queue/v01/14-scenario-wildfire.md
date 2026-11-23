---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: src/scenarios.ts src/main.ts
ctx: 32k
title: OA 14: Wildfire smoke replay scenario
---
# OA 14 · Wildfire smoke scenario

Depends on: 13. Files you may edit: `src/scenarios.ts` `src/main.ts` only.

## Goal
A second replayable scenario, **wildfire smoke**, raises hourly PM2.5 and turns on the ESTIMATE wildfire AQHI override (`ceil(PM2.5/10)`, BC practice, not official federal AQHI). RAQDPS in real life includes wildfire smoke; this v0.1 scenario is still a fixture.

## Current behaviour
- Prompt 13 added `applyScenario` and a summer smog option. Keep that working.

## Steps
1. Add `wildfire-smoke` to `src/scenarios.ts` with a documented PM2.5 series (e.g. a day that crosses 100 µg/m³ is fine if labelled ESTIMATE / illustrative). Enable wildfire override while this scenario is active.
2. In `src/main.ts`, add it to the same scenario control. `#kpiScenario` reads `wildfire smoke`. The AQHI HUD must show the ESTIMATE override label from prompt 10.
3. Do not scrape FIRMS or any key-gated fire API.

## Acceptance
- Both scenarios can be selected. Wildfire mode shows ESTIMATE. Summer smog still works.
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
