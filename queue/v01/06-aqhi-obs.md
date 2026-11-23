---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: scripts/bake-aqhi-obs.mjs src/aqhi.ts
read: SOURCES.md src/stations.ts
ctx: 32k
title: OA 06: Parse Datamart AQHI observation CSV
---
# OA 06 · Realtime AQHI CSV parse (fixture in tests)

Depends on: 05, and the formula already in `src/aqhi.ts`. Files you may edit: `scripts/bake-aqhi-obs.mjs` `src/aqhi.ts` only.

## Goal
The project can parse the official Ontario AQHI realtime CSV from Datamart: https://dd.weather.gc.ca/today/air_quality/aqhi/ont/observation/realtime/csv (no key). A fixture string in `src/aqhi.ts` tests (or a function tested via the existing `tests/run.ts` — **do not edit tests/run.ts in this prompt** if you would exceed files; instead export a pure `parseAqhiCsv(text)` and prompt 16 will test it). Never invent pollutant columns.

## Current behaviour
- `src/aqhi.ts` already has `aqhiContinuous`, `trailingMean`, `wildfireOverrideAqhi`, `aqhiFromSeries`. Do not change the official formula coefficients.
- `scripts/bake-aqhi-obs.mjs` is a dry-run stub.

## Steps
1. Export `parseAqhiCsv(text)` from `src/aqhi.ts`. Map rows by station name/id to pollutant fields actually present (NO2, O3, PM2.5, AQHI if the CSV already has a computed index). Units: NO2/O3 ppb, PM2.5 µg/m³. Ignore comments. Do not treat US AQI as AQHI.
2. Export `hourlyBuffer` helpers if useful: append a sample, keep at least 3 hours for `trailingMean`.
3. Rewrite `scripts/bake-aqhi-obs.mjs`: `--dry-run` no network; live run downloads today's CSV and writes `public/data/aqhi-obs.csv` via a temp+rename. If the fetch fails, keep any existing file. Cite ECCC in a one-line header comment if you write a sibling meta file — but you may only edit the two files listed, so put the citation in the bake script's stdout and in a comment inside the bake script.

## Acceptance
- `node scripts/bake-aqhi-obs.mjs --dry-run` exits 0 with no network.
- `parseAqhiCsv` accepts a short documented example in a comment in `src/aqhi.ts`.
- Official formula functions are unchanged. `npm run build` passes.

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
