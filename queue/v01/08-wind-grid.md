---
repo: /home/nig/ontario-air
branch: gamecoder/ontario-air-v01
files: scripts/bake-wind.mjs src/wind.ts
ctx: 32k
title: OA 08: Wind grid (Open-Meteo / ECCC, fixture)
---
# OA 08 · Wind grid for plume advection

Depends on: none. Files you may edit: `scripts/bake-wind.mjs` `src/wind.ts` only.

## Goal
A southern Ontario wind field (u, v or speed+direction at ~10 m) can be sampled at a point. Preferred sources: ECCC, or Open-Meteo Forecast API (non-commercial free tier, **CC BY 4.0** — credit Open-Meteo). Tests / default UI use a committed or in-module fixture labelled as a fixture, not live weather.

## Current behaviour
- `src/wind.ts` and `scripts/bake-wind.mjs` are stubs.

## Steps
1. In `src/wind.ts`, export `WindGrid` and `sampleWind(grid, lon, lat) => { uMps, vMps, speedMps, dirFromDeg }`. Export `demoWind()` as a spatially smooth ESTIMATE field (e.g. a south-westerly 5 m/s summer pattern) for offline use. Export `stabilityFromWind(speedMps, day: boolean): 'A'|'B'|'C'|'D'|'E'|'F'` using a simple Pasquill daytime/night table (document it as ESTIMATE).
2. `scripts/bake-wind.mjs --dry-run` exits 0, prints the intended Open-Meteo or ECCC URL, no network. A live run may fetch a compact JSON and write `public/data/wind.json` via temp+rename. No API key. If you fetch Open-Meteo, add the CC BY 4.0 credit in a `attribution` field of the JSON.

## Acceptance
- `sampleWind` is finite inside the desk bbox. `stabilityFromWind` returns a Stability letter.
- `node scripts/bake-wind.mjs --dry-run` exits 0.
- `npm run build` passes.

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
