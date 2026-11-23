---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: scripts/bake-raqdps.mjs src/background.ts
read: SOURCES.md
ctx: 32k
title: OA 07: RAQDPS background grid from a fixture
---
# OA 07 · RAQDPS 10 km background (no WMS tile scrape)

Depends on: none. Files you may edit: `scripts/bake-raqdps.mjs` `src/background.ts` only.

## Goal
The desk can sample a **RAQDPS-like** background field for O3, NO, NO2, SO2, PM2.5, PM10 on a coarse 10 km grid over southern Ontario, including a wildfire-smoke-influenced fixture. Implementation in v0.1 uses a committed small JSON fixture and a bake script that *may* pull Datamart GRIB2 or GeoMet WCS later. **Do not bulk-scrape MSC WMS tiles.** MSC usage policy: contact MSC if you would make ≥ 86,400 requests/day — this bake must be a handful of WCS/GRIB requests at most, and `--dry-run` is the path used in tests.

## Current behaviour
- `src/background.ts` is an empty stub.
- `scripts/bake-raqdps.mjs` is a dry-run stub.

## Steps
1. In `src/background.ts`, define a `BackgroundGrid` type: bbox, cell size km, timestamp (ISO), pollutant keys, row-major values, `source: 'RAQDPS'`, and a `license` string citing ECCC. Export `sampleBackground(grid, lon, lat)` (nearest cell or bilinear). Export `loadBackground()` that can parse a JSON object (the bake output shape).
2. Have the bake script, on `--dry-run`, write nothing and exit 0, but print the intended Datamart/WCS URL from https://eccc-msc.github.io/open-data/msc-data/nwp_raqdps/readme_raqdps_en/ so a human can run it later. On a live run, if you cannot safely fetch a tiny extract, exit non-zero without deleting data. You may generate a **synthetic** fixture function in `src/background.ts` named `demoBackground()` clearly labelled ESTIMATE / not a real forecast, for the UI to use until a real bake exists. The synthetic field must not be presented as an official forecast.

## Acceptance
- `node scripts/bake-raqdps.mjs --dry-run` exits 0, no socket.
- `sampleBackground` returns a finite number inside the bbox and a documented miss outside.
- `npm run build` passes. No WMS tile loop is added.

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
